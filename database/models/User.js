const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const PUBLIC_ACCOUNT_TYPES = [
  'Farmer',
  'Consumer/Buyer',
  'Retailer/Wholesaler',
  'Agricultural Service Provider',
];

const ALL_ROLES = [...PUBLIC_ACCOUNT_TYPES, 'Admin'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    mobile: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 8,
      select: false,
    },
    role: {
      type: String,
      enum: ALL_ROLES,
      required: true,
      default: 'Consumer/Buyer',
    },
    accountStatus: {
      type: String,
      enum: ['Active', 'Deactivated'],
      default: 'Active',
    },

    // Farmer profile fields
    farmName: { type: String, trim: true, default: '' },
    farmLocation: { type: String, trim: true, default: '' },
    mainCrops: { type: [String], default: [] },
    farmSize: { type: String, trim: true, default: '' },
    submittedDocument: { type: String, trim: true, default: '' },
    farmerVerificationStatus: {
      type: String,
      enum: ['Pending Verification', 'Verified', 'Rejected'],
      default: 'Pending Verification',
    },
    image: { type: String, default: '/images/farmer-1.jpg' },
    bio: { type: String, trim: true, default: '' },

    // Agricultural Service Provider profile fields
    businessName: { type: String, trim: true, default: '' },
    serviceCategories: { type: [String], default: [] },
    serviceLocation: { type: String, trim: true, default: '' },
    serviceDescription: { type: String, trim: true, default: '' },
    equipmentOffered: { type: String, trim: true, default: '' },
    providerVerificationStatus: {
      type: String,
      enum: ['Pending Verification', 'Verified', 'Rejected'],
      default: 'Pending Verification',
    },

    // Buyer & Wholesaler profile / preferences
    companyName: { type: String, trim: true, default: '' },
    preferredDeliveryAddress: { type: String, trim: true, default: '' },
    settings: {
      lowStockThreshold: { type: Number, default: 25 },
      notifyOrders: { type: Boolean, default: true },
      allowPreBookings: { type: Boolean, default: true },
      orderUpdates: { type: Boolean, default: true },
      groupAlerts: { type: Boolean, default: true },
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.__v;
  return obj;
};

const User = mongoose.model('User', userSchema);

module.exports = { User, PUBLIC_ACCOUNT_TYPES, ALL_ROLES };
