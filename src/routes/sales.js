const express = require('express');
const router = express.Router();
const saleController = require('../controllers/saleController');
const saleReturnController = require('../controllers/saleReturnController');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');

router.use(authenticate);

router.get('/', checkPermission('Sale View'), saleController.getAllSales);
router.get('/:id', checkPermission('Sale View'), saleController.getSaleById);
router.post('/', checkPermission('Sale Create'), saleController.createSale);
router.delete('/:id', checkPermission('Sale Delete'), saleController.deleteSale);

// Returns
router.get('/returns/list', checkPermission('Sale Return View'), saleReturnController.getAllSaleReturns);
router.get('/returns/:id', checkPermission('Sale Return View'), saleReturnController.getSaleReturnById);
router.post('/returns', checkPermission('Sale Return Create'), saleReturnController.createSaleReturn);

module.exports = router;
