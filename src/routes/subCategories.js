const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');

router.use(authenticate);

router.get('/', checkPermission('Sub Category View'), categoryController.getAllSubCategories);
router.get('/active/list', categoryController.getActiveSubCategoriesList);
router.get('/list', categoryController.getActiveSubCategoriesList);
router.post('/', checkPermission('Sub Category Management'), categoryController.createSubCategory);
router.put('/:id', checkPermission('Sub Category Management'), categoryController.updateSubCategory);

router.patch('/:id/activate', checkPermission('Sub Category Management'), (req, res, next) => {
    req.params.action = 'activate';
    categoryController.toggleSubStatus(req, res, next);
});
router.patch('/:id/deactivate', checkPermission('Sub Category Management'), (req, res, next) => {
    req.params.action = 'deactivate';
    categoryController.toggleSubStatus(req, res, next);
});
router.patch('/:id/:action', checkPermission('Sub Category Management'), categoryController.toggleSubStatus);

module.exports = router;
