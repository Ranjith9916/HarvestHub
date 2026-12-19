const mongoose = require('mongoose');

const PRODUCT_UNITS = ['kg', 'quintal', 'ton', 'tonne', 'piece', 'litre', 'dozen', 'crate'];
const QUALITY_GRADES = [
  'A',
  'B',
  'C',
  'Grade A+',
  'Grade A',
  'Grade B',
  'Grade C',
  'Export Grade',
  'Certified Organic',
];

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: 160,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price must be non-negative'],
    },
    wholesaleRate: {
      type: Number,
      min: [0, 'Wholesale rate must be non-negative'],
      default: null,
    },
    unit: {
      type: String,
      enum: PRODUCT_UNITS,
      required: true,
      default: 'kg',
    },
    availableQty: {
      type: Number,
      required: [true, 'Available quantity is required'],
      min: [0, 'Available quantity cannot be negative'],
    },
    minOrderQty: {
      type: Number,
      default: 1,
      min: [1, 'Minimum order quantity must be at least 1'],
    },
    minBulkQty: {
      type: Number,
      default: null,
      min: [1, 'Minimum wholesale quantity must be at least 1'],
    },
    qualityGrade: {
      type: String,
      enum: QUALITY_GRADES,
      default: 'A',
    },
    harvestDate: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    image: {
      type: String,
      default: '/images/prod-tomatoes.jpg',
    },
    images: {
      type: [String],
      default: ['/images/prod-tomatoes.jpg'],
    },
    isOrganic: {
      type: Boolean,
      default: false,
    },
    qualityInfo: {
      type: String,
      trim: true,
      default: '',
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
    farmerVerification: {
      type: String,
      enum: ['Pending Verification', 'Verified', 'Rejected'],
      default: 'Pending Verification',
    },
    status: {
      type: String,
      enum: ['active', 'paused'],
      default: 'active',
    },
    moderationStatus: {
      type: String,
      enum: ['Approved', 'Pending', 'Flagged'],
      default: 'Approved',
    },
    cartAdds: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', location: 'text', farmerName: 'text' });

const Product = mongoose.model('Product', productSchema);

module.exports = { Product, PRODUCT_UNITS, QUALITY_GRADES };
