const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');

// Apply authentication to all report routes
router.use(authenticate);

// Sales Reports
router.get('/sales/daily', checkPermission('Sales Report'), reportController.getDailySales);
router.get('/sales/product', checkPermission('Sales Report'), reportController.getSalesByProduct);
router.get('/sales/returns', checkPermission('Sales Report'), reportController.getSalesReturnHistory);
router.get('/sales/categories', checkPermission('Sales Report'), reportController.getCategorySales);
router.get('/sales/item-count', checkPermission('Sales Report'), reportController.getSoldItemCount);
router.get('/sales/supplier-profit', checkPermission('Sales Report'), reportController.getSupplierProfit);
router.get('/sales/non-stock', checkPermission('Sales Report'), reportController.getNonStockSales);

// Stock Reports
router.get('/stocks/value', checkPermission('Inventory Report'), reportController.getStockValue);
router.get('/stocks/low-stock', checkPermission('Inventory Report'), reportController.getLowStock);
router.get('/stocks/transfers', checkPermission('Inventory Report'), reportController.getStockTransfers);
router.get('/stocks/summary', checkPermission('Inventory Report'), reportController.getStockSummary);

// Financial Reports
router.get('/finance/profit-loss', checkPermission('Financial Report'), reportController.getProfitLoss);
router.get('/finance/tax', checkPermission('Financial Report'), reportController.getTaxReport);
router.get('/finance/capital-balance', checkPermission('Financial Report'), reportController.getCapitalBalance);
router.get('/finance/cheques', checkPermission('Financial Report'), reportController.getChequeSummary);
router.get('/finance/trial-balance', checkPermission('Financial Report'), reportController.getTrialBalance);

// Customer Reports
router.get('/customers/history', checkPermission('Report View'), reportController.getCustomerHistory);

// Purchase Reports
router.get('/purchase/supplier-performance', checkPermission('Inventory Report'), reportController.getSupplierPerformance);

module.exports = router;
