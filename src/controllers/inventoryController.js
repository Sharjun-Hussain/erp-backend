const {
    Stock, StockAdjustment, StockTransfer, StockTransferItem,
    Product, ProductVariant, Branch, User, Setting, Account, Transaction, sequelize
} = require('../models');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/responseHandler');
const { getPagination } = require('../utils/pagination');
const { Op } = require('sequelize');

// ─────────────────────────────────────────────────────────────────────────────
// Helper: Get inventory mode setting for org
// ─────────────────────────────────────────────────────────────────────────────
const getInventoryMode = async (organization_id) => {
    const setting = await Setting.findOne({
        where: { organization_id, category: 'inventory', branch_id: null }
    });
    if (!setting || !setting.settings_data) return 'single_branch';
    return setting.settings_data.mode || 'single_branch';
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /inventory/stock
// Returns paginated stock levels with product/variant/branch info
// ─────────────────────────────────────────────────────────────────────────────
const getStockOverview = async (req, res, next) => {
    try {
        const { page, size, search, branch_id, low_stock } = req.query;
        const { limit, offset } = getPagination(page, size);

        const where = {};
        if (branch_id) where.branch_id = branch_id;

        const productWhere = {};
        if (search) {
            productWhere.name = { [Op.like]: `%${search}%` };
        }

        const stocks = await Stock.findAndCountAll({
            where,
            limit,
            offset,
            include: [
                {
                    model: Product,
                    as: 'product',
                    where: productWhere,
                    attributes: ['id', 'name', 'code', 'sku', 'image', 'is_active'],
                    required: true,
                },
                {
                    model: ProductVariant,
                    as: 'variant',
                    attributes: ['id', 'name', 'sku', 'price', 'cost_price', 'low_stock_threshold'],
                    required: false,
                },
                {
                    model: Branch,
                    as: 'branch',
                    attributes: ['id', 'name'],
                    required: false,
                },
            ],
            order: [['updated_at', 'DESC']],
            distinct: true,
        });

        // Annotate with low-stock flag
        let rows = stocks.rows.map(s => {
            const threshold = s.variant?.low_stock_threshold ?? 10;
            return {
                ...s.toJSON(),
                is_low_stock: parseFloat(s.quantity) <= parseFloat(threshold),
                is_out_of_stock: parseFloat(s.quantity) <= 0,
            };
        });

        // Filter low stock if requested
        if (low_stock === 'true') {
            rows = rows.filter(r => r.is_low_stock);
        }

        return paginatedResponse(res, rows, {
            total: stocks.count,
            page: parseInt(page) || 1,
            limit,
        }, 'Stock overview fetched');
    } catch (error) { next(error); }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /inventory/stock/summary
// Aggregate metrics for dashboard cards
// ─────────────────────────────────────────────────────────────────────────────
const getStockSummary = async (req, res, next) => {
    try {
        const { branch_id } = req.query;
        const where = {};
        if (branch_id) where.branch_id = branch_id;

        const allStock = await Stock.findAll({
            where,
            include: [
                {
                    model: ProductVariant,
                    as: 'variant',
                    attributes: ['cost_price', 'low_stock_threshold'],
                    required: false,
                }
            ]
        });

        let totalItems = allStock.length;
        let totalValue = 0;
        let lowStockCount = 0;
        let outOfStockCount = 0;

        for (const s of allStock) {
            const qty = parseFloat(s.quantity);
            const costPrice = parseFloat(s.variant?.cost_price || 0);
            const threshold = parseFloat(s.variant?.low_stock_threshold ?? 10);

            totalValue += qty * costPrice;
            if (qty <= 0) outOfStockCount++;
            else if (qty <= threshold) lowStockCount++;
        }

        return successResponse(res, {
            total_items: totalItems,
            total_value: parseFloat(totalValue.toFixed(2)),
            low_stock_count: lowStockCount,
            out_of_stock_count: outOfStockCount,
        }, 'Stock summary fetched');
    } catch (error) { next(error); }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /inventory/adjustments
// Create a manual stock adjustment and update Stock record + Accounting entries
// ─────────────────────────────────────────────────────────────────────────────
const createAdjustment = async (req, res, next) => {
    const t = await sequelize.transaction();
    try {
        const { branch_id, product_id, product_variant_id, quantity, type, reason, reason_category } = req.body;
        const user_id = req.user.id;
        const organization_id = req.user.organization_id;

        if (!['addition', 'subtraction', 'set_to'].includes(type)) {
            return errorResponse(res, 'Invalid adjustment type. Must be addition, subtraction, or set_to', 400);
        }

        const qty = parseFloat(quantity);
        if (isNaN(qty) || qty < 0) {
            return errorResponse(res, 'Quantity must be a positive number', 400);
        }

        // 1. Fetch Price/Cost Info
        let costPrice = 0;
        if (product_variant_id) {
            const variant = await ProductVariant.findByPk(product_variant_id, { transaction: t });
            costPrice = parseFloat(variant?.cost_price || 0);
        } else {
            // If no variant, we might need a default cost price on Product model or just 0
            // For now, assume cost is managed at variant level or is 0
            costPrice = 0;
        }

        // 2. Find or create stock record
        const [stock] = await Stock.findOrCreate({
            where: { branch_id, product_id, product_variant_id: product_variant_id || null },
            defaults: { quantity: 0 },
            transaction: t,
        });

        let newQuantity;
        const currentQty = parseFloat(stock.quantity);
        let adjustedQty = 0; // The actual delta

        if (type === 'addition') {
            newQuantity = currentQty + qty;
            adjustedQty = qty;
        } else if (type === 'subtraction') {
            newQuantity = currentQty - qty;
            adjustedQty = -qty;
            if (newQuantity < 0) {
                await t.rollback();
                return errorResponse(res, `Cannot subtract ${qty} from current stock of ${currentQty}`, 400);
            }
        } else { // set_to
            newQuantity = qty;
            adjustedQty = newQuantity - currentQty;
        }

        await stock.update({ quantity: newQuantity }, { transaction: t });

        // 3. Save adjustment record
        const adjustment = await StockAdjustment.create({
            branch_id,
            product_id,
            product_variant_id: product_variant_id || null,
            quantity: Math.abs(adjustedQty),
            type: adjustedQty >= 0 ? 'addition' : 'subtraction', // Normalize type based on delta if set_to
            reason: reason || null,
            reason_category: reason_category || null,
            user_id,
        }, { transaction: t });

        // 4. Accounting Integration
        if (adjustedQty !== 0 && costPrice > 0) {
            const totalCost = Math.abs(adjustedQty) * costPrice;

            // Define Account Mappings (Industrial Standard)
            const accountMap = {
                // Asset
                inventory: '1200',
                // Expenses
                shrinkage: '6200',
                marketing: '6300',
                // Equity
                drawings: '3100',
                // Income
                other_income: '4100'
            };

            // Determine Offset Account based on reason context
            let offsetAccountCode = accountMap.shrinkage; // Default to loss
            const normalizedReason = (reason_category || reason || '').toLowerCase();

            if (normalizedReason.includes('gift') || normalizedReason.includes('promo') || normalizedReason.includes('marketing')) {
                offsetAccountCode = accountMap.marketing;
            } else if (normalizedReason.includes('personal') || normalizedReason.includes('owner') || normalizedReason.includes('drawings')) {
                offsetAccountCode = accountMap.drawings;
            } else if (adjustedQty > 0) {
                offsetAccountCode = accountMap.other_income;
            }

            // Find Accounts
            const [inventoryAcc, offsetAcc] = await Promise.all([
                Account.findOne({ where: { organization_id, code: accountMap.inventory }, transaction: t }),
                Account.findOne({ where: { organization_id, code: offsetAccountCode }, transaction: t })
            ]);

            if (inventoryAcc && offsetAcc) {
                // Create Transactions
                // If Item added: Debit Inventory (Asset +), Credit Other Income (Revenue +)
                // If Item removed: Credit Inventory (Asset -), Debit Expense (Expense +)

                const isAddition = adjustedQty > 0;

                // Inventory Entry
                await Transaction.create({
                    organization_id,
                    branch_id,
                    account_id: inventoryAcc.id,
                    amount: totalCost,
                    type: isAddition ? 'debit' : 'credit',
                    transaction_date: new Date(),
                    reference_type: 'stock_adjustment',
                    reference_id: adjustment.id,
                    description: `Inventory adjustment: ${reason || 'Manual correction'}`
                }, { transaction: t });
                await inventoryAcc.update({
                    balance: parseFloat(inventoryAcc.balance) + (isAddition ? totalCost : -totalCost)
                }, { transaction: t });

                // Offset Entry
                await Transaction.create({
                    organization_id,
                    branch_id,
                    account_id: offsetAcc.id,
                    amount: totalCost,
                    type: isAddition ? 'credit' : 'debit',
                    transaction_date: new Date(),
                    reference_type: 'stock_adjustment',
                    reference_id: adjustment.id,
                    description: `Inventory adjustment offset: ${reason || 'Manual correction'}`
                }, { transaction: t });

                // Update offset account balance
                // For Expenses/Assets: Debit increases balance. For Equity/Liability/Revenue: Credit increases balance.
                let balanceChange = 0;
                if (offsetAcc.type === 'expense' || offsetAcc.type === 'asset') {
                    balanceChange = isAddition ? -totalCost : totalCost; // Credit reduces asset/expense
                } else { // Equity, Liability, Revenue
                    balanceChange = isAddition ? totalCost : -totalCost; // Credit increases revenue/equity
                }
                await offsetAcc.update({ balance: parseFloat(offsetAcc.balance) + balanceChange }, { transaction: t });
            }
        }

        await t.commit();
        return successResponse(res, {
            adjustment,
            new_quantity: newQuantity,
        }, 'Stock adjustment recorded with financial postings', 201);
    } catch (error) {
        if (t) await t.rollback();
        next(error);
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /inventory/adjustments
// History of stock adjustments
// ─────────────────────────────────────────────────────────────────────────────
const getAdjustments = async (req, res, next) => {
    try {
        const { page, size, branch_id, from_date, to_date } = req.query;
        const { limit, offset } = getPagination(page, size);

        const where = {};
        if (branch_id) where.branch_id = branch_id;
        if (from_date || to_date) {
            where.created_at = {};
            if (from_date) where.created_at[Op.gte] = new Date(from_date);
            if (to_date) where.created_at[Op.lte] = new Date(to_date + 'T23:59:59');
        }

        const adjustments = await StockAdjustment.findAndCountAll({
            where,
            limit,
            offset,
            include: [
                { model: Product, as: 'product', attributes: ['id', 'name', 'code'] },
                { model: ProductVariant, as: 'variant', attributes: ['id', 'name', 'sku'], required: false },
                { model: Branch, as: 'branch', attributes: ['id', 'name'], required: false },
                { model: User, as: 'adjusted_by_user', attributes: ['id', 'name', 'email'] },
            ],
            order: [['created_at', 'DESC']],
            distinct: true,
        });

        return paginatedResponse(res, adjustments.rows, {
            total: adjustments.count,
            page: parseInt(page) || 1,
            limit,
        }, 'Adjustment history fetched');
    } catch (error) { next(error); }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /inventory/transfers
// Create a new stock transfer (status: pending)
// ─────────────────────────────────────────────────────────────────────────────
const createTransfer = async (req, res, next) => {
    const t = await sequelize.transaction();
    try {
        const mode = await getInventoryMode(req.user.organization_id);
        if (mode !== 'multi_branch') {
            return errorResponse(res, 'Stock transfers are only available in multi-branch mode', 403);
        }

        const { from_branch_id, to_branch_id, notes, items, transfer_date } = req.body;

        if (from_branch_id === to_branch_id) {
            return errorResponse(res, 'Source and destination branches cannot be the same', 400);
        }

        if (!items || !Array.isArray(items) || items.length === 0) {
            return errorResponse(res, 'Transfer must include at least one item', 400);
        }

        // Generate transfer number
        const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const count = await StockTransfer.count({ transaction: t });
        const transfer_number = `ST-${dateStr}-${(count + 1).toString().padStart(4, '0')}`;

        // Validate source stock for all items
        for (const item of items) {
            const stock = await Stock.findOne({
                where: {
                    branch_id: from_branch_id,
                    product_id: item.product_id,
                    product_variant_id: item.product_variant_id || null,
                },
                transaction: t,
            });
            const available = parseFloat(stock?.quantity || 0);
            const needed = parseFloat(item.quantity);
            if (available < needed) {
                await t.rollback();
                return errorResponse(res, `Insufficient stock for product ${item.product_id}. Available: ${available}, Needed: ${needed}`, 400);
            }
        }

        // Create transfer header
        const transfer = await StockTransfer.create({
            organization_id: req.user.organization_id,
            from_branch_id,
            to_branch_id,
            user_id: req.user.id,
            transfer_number,
            transfer_date: transfer_date || new Date(),
            notes: notes || null,
            status: 'pending',
        }, { transaction: t });

        // Create transfer items
        for (const item of items) {
            await StockTransferItem.create({
                stock_transfer_id: transfer.id,
                product_id: item.product_id,
                product_variant_id: item.product_variant_id || null,
                quantity: parseFloat(item.quantity),
            }, { transaction: t });
        }

        await t.commit();
        return successResponse(res, transfer, 'Stock transfer created successfully', 201);
    } catch (error) {
        await t.rollback();
        next(error);
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /inventory/transfers
// List all transfers (with filters)
// ─────────────────────────────────────────────────────────────────────────────
const getTransfers = async (req, res, next) => {
    try {
        const { page, size, status, branch_id } = req.query;
        const { limit, offset } = getPagination(page, size);

        const where = { organization_id: req.user.organization_id };
        if (status) where.status = status;
        if (branch_id) {
            where[Op.or] = [{ from_branch_id: branch_id }, { to_branch_id: branch_id }];
        }

        const transfers = await StockTransfer.findAndCountAll({
            where,
            limit,
            offset,
            include: [
                { model: Branch, as: 'from_branch', attributes: ['id', 'name'] },
                { model: Branch, as: 'to_branch', attributes: ['id', 'name'] },
                { model: User, as: 'user', attributes: ['id', 'name'] },
                {
                    model: StockTransferItem,
                    as: 'items',
                    include: [
                        { model: Product, as: 'product', attributes: ['id', 'name', 'code'] },
                        { model: ProductVariant, as: 'variant', attributes: ['id', 'name', 'sku'], required: false },
                    ],
                },
            ],
            order: [['created_at', 'DESC']],
            distinct: true,
        });

        return paginatedResponse(res, transfers.rows, {
            total: transfers.count,
            page: parseInt(page) || 1,
            limit,
        }, 'Transfers fetched');
    } catch (error) { next(error); }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /inventory/transfers/:id
// Single transfer detail
// ─────────────────────────────────────────────────────────────────────────────
const getTransferById = async (req, res, next) => {
    try {
        const transfer = await StockTransfer.findOne({
            where: { id: req.params.id, organization_id: req.user.organization_id },
            include: [
                { model: Branch, as: 'from_branch', attributes: ['id', 'name'] },
                { model: Branch, as: 'to_branch', attributes: ['id', 'name'] },
                { model: User, as: 'user', attributes: ['id', 'name'] },
                {
                    model: StockTransferItem,
                    as: 'items',
                    include: [
                        { model: Product, as: 'product', attributes: ['id', 'name', 'code', 'image'] },
                        { model: ProductVariant, as: 'variant', attributes: ['id', 'name', 'sku'], required: false },
                    ],
                },
            ],
        });

        if (!transfer) return errorResponse(res, 'Transfer not found', 404);
        return successResponse(res, transfer, 'Transfer fetched');
    } catch (error) { next(error); }
};

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /inventory/transfers/:id/status
// Update transfer status, execute stock movement on 'completed'
// ─────────────────────────────────────────────────────────────────────────────
const updateTransferStatus = async (req, res, next) => {
    const t = await sequelize.transaction();
    try {
        const { status } = req.body;
        if (!['completed', 'cancelled'].includes(status)) {
            return errorResponse(res, 'Status must be completed or cancelled', 400);
        }

        const transfer = await StockTransfer.findOne({
            where: { id: req.params.id, organization_id: req.user.organization_id },
            include: [{ model: StockTransferItem, as: 'items' }],
            transaction: t,
        });

        if (!transfer) {
            await t.rollback();
            return errorResponse(res, 'Transfer not found', 404);
        }

        if (transfer.status !== 'pending') {
            await t.rollback();
            return errorResponse(res, `Transfer is already ${transfer.status}`, 400);
        }

        if (status === 'completed') {
            // Execute stock movements
            for (const item of transfer.items) {
                const qty = parseFloat(item.quantity);
                const stockWhere = {
                    product_id: item.product_id,
                    product_variant_id: item.product_variant_id || null,
                };

                // Deduct from source branch
                const srcStock = await Stock.findOne({
                    where: { ...stockWhere, branch_id: transfer.from_branch_id },
                    transaction: t,
                });
                if (!srcStock || parseFloat(srcStock.quantity) < qty) {
                    await t.rollback();
                    return errorResponse(res, `Insufficient stock to complete transfer for product ${item.product_id}`, 400);
                }
                await srcStock.decrement('quantity', { by: qty, transaction: t });

                // Add to destination branch
                const [destStock] = await Stock.findOrCreate({
                    where: { ...stockWhere, branch_id: transfer.to_branch_id },
                    defaults: { quantity: 0 },
                    transaction: t,
                });
                await destStock.increment('quantity', { by: qty, transaction: t });
            }
        }

        await transfer.update({ status }, { transaction: t });
        await t.commit();

        return successResponse(res, transfer, `Transfer ${status} successfully`);
    } catch (error) {
        await t.rollback();
        next(error);
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /inventory/settings
// GET the inventory mode setting for this org
// ─────────────────────────────────────────────────────────────────────────────
const getInventorySettings = async (req, res, next) => {
    try {
        const mode = await getInventoryMode(req.user.organization_id);
        return successResponse(res, { mode }, 'Inventory settings fetched');
    } catch (error) { next(error); }
};

// ─────────────────────────────────────────────────────────────────────────────
// PUT /inventory/settings
// Update inventory mode (Super Admin only, enforced by route permission)
// ─────────────────────────────────────────────────────────────────────────────
const updateInventorySettings = async (req, res, next) => {
    try {
        const { mode } = req.body;
        if (!['single_branch', 'multi_branch'].includes(mode)) {
            return errorResponse(res, 'Mode must be single_branch or multi_branch', 400);
        }

        const [setting] = await Setting.findOrCreate({
            where: { organization_id: req.user.organization_id, category: 'inventory', branch_id: null },
            defaults: { settings_data: { mode } },
        });

        await setting.update({ settings_data: { mode } });
        return successResponse(res, { mode }, 'Inventory settings updated');
    } catch (error) { next(error); }
};

module.exports = {
    getStockOverview,
    getStockSummary,
    createAdjustment,
    getAdjustments,
    createTransfer,
    getTransfers,
    getTransferById,
    updateTransferStatus,
    getInventorySettings,
    updateInventorySettings,
};
