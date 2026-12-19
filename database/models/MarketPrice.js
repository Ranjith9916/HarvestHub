const mongoose = require('mongoose');
const { PRODUCT_UNITS } = require('./Product');

const marketPriceHistorySchema = new mongoose.Schema(
  {
    date: { type: String, required: true, trim: true },
    mandiAvg: { type: Number, required: true, min: 0 },
    farmPrice: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const marketPriceSchema = new mongoose.Schema(
  {
    commodity: {
      type: String,
      required: [true, 'Commodity name is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    state: {
      type: String,
      trim: true,
      default: '',
    },
    district: {
      type: String,
      trim: true,
      default: '',
    },
    market: {
      type: String,
      required: [true, 'Market/Mandi name is required'],
      trim: true,
    },
    farmPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    mandiAvg: {
      type: Number,
      required: true,
      min: 0,
    },
    minPrice: {
      type: Number,
      min: 0,
      default: null,
    },
    maxPrice: {
      type: Number,
      min: 0,
      default: null,
    },
    modalPrice: {
      type: Number,
      min: 0,
      default: null,
    },
    unit: {
      type: String,
      enum: PRODUCT_UNITS,
      default: 'quintal',
    },
    dataSource: {
      type: String,
      required: true,
      trim: true,
    },
    dataType: {
      type: String,
      enum: ['Live APMC Feed', 'Verified Market Feed', 'Sample / Illustrative Data'],
      default: 'Sample / Illustrative Data',
    },
    lastUpdated: {
      type: String,
      required: true,
      trim: true,
    },
    priceHistory: {
      type: [marketPriceHistorySchema],
      default: [],
    },
    externalId: {
      type: String,
      trim: true,
      index: true,
      default: null,
    },
    syncedAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

const MarketPrice = mongoose.model('MarketPrice', marketPriceSchema);

module.exports = MarketPrice;
