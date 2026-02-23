const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');

router.use(authenticate);

// ── Inventory Settings (Super Admin only via Settings View permission) ──
router.get('/settings', checkPermission('Settings View'), inventoryController.getInventorySettings);
router.put('/settings', checkPermission('Settings Edit'), inventoryController.updateInventorySettings);

// ── Stock Overview ──
router.get('/stock', checkPermission('Stock View'), inventoryController.getStockOverview);
router.get('/stock/summary', checkPermission('Stock View'), inventoryController.getStockSummary);

// ── Stock Adjustments ──
router.post('/adjustments', checkPermission('Stock Adjustment'), inventoryController.createAdjustment);
router.get('/adjustments', checkPermission('Stock View'), inventoryController.getAdjustments);

// ── Stock Transfers (multi-branch mode only, enforced in controller) ──
router.post('/transfers', checkPermission('Stock Transfer'), inventoryController.createTransfer);
router.get('/transfers', checkPermission('Stock View'), inventoryController.getTransfers);
router.get('/transfers/:id', checkPermission('Stock View'), inventoryController.getTransferById);
router.patch('/transfers/:id/status', checkPermission('Stock Transfer'), inventoryController.updateTransferStatus);

module.exports = router;
