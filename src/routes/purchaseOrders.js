const express = require('express');
const router = express.Router();
const poController = require('../controllers/purchaseOrderController');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');

router.use(authenticate);

router.get('/', checkPermission('Purchase Order View'), poController.getAllPurchaseOrders);
router.post('/', checkPermission('Purchase Order Create'), poController.createPurchaseOrder);
router.get('/:id', checkPermission('Purchase Order View'), poController.getPurchaseOrderById);
router.patch('/:id/approve', checkPermission('Purchase Order Edit'), poController.approvePurchaseOrder);
router.get('/:id/pdf', checkPermission('Purchase Order View'), poController.generatePOPDF);
router.put('/:id', checkPermission('Purchase Order Edit'), poController.updatePurchaseOrder);
router.delete('/:id', checkPermission('Purchase Order Delete'), poController.deletePurchaseOrder);

module.exports = router;
