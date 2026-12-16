const WholesaleRequest = require('../../../database/models/WholesaleRequest');
const { Product } = require('../../../database/models/Product');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const listWholesaleRequests = asyncHandler(async (req, res) => {
  let filter = {};
  if (req.user.role === 'Retailer/Wholesaler' || req.user.role === 'Consumer/Buyer') {
    filter = { buyerId: req.user._id };
  } else if (req.user.role === 'Farmer') {
    filter = { $or: [{ farmerId: req.user._id }, { farmerId: null }] };
  }

  const requests = await WholesaleRequest.find(filter).sort({ createdAt: -1 });
  res.json({ ok: true, count: requests.length, wholesaleRequests: requests });
});

const createWholesaleRequest = asyncHandler(async (req, res) => {
  const body = req.body;
  let farmerId = null;

  if (body.productId) {
    const product = await Product.findById(body.productId);
    if (!product) {
      throw new AppError('Referenced product not found.', 404);
    }
    farmerId = product.farmerId;
  }

  const created = await WholesaleRequest.create({
    ...body,
    buyerId: req.user._id,
    buyerName: body.buyerName || req.user.name,
    farmerId,
    status: 'Negotiating',
    negotiationHistory: [
      {
        actorId: req.user._id,
        actorRole: req.user.role,
        actorName: req.user.name,
        offeredPrice: Number(body.targetPrice || 0),
        quantity: body.quantity,
        note: body.notes || 'Initial quotation request submitted.',
      },
    ],
  });

  res.status(201).json({ ok: true, wholesaleRequest: created });
});

const negotiateWholesaleRequest = asyncHandler(async (req, res) => {
  const doc = await WholesaleRequest.findById(req.params.id);
  if (!doc) {
    throw new AppError('Wholesale quotation request not found.', 404);
  }

  const isBuyer = doc.buyerId.toString() === req.user._id.toString();
  const isFarmer =
    req.user.role === 'Farmer' && (!doc.farmerId || doc.farmerId.toString() === req.user._id.toString());

  if (!isBuyer && !isFarmer && req.user.role !== 'Admin') {
    throw new AppError('You do not have permission to negotiate this request.', 403);
  }

  const { action, buyerOffer, farmerQuotation, quantity, note } = req.body;

  if (action === 'accept') {
    const agreedPrice = Number(
      farmerQuotation ?? buyerOffer ?? doc.farmerQuotation ?? doc.targetPrice ?? 0
    );
    const qty = Number(quantity || doc.quantity || 1);
    doc.status = 'Accepted';
    doc.agreedPrice = agreedPrice;
    doc.bulkOrder = {
      orderCode: `BLK-${String(Date.now()).slice(-6)}`,
      unitPrice: agreedPrice,
      totalAmount: agreedPrice * qty,
      status: 'Processing',
      createdAt: new Date(),
    };
  } else if (action === 'reject') {
    doc.status = 'Rejected';
  } else if (action === 'counteroffer') {
    if (buyerOffer !== undefined) doc.targetPrice = buyerOffer;
    if (quantity !== undefined) doc.quantity = quantity;
    doc.status = 'Negotiating';
    doc.negotiationHistory.push({
      actorId: req.user._id,
      actorRole: req.user.role,
      actorName: req.user.name,
      offeredPrice: Number(buyerOffer ?? doc.targetPrice ?? 0),
      quantity: doc.quantity,
      note: note || 'Buyer submitted counteroffer.',
    });
  } else if (action === 'quote') {
    if (farmerQuotation !== undefined) doc.farmerQuotation = farmerQuotation;
    if (quantity !== undefined) doc.quantity = quantity;
    doc.status = 'Negotiating';
    doc.negotiationHistory.push({
      actorId: req.user._id,
      actorRole: req.user.role,
      actorName: req.user.name,
      offeredPrice: Number(farmerQuotation ?? doc.farmerQuotation ?? 0),
      quantity: doc.quantity,
      note: note || 'Farmer submitted quotation.',
    });
  }

  await doc.save();
  res.json({ ok: true, wholesaleRequest: doc });
});

const updateBulkOrderStatus = asyncHandler(async (req, res) => {
  const doc = await WholesaleRequest.findById(req.params.id);
  if (!doc) {
    throw new AppError('Wholesale request not found.', 404);
  }

  if (doc.status !== 'Accepted' || !doc.bulkOrder || doc.bulkOrder.status === 'None') {
    throw new AppError('Bulk order has not been confirmed for this quotation yet.', 400);
  }

  doc.bulkOrder.status = req.body.status;
  await doc.save();
  res.json({ ok: true, wholesaleRequest: doc });
});

module.exports = {
  listWholesaleRequests,
  createWholesaleRequest,
  negotiateWholesaleRequest,
  updateBulkOrderStatus,
};
