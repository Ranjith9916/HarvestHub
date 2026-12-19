const mongoose = require('mongoose');

const PAYMENT_METHODS = ['Demo UPI', 'Demo Card', 'Cash on Delivery'];
const PAYMENT_STATUSES = ['pending', 'paid', 'failed'];
const DELIVERY_STAGES = [
  'Order Placed',
  'Payment Confirmed',
  'Farmer Processing',
  'Ready for Dispatch',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: { type: String, required: true },
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    farmerName: { type: String, required: true },
    image: { type: String, default: '/images/prod-tomatoes.jpg' },
    qty: { type: Number, required: true, min: 1 },
    unit: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const trackingEventSchema = new mongoose.Schema(
  {
    stage: { type: String, enum: DELIVERY_STAGES, required: true },
    note: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
    },
    transactionRef: {
      type: String,
      required: true,
    },
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    buyerName: { type: String, required: true, trim: true },
    buyerContact: { type: String, required: true, trim: true },
    deliveryAddress: { type: String, required: true, trim: true },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'pending',
    },
    deliveryStatus: {
      type: String,
      enum: DELIVERY_STAGES,
      default: 'Order Placed',
    },
    items: {
      type: [orderItemSchema],
      validate: [(arr) => arr.length > 0, 'Order must contain at least one item'],
    },
    productsSummary: { type: String, default: '' },
    totalQty: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryCharge: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    trackingHistory: {
      type: [trackingEventSchema],
      default: [],
    },
    cancellationStatus: {
      type: String,
      enum: ['None', 'Pending Farmer Verification', 'Approved', 'Rejected'],
      default: 'None',
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: '',
    },
    cancellationRequestedAt: {
      type: Date,
      default: null,
    },
    cancellationVerifiedAt: {
      type: Date,
      default: null,
    },
    stockRestored: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const Order = mongoose.model('Order', orderSchema);

module.exports = { Order, PAYMENT_METHODS, PAYMENT_STATUSES, DELIVERY_STAGES };
