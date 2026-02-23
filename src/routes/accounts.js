const express = require('express');
const router = express.Router();
const accountController = require('../controllers/accountController');
const auth = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');

router.use(auth);

router.get('/', checkPermission('Account View'), accountController.getAllAccounts);
router.post('/', checkPermission('Account Management'), accountController.createAccount);
router.put('/:id', checkPermission('Account Management'), accountController.updateAccount);
router.get('/:id/ledger', checkPermission('Account View'), accountController.getAccountLedger);
router.post('/:id/opening-balance', checkPermission('Account Management'), accountController.setOpeningBalance);
router.post('/transfer', checkPermission('Account Management'), accountController.transferFunds);
router.post('/journal', checkPermission('Transaction Create'), accountController.createJournalEntry);

module.exports = router;
