const express = require('express');
const {
  listWholesaleRequests,
  createWholesaleRequest,
  negotiateWholesaleRequest,
  updateBulkOrderStatus,
} = require('../controllers/wholesaleController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const {
  createWholesaleSchema,
  negotiateWholesaleSchema,
  bulkStatusSchema,
} = require('../validators/marketplaceValidator');

const router = express.Router();

router.use(protect);

router.get('/', listWholesaleRequests);
router.post(
  '/',
  authorizeRoles('Retailer/Wholesaler', 'Consumer/Buyer', 'Admin'),
  validateBody(createWholesaleSchema),
  createWholesaleRequest
);
router.patch(
  '/:id/negotiate',
  authorizeRoles('Retailer/Wholesaler', 'Farmer', 'Admin'),
  validateBody(negotiateWholesaleSchema),
  negotiateWholesaleRequest
);
router.patch(
  '/:id/bulk-status',
  authorizeRoles('Farmer', 'Retailer/Wholesaler', 'Admin'),
  validateBody(bulkStatusSchema),
  updateBulkOrderStatus
);

module.exports = router;
