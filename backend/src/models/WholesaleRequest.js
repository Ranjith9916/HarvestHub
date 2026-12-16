const mongoose = require('mongoose');

const negotiationEntrySchema = new mongoose.Schema(
  {
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    actorRole: { type: String, required: true },
    actorName: { type: String, required: true },
    offeredPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    note: { type: String, trim: true, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const wholesaleRequestSchema = new mongoose.Schema(
  {
    mode: {
      type: String,
      enum: ['rfq', 'negotiate'],
      default: 'rfq',
    },
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    buyerName: { type: String, required: true, trim: true },
    contact: { type: String, required: true, trim: true },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    productName: { type: String, required: true, trim: true },
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    quantity: { type: Number, required: true, min: 1 },
    unit: { type: String, default: 'kg' },
    targetPrice: { type: Number, min: 0, default: null },
    farmerQuotation: { type: Number, min: 0, default: null },
    agreedPrice: { type: Number, min: 0, default: null },
    deliveryLocation: { type: String, trim: true, default: '' },
    requiredDeliveryDate: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['Negotiating', 'Accepted', 'Rejected'],
      default: 'Negotiating',
    },
    negotiationHistory: {
      type: [negotiationEntrySchema],
      default: [],
    },
    bulkOrder: {
      orderCode: { type: String, default: '' },
      unitPrice: { type: Number, default: 0 },
      totalAmount: { type: Number, default: 0 },
      status: {
        type: String,
        enum: ['None', 'Processing', 'Dispatched', 'Delivered', 'Cancelled'],
        default: 'None',
      },
      createdAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

const WholesaleRequest = mongoose.model('WholesaleRequest', wholesaleRequestSchema);

module.exports = WholesaleRequest;
