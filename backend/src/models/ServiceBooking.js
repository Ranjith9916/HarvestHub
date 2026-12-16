const mongoose = require('mongoose');

const BOOKING_STATUSES = ['Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'];

const serviceBookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
      index: true,
    },
    serviceName: { type: String, required: true, trim: true },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    providerName: { type: String, required: true, trim: true },
    requesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    farmerName: { type: String, required: true, trim: true },
    contact: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    date: { type: String, required: true, trim: true },
    notes: { type: String, trim: true, default: '' },
    estimatedPrice: { type: Number, default: 0, min: 0 },
    priceLabel: { type: String, default: '' },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'Pending',
    },
  },
  { timestamps: true }
);

const ServiceBooking = mongoose.model('ServiceBooking', serviceBookingSchema);

module.exports = { ServiceBooking, BOOKING_STATUSES };
