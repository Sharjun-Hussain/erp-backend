const express = require('express');
const router = express.Router();
const attributeController = require('../controllers/attributeController');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');

router.use(authenticate);

router.get('/', checkPermission('Attribute View'), attributeController.getAllAttributes);
router.post('/', checkPermission('Attribute Management'), attributeController.createAttribute);
router.put('/:id', checkPermission('Attribute Management'), attributeController.updateAttribute);
router.delete('/:id', checkPermission('Attribute Management'), attributeController.deleteAttribute);

module.exports = router;
