const mongoose = require('mongoose');

const SERVICE_CATEGORIES = [
  'Tractor Rental',
  'Agricultural Equipment Rental',
  'Soil Testing',
  'Irrigation Repair',
  'Crop Spraying',
  'Transportation',
  'Equipment Maintenance',
];

const serviceSchema = new mongoose.Schema(
  {
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    serviceCategory: {
      type: String,
      enum: SERVICE_CATEGORIES,
      required: [true, 'Service category is required'],
    },
    serviceName: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
    },
    providerName: {
      type: String,
      required: [true, 'Provider name is required'],
      trim: true,
    },
    rate: {
      type: String,
      required: [true, 'Rate or starting price label is required'],
      trim: true,
    },
    priceValue: {
      type: Number,
      default: 0,
      min: 0,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    equipment: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    image: {
      type: String,
      default: '/images/srv-tractor.jpg',
    },
    verificationStatus: {
      type: String,
      enum: ['Pending Verification', 'Verified', 'Rejected'],
      default: 'Pending Verification',
    },
    availability: {
      type: String,
      enum: ['Available', 'Unavailable'],
      default: 'Available',
    },
    ratingAvg: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

const Service = mongoose.model('Service', serviceSchema);

module.exports = { Service, SERVICE_CATEGORIES };
