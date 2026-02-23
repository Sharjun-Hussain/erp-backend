const express = require('express');
const router = express.Router();
const chequeController = require('../controllers/chequeController');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');

router.use(authenticate);

router.get('/', checkPermission('Cheque View'), chequeController.getAllCheques);
router.get('/:id', checkPermission('Cheque View'), chequeController.getChequeById);
router.post('/', checkPermission('Cheque Management'), chequeController.createCheque);
router.patch('/:id/status', checkPermission('Cheque Management'), chequeController.updateChequeStatus);
router.delete('/:id', checkPermission('Cheque Management'), chequeController.deleteCheque);

module.exports = router;
