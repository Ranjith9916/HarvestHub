const mongoose = require('mongoose');
const { PRODUCT_UNITS } = require('./Product');

const participantSchema = new mongoose.Schema(
  {
    buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    buyerName: { type: String, required: true, trim: true },
    contact: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    location: { type: String, required: true, trim: true },
    joinedAt: { type: String, required: true },
  },
  { _id: true }
);

const groupPurchaseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Group purchase title is required'],
      trim: true,
    },
    category: {
      type: String,
      trim: true,
      default: 'Grains',
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    farmerName: {
      type: String,
      required: [true, 'Farmer name is required'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    requiredQty: {
      type: Number,
      required: [true, 'Required quantity is required'],
      min: [1, 'Required quantity must be at least 1'],
    },
    joinedQty: {
      type: Number,
      default: 0,
      min: 0,
    },
    unit: {
      type: String,
      enum: PRODUCT_UNITS,
      default: 'kg',
    },
    groupPrice: {
      type: Number,
      required: [true, 'Group price is required'],
      min: [0, 'Group price cannot be negative'],
    },
    closingDate: {
      type: String,
      trim: true,
      default: '',
    },
    image: {
      type: String,
      default: '/images/prod-basmati.jpg',
    },
    membersJoined: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['Open', 'Funded', 'Closed'],
      default: 'Open',
    },
    participants: {
      type: [participantSchema],
      default: [],
    },
  },
  { timestamps: true }
);

const GroupPurchase = mongoose.model('GroupPurchase', groupPurchaseSchema);

module.exports = GroupPurchase;
