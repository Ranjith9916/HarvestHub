const mongoose = require('mongoose');
const { PRODUCT_UNITS } = require('./Product');

const reservationSchema = new mongoose.Schema(
  {
    reservationCode: { type: String, required: true },
    buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    buyerName: { type: String, required: true, trim: true },
    contact: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unit: { type: String, required: true },
    location: { type: String, required: true, trim: true },
    estimatedTotal: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Cancelled', 'Fulfilled'],
      default: 'Pending',
    },
  },
  { timestamps: true }
);

const harvestSchema = new mongoose.Schema(
  {
    crop: {
      type: String,
      required: [true, 'Crop name is required'],
      trim: true,
    },
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    farmerName: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    expectedDate: {
      type: String,
      required: [true, 'Expected harvest date is required'],
      trim: true,
    },
    expectedQty: {
      type: Number,
      required: true,
      min: [1, 'Expected quantity must be positive'],
    },
    availableQty: {
      type: Number,
      required: true,
      min: [0, 'Available quantity cannot be negative'],
    },
    unit: {
      type: String,
      enum: PRODUCT_UNITS,
      default: 'kg',
    },
    preBookPrice: {
      type: Number,
      required: [true, 'Pre-book price is required'],
      min: [0, 'Pre-book price must be non-negative'],
    },
    availability: {
      type: String,
      enum: ['Open', 'Closed'],
      default: 'Open',
    },
    image: {
      type: String,
      default: '/images/hero-farm.jpg',
    },
    reservations: {
      type: [reservationSchema],
      default: [],
    },
  },
  { timestamps: true }
);

const Harvest = mongoose.model('Harvest', harvestSchema);

module.exports = Harvest;
