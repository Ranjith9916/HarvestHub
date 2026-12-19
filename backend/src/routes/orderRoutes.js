const express = require('express');
const {
  createOrder,
  simulateOrderPayment,
  listOrders,
  getOrderById,
  updateOrderStatus,
  requestOrderCancellation,
  verifyOrderCancellation,
} = require('../controllers/orderController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const {
  createOrderSchema,
  simulatePaymentSchema,
  updateOrderStatusSchema,
  requestCancelOrderSchema,
  verifyCancelOrderSchema,
} = require('../validators/orderValidator');

const router = express.Router();

router.use(protect);

router.get('/', listOrders);
router.get('/:id', getOrderById);
router.post('/', validateBody(createOrderSchema), createOrder);
router.post('/:id/payment', validateBody(simulatePaymentSchema), simulateOrderPayment);
router.patch('/:id/payment', validateBody(simulatePaymentSchema), simulateOrderPayment);
router.post('/:id/cancel', validateBody(requestCancelOrderSchema), requestOrderCancellation);
router.patch(
  '/:id/cancel-verify',
  authorizeRoles('Farmer', 'Admin'),
  validateBody(verifyCancelOrderSchema),
  verifyOrderCancellation
);
router.patch(
  '/:id/status',
  authorizeRoles('Farmer', 'Admin'),
  validateBody(updateOrderStatusSchema),
  updateOrderStatus
);

module.exports = router;
