const express = require('express');
const {
  listGroupPurchases,
  getGroupPurchaseById,
  createGroupPurchase,
  joinGroupPurchase,
  deleteGroupPurchase,
} = require('../controllers/groupPurchaseController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { createGroupSchema, joinGroupSchema } = require('../validators/marketplaceValidator');

const router = express.Router();

router.get('/', listGroupPurchases);
router.get('/:id', getGroupPurchaseById);
router.post(
  '/',
  protect,
  authorizeRoles('Farmer', 'Retailer/Wholesaler', 'Consumer/Buyer', 'Admin'),
  validateBody(createGroupSchema),
  createGroupPurchase
);
router.post('/:id/join', protect, validateBody(joinGroupSchema), joinGroupPurchase);
router.delete('/:id', protect, deleteGroupPurchase);

module.exports = router;
