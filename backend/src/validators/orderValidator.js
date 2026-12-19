const { z } = require('zod');
const { PAYMENT_METHODS, DELIVERY_STAGES } = require('../../../database/models/Order');

const orderItemSchema = z.object({
  productId: z.string().trim().min(1, 'productId is required'),
  qty: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
});

const createOrderSchema = z.object({
  buyerName: z.string().trim().min(2).optional(),
  buyerContact: z.string().trim().min(5, 'Contact details are required'),
  deliveryAddress: z.string().trim().min(5, 'Delivery address is required'),
  deliveryCharge: z.coerce.number().min(0).default(0),
  paymentMethod: z.enum(PAYMENT_METHODS),
  simulateOutcome: z.enum(['paid', 'failed']).optional(),
  items: z.array(orderItemSchema).min(1, 'Order must contain at least one item'),
});

const simulatePaymentSchema = z.object({
  paymentMethod: z.enum(PAYMENT_METHODS).optional(),
  outcome: z.enum(['paid', 'failed']),
});

const updateOrderStatusSchema = z.object({
  deliveryStatus: z.enum(DELIVERY_STAGES),
  paymentStatus: z.enum(['pending', 'paid', 'failed']).optional(),
  note: z.string().trim().max(300).optional(),
});

const requestCancelOrderSchema = z.object({
  reason: z.string().trim().max(300).optional().default(''),
});

const verifyCancelOrderSchema = z.object({
  decision: z.enum(['approve', 'reject']),
  note: z.string().trim().max(300).optional().default(''),
});

module.exports = {
  createOrderSchema,
  simulatePaymentSchema,
  updateOrderStatusSchema,
  requestCancelOrderSchema,
  verifyCancelOrderSchema,
};
