const express = require('express');
const {
  getAdminOverview,
  listUsers,
  toggleUserStatus,
  verifyFarmer,
  verifyProvider,
  moderateProduct,
  listReviews,
  deleteReview,
} = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { moderateProductSchema } = require('../validators/productValidator');
const { verificationStatusSchema } = require('../validators/marketplaceValidator');

const router = express.Router();

router.use(protect, authorizeRoles('Admin'));

router.get('/overview', getAdminOverview);
router.get('/users', listUsers);
router.patch('/users/:id/status', toggleUserStatus);
router.patch('/farmers/:id/verify', validateBody(verificationStatusSchema), verifyFarmer);
router.patch('/providers/:id/verify', validateBody(verificationStatusSchema), verifyProvider);
router.patch('/products/:id/moderate', validateBody(moderateProductSchema), moderateProduct);
router.get('/reviews', listReviews);
router.delete('/reviews/:id', deleteReview);

module.exports = router;
