const express = require('express');
const {
  listServices,
  getServiceById,
  createService,
  toggleServiceAvailability,
  deleteService,
  addServiceReview,
} = require('../controllers/serviceController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const {
  createServiceSchema,
  createReviewSchema,
} = require('../validators/marketplaceValidator');

const router = express.Router();

router.get('/', listServices);
router.get('/:id', getServiceById);
router.post(
  '/',
  protect,
  authorizeRoles('Agricultural Service Provider', 'Admin'),
  validateBody(createServiceSchema),
  createService
);
router.patch(
  '/:id/availability',
  protect,
  authorizeRoles('Agricultural Service Provider', 'Admin'),
  toggleServiceAvailability
);
router.delete(
  '/:id',
  protect,
  authorizeRoles('Agricultural Service Provider', 'Admin'),
  deleteService
);
router.post(
  '/:id/reviews',
  protect,
  validateBody(createReviewSchema),
  addServiceReview
);

module.exports = router;
