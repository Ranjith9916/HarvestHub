const express = require('express');
const {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  toggleProductStatus,
  deleteProduct,
  addProductReview,
} = require('../controllers/productController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const {
  createProductSchema,
  updateProductSchema,
} = require('../validators/productValidator');
const { createReviewSchema } = require('../validators/marketplaceValidator');

const router = express.Router();

router.get('/', listProducts);
router.get('/:id', getProductById);
router.post(
  '/',
  protect,
  authorizeRoles('Farmer', 'Admin'),
  validateBody(createProductSchema),
  createProduct
);
router.put(
  '/:id',
  protect,
  authorizeRoles('Farmer', 'Admin'),
  validateBody(updateProductSchema),
  updateProduct
);
router.patch(
  '/:id',
  protect,
  authorizeRoles('Farmer', 'Admin'),
  validateBody(updateProductSchema),
  updateProduct
);
router.patch(
  '/:id/status',
  protect,
  authorizeRoles('Farmer', 'Admin'),
  toggleProductStatus
);
router.delete('/:id', protect, authorizeRoles('Farmer', 'Admin'), deleteProduct);
router.post(
  '/:id/reviews',
  protect,
  validateBody(createReviewSchema),
  addProductReview
);

module.exports = router;
