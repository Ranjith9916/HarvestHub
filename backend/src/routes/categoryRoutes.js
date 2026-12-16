const express = require('express');
const {
  listCategories,
  createCategory,
  deleteCategory,
} = require('../controllers/catalogController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { createCategorySchema } = require('../validators/marketplaceValidator');

const router = express.Router();

router.get('/', listCategories);
router.post(
  '/',
  protect,
  authorizeRoles('Admin'),
  validateBody(createCategorySchema),
  createCategory
);
router.delete('/:id', protect, authorizeRoles('Admin'), deleteCategory);

module.exports = router;
