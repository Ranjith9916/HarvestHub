const mongoose = require('mongoose');
const { PRODUCT_UNITS } = require('./Product');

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
      enum: ['Verified Market Feed', 'Sample / Illustrative Data'],
      default: 'Sample / Illustrative Data',
    },
    lastUpdated: {
      type: String,
      required: true,
      trim: true,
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
