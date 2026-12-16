const Harvest = require('../../../database/models/Harvest');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const listHarvests = asyncHandler(async (_req, res) => {
  const harvests = await Harvest.find().sort({ createdAt: -1 });
  res.json({ ok: true, count: harvests.length, harvests });
});

const getHarvestById = asyncHandler(async (req, res) => {
  const harvest = await Harvest.findById(req.params.id);
  if (!harvest) {
    throw new AppError('Upcoming harvest listing not found.', 404);
  }
  res.json({ ok: true, harvest });
});

const createHarvest = asyncHandler(async (req, res) => {
  const body = req.body;
  const availableQty =
    body.availableQty !== undefined ? body.availableQty : body.expectedQty;

  const harvest = await Harvest.create({
    ...body,
    availableQty,
    farmerId: req.user._id,
    farmerName: body.farmerName || req.user.name,
  });

  res.status(201).json({ ok: true, harvest });
});

const toggleHarvestAvailability = asyncHandler(async (req, res) => {
  const harvest = await Harvest.findById(req.params.id);
  if (!harvest) {
    throw new AppError('Upcoming harvest listing not found.', 404);
  }

  const isOwner = harvest.farmerId.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'Admin') {
    throw new AppError('You do not have permission to update this harvest.', 403);
  }

  harvest.availability = harvest.availability === 'Closed' ? 'Open' : 'Closed';
  await harvest.save();

  res.json({ ok: true, harvest });
});

const reserveHarvest = asyncHandler(async (req, res) => {
  const { buyerName, contact, quantity, location } = req.body;

  const existing = await Harvest.findById(req.params.id);
  if (!existing) {
    throw new AppError('Upcoming harvest listing not found.', 404);
  }

  const reservation = {
    reservationCode: `RES-${String(Date.now()).slice(-6)}`,
    buyerId: req.user._id,
    buyerName: buyerName || req.user.name,
    contact,
    quantity,
    unit: existing.unit,
    location,
    estimatedTotal: quantity * Number(existing.preBookPrice || 0),
    status: 'Pending',
  };

  const updated = await Harvest.findOneAndUpdate(
    {
      _id: req.params.id,
      availability: 'Open',
      availableQty: { $gte: quantity },
    },
    {
      $inc: { availableQty: -quantity },
      $push: { reservations: { $each: [reservation], $position: 0 } },
    },
    { new: true }
  );

  if (!updated) {
    if (existing.availability !== 'Open') {
      throw new AppError('Pre-harvest booking is currently closed for this crop.', 400);
    }
    throw new AppError(
      `Insufficient pre-harvest quantity. Requested ${quantity}, remaining ${existing.availableQty} ${existing.unit}.`,
      400
    );
  }

  res.status(201).json({
    ok: true,
    reservation: updated.reservations[0],
    harvest: updated,
  });
});

const updateReservationStatus = asyncHandler(async (req, res) => {
  const harvest = await Harvest.findById(req.params.id);
  if (!harvest) {
    throw new AppError('Upcoming harvest listing not found.', 404);
  }

  const isOwner = harvest.farmerId.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'Admin') {
    throw new AppError('Only the harvest farmer or Admin can manage reservations.', 403);
  }

  const reservation = harvest.reservations.id(req.params.reservationId);
  if (!reservation) {
    throw new AppError('Reservation not found.', 404);
  }

  const prevStatus = reservation.status;
  const nextStatus = req.body.status;
  reservation.status = nextStatus;

  if (nextStatus === 'Cancelled' && prevStatus !== 'Cancelled') {
    harvest.availableQty += reservation.quantity;
  }

  await harvest.save();
  res.json({ ok: true, reservation, harvest });
});

module.exports = {
  listHarvests,
  getHarvestById,
  createHarvest,
  toggleHarvestAvailability,
  reserveHarvest,
  updateReservationStatus,
};
