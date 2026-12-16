const GroupPurchase = require('../../../database/models/GroupPurchase');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const listGroupPurchases = asyncHandler(async (_req, res) => {
  const groups = await GroupPurchase.find().sort({ createdAt: -1 });
  res.json({ ok: true, count: groups.length, groupPurchases: groups });
});

const getGroupPurchaseById = asyncHandler(async (req, res) => {
  const group = await GroupPurchase.findById(req.params.id);
  if (!group) {
    throw new AppError('Group purchase pool not found.', 404);
  }
  res.json({ ok: true, groupPurchase: group });
});

const createGroupPurchase = asyncHandler(async (req, res) => {
  const body = req.body;
  const group = await GroupPurchase.create({
    ...body,
    createdBy: req.user._id,
    farmerName: body.farmerName || req.user.name,
    joinedQty: 0,
    membersJoined: 0,
    status: 'Open',
    participants: [],
  });

  res.status(201).json({ ok: true, groupPurchase: group });
});

const joinGroupPurchase = asyncHandler(async (req, res) => {
  const { buyerName, contact, quantity, location } = req.body;
  const today = new Date().toISOString().slice(0, 10);

  const participant = {
    buyerId: req.user._id,
    buyerName: buyerName || req.user.name,
    contact,
    quantity,
    location,
    joinedAt: today,
  };

  // Atomic capacity check: ensure joinedQty + quantity <= requiredQty
  const updated = await GroupPurchase.findOneAndUpdate(
    {
      _id: req.params.id,
      status: 'Open',
      $expr: { $lte: [{ $add: ['$joinedQty', quantity] }, '$requiredQty'] },
    },
    {
      $inc: { joinedQty: quantity, membersJoined: 1 },
      $push: { participants: { $each: [participant], $position: 0 } },
    },
    { new: true }
  );

  if (!updated) {
    const existing = await GroupPurchase.findById(req.params.id);
    if (!existing) {
      throw new AppError('Group purchase pool not found.', 404);
    }
    if (existing.status !== 'Open') {
      throw new AppError(`Group purchase pool is currently ${existing.status}.`, 400);
    }
    const remaining = Math.max(0, existing.requiredQty - existing.joinedQty);
    throw new AppError(
      `Requested quantity (${quantity}) exceeds remaining pool capacity (${remaining} ${existing.unit}).`,
      400
    );
  }

  if (updated.joinedQty >= updated.requiredQty && updated.status === 'Open') {
    updated.status = 'Funded';
    await updated.save();
  }

  res.json({ ok: true, groupPurchase: updated });
});

const deleteGroupPurchase = asyncHandler(async (req, res) => {
  const group = await GroupPurchase.findById(req.params.id);
  if (!group) {
    throw new AppError('Group purchase pool not found.', 404);
  }

  const isOwner = group.createdBy.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'Admin') {
    throw new AppError('Only the pool creator or an Admin can remove this group pool.', 403);
  }

  await group.deleteOne();
  res.json({ ok: true, message: 'Group buying pool removed.' });
});

module.exports = {
  listGroupPurchases,
  getGroupPurchaseById,
  createGroupPurchase,
  joinGroupPurchase,
  deleteGroupPurchase,
};
