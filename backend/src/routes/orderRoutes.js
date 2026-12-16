const express = require('express');
const {
  createOrder,
  simulateOrderPayment,
  listOrders,
  getOrderById,
  updateOrderStatus,
} = require('../controllers/orderController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const {
  createOrderSchema,
  simulatePaymentSchema,
  updateOrderStatusSchema,
} = require('../validators/orderValidator');

const router = express.Router();

router.use(protect);

router.get('/', listOrders);
router.get('/:id', getOrderById);
router.post('/', validateBody(createOrderSchema), createOrder);
router.post('/:id/payment', validateBody(simulatePaymentSchema), simulateOrderPayment);
router.patch('/:id/payment', validateBody(simulatePaymentSchema), simulateOrderPayment);
router.patch(
  '/:id/status',
  authorizeRoles('Farmer', 'Admin'),
  validateBody(updateOrderStatusSchema),
  updateOrderStatus
);

module.exports = router;
