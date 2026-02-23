const express = require('express');
const router = express.Router();
const containerController = require('../controllers/containerController');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');

router.use(authenticate);

router.get('/', checkPermission('Unit View'), containerController.getAllContainers);
router.get('/active/list', containerController.getActiveContainersList);
router.post('/', checkPermission('Unit Management'), containerController.createContainer);
router.put('/:id', checkPermission('Unit Management'), containerController.updateContainer);

router.patch('/:id/activate', checkPermission('Unit Management'), (req, res, next) => {
    req.params.action = 'activate';
    containerController.toggleStatus(req, res, next);
});
router.patch('/:id/deactivate', checkPermission('Unit Management'), (req, res, next) => {
    req.params.action = 'deactivate';
    containerController.toggleStatus(req, res, next);
});
router.patch('/:id/:action', checkPermission('Unit Management'), containerController.toggleStatus);

module.exports = router;
