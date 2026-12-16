const { Service } = require('../../../database/models/Service');
const { ServiceBooking } = require('../../../database/models/ServiceBooking');
const Review = require('../../../database/models/Review');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const listServices = asyncHandler(async (req, res) => {
  const { category, location, search } = req.query;
  const filter = {};

  if (category && category !== 'All') filter.serviceCategory = category;
  if (location && location !== 'All') {
    filter.location = { $regex: location, $options: 'i' };
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), 'i');
    filter.$or = [{ serviceName: regex }, { providerName: regex }, { equipment: regex }];
  }

  const services = await Service.find(filter).sort({ createdAt: -1 });
  res.json({ ok: true, count: services.length, services });
});

const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError('Agricultural service not found.', 404);
  }

  const reviews = await Review.find({ targetType: 'service', serviceId: service._id }).sort({
    createdAt: -1,
  });

  res.json({ ok: true, service, reviews });
});

const createService = asyncHandler(async (req, res) => {
  const body = req.body;
  const parsedPrice =
    body.priceValue || Number(String(body.rate).replace(/[^\d.]/g, '')) || 0;

  const service = await Service.create({
    ...body,
    priceValue: parsedPrice,
    providerId: req.user._id,
    providerName: body.providerName || req.user.businessName || req.user.name,
    verificationStatus: req.user.providerVerificationStatus || 'Pending Verification',
    availability: 'Available',
  });

  res.status(201).json({ ok: true, service });
});

const toggleServiceAvailability = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError('Agricultural service not found.', 404);
  }

  const isOwner = service.providerId.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'Admin') {
    throw new AppError('Only the service provider or Admin can update availability.', 403);
  }

  service.availability = service.availability === 'Unavailable' ? 'Available' : 'Unavailable';
  await service.save();
  res.json({ ok: true, service });
});

const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError('Agricultural service not found.', 404);
  }

  const isOwner = service.providerId.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'Admin') {
    throw new AppError('Only the service provider or Admin can delete this service.', 403);
  }

  await service.deleteOne();
  res.json({ ok: true, message: 'Service removed.' });
});

const addServiceReview = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError('Agricultural service not found.', 404);
  }

  const review = await Review.create({
    targetType: 'service',
    serviceId: service._id,
    authorId: req.user._id,
    authorName: req.user.name,
    rating: req.body.rating,
    comment: req.body.comment,
  });

  const stats = await Review.aggregate([
    { $match: { targetType: 'service', serviceId: service._id } },
    { $group: { _id: '$serviceId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  if (stats[0]) {
    service.ratingAvg = Number(stats[0].avg.toFixed(1));
    service.reviewCount = stats[0].count;
    await service.save();
  }

  res.status(201).json({ ok: true, review, service });
});

const listBookings = asyncHandler(async (req, res) => {
  let filter = {};
  if (req.user.role === 'Agricultural Service Provider') {
    filter = { $or: [{ providerId: req.user._id }, { requesterId: req.user._id }] };
  } else if (req.user.role !== 'Admin') {
    filter = { requesterId: req.user._id };
  }

  const bookings = await ServiceBooking.find(filter).sort({ createdAt: -1 });
  res.json({ ok: true, count: bookings.length, bookings });
});

const createBooking = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.body.serviceId);
  if (!service) {
    throw new AppError('Agricultural service not found.', 404);
  }

  if (service.availability === 'Unavailable') {
    throw new AppError('This service is currently unavailable for booking.', 400);
  }

  const booking = await ServiceBooking.create({
    bookingCode: `SBK-${String(Date.now()).slice(-6)}-${Math.floor(100 + Math.random() * 900)}`,
    serviceId: service._id,
    serviceName: service.serviceName,
    providerId: service.providerId,
    providerName: service.providerName,
    requesterId: req.user._id,
    farmerName: req.body.farmerName || req.user.name,
    contact: req.body.contact,
    location: req.body.location,
    date: req.body.date,
    notes: req.body.notes || '',
    estimatedPrice: req.body.estimatedPrice ?? service.priceValue ?? 0,
    priceLabel: service.rate,
    status: 'Pending',
  });

  res.status(201).json({ ok: true, booking });
});

const updateBookingStatus = asyncHandler(async (req, res) => {
  const booking = await ServiceBooking.findById(req.params.id);
  if (!booking) {
    throw new AppError('Service booking not found.', 404);
  }

  const isProvider = booking.providerId.toString() === req.user._id.toString();
  const isRequester = booking.requesterId.toString() === req.user._id.toString();

  if (req.body.status === 'Cancelled' && (isRequester || isProvider || req.user.role === 'Admin')) {
    booking.status = 'Cancelled';
  } else if (isProvider || req.user.role === 'Admin') {
    booking.status = req.body.status;
  } else {
    throw new AppError('Only the assigned provider or Admin can update booking status.', 403);
  }

  await booking.save();
  res.json({ ok: true, booking });
});

module.exports = {
  listServices,
  getServiceById,
  createService,
  toggleServiceAvailability,
  deleteService,
  addServiceReview,
  listBookings,
  createBooking,
  updateBookingStatus,
};
