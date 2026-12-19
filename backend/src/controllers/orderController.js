const crypto = require('crypto');
const { Order } = require('../../../database/models/Order');
const { Product } = require('../../../database/models/Product');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

function generateOrderRef(prefix) {
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${String(Date.now()).slice(-6)}-${token}`;
}

async function restoreOrderStock(items) {
  await Promise.all(
    items.map((item) =>
      Product.findByIdAndUpdate(item.productId, {
        $inc: { availableQty: item.qty },
      })
    )
  );
}

function resolveItemUnitPrice(product, isWholesaler) {
  const retail = Number(product.price || 0);
  if (!isWholesaler) return retail;
  const wholesale = Number(product.wholesaleRate);
  if (Number.isFinite(wholesale) && wholesale > 0) return wholesale;
  return retail > 0 ? Math.max(1, Math.round(retail * 0.85 * 100) / 100) : 0;
}

function resolveItemMinQty(product, isWholesaler) {
  const retailMin = Math.max(1, Number(product.minOrderQty || 1));
  if (!isWholesaler) return retailMin;
  const bulkMin =
    Number(product.minBulkQty) > 0
      ? Number(product.minBulkQty)
      : Math.max(10, retailMin * 5);
  return Math.min(Math.max(1, Number(product.availableQty || 1)), bulkMin);
}

const createOrder = asyncHandler(async (req, res) => {
  const {
    buyerName,
    buyerContact,
    deliveryAddress,
    deliveryCharge = 0,
    paymentMethod,
    simulateOutcome,
    items,
  } = req.body;
  const isWholesaler = req.user.role === 'Retailer/Wholesaler';

  // Merge duplicate productIds in the request before deducting stock
  const mergedMap = new Map();
  for (const item of items) {
    const key = String(item.productId);
    mergedMap.set(key, (mergedMap.get(key) || 0) + Number(item.qty));
  }
  const normalizedItems = Array.from(mergedMap.entries()).map(([productId, qty]) => ({
    productId,
    qty,
  }));

  const isImmediateFailure = simulateOutcome === 'failed';
  const deducted = [];
  const resolvedItems = [];

  try {
    for (const reqItem of normalizedItems) {
      const existing = await Product.findById(reqItem.productId);
      if (!existing) {
        throw new AppError(`Product ${reqItem.productId} not found.`, 404);
      }
      if (existing.status !== 'active' || existing.moderationStatus === 'Flagged') {
        throw new AppError(`Product "${existing.name}" is currently unavailable.`, 400);
      }
      const requiredMinQty = resolveItemMinQty(existing, isWholesaler);
      if (reqItem.qty < requiredMinQty) {
        throw new AppError(
          `Minimum ${isWholesaler ? 'wholesale ' : ''}order quantity for "${existing.name}" is ${requiredMinQty} ${existing.unit}.`,
          400
        );
      }

      if (isImmediateFailure) {
        if (existing.availableQty < reqItem.qty) {
          throw new AppError(
            `Insufficient stock for "${existing.name}". Requested ${reqItem.qty}, available ${existing.availableQty}.`,
            400
          );
        }
        resolvedItems.push({
          productId: existing._id,
          name: existing.name,
          farmerId: existing.farmerId,
          farmerName: existing.farmerName,
          image: existing.image,
          qty: reqItem.qty,
          unit: existing.unit,
          price: resolveItemUnitPrice(existing, isWholesaler),
        });
        continue;
      }

      // Atomic conditional stock deduction using $gte so concurrent orders cannot oversell
      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: existing._id,
          status: 'active',
          moderationStatus: { $ne: 'Flagged' },
          availableQty: { $gte: reqItem.qty },
        },
        {
          $inc: { availableQty: -reqItem.qty, cartAdds: 1 },
        },
        { new: true }
      );

      if (!updatedProduct) {
        const latest = await Product.findById(existing._id).select('availableQty');
        const remaining = latest ? latest.availableQty : 0;
        throw new AppError(
          `Insufficient stock for "${existing.name}". Requested ${reqItem.qty}, available ${remaining}.`,
          400
        );
      }

      deducted.push({ productId: updatedProduct._id, qty: reqItem.qty });
      resolvedItems.push({
        productId: updatedProduct._id,
        name: updatedProduct.name,
        farmerId: updatedProduct.farmerId,
        farmerName: updatedProduct.farmerName,
        image: updatedProduct.image,
        qty: reqItem.qty,
        unit: updatedProduct.unit,
        price: resolveItemUnitPrice(updatedProduct, isWholesaler),
      });
    }

    const totalQty = resolvedItems.reduce((sum, i) => sum + i.qty, 0);
    const subtotal = resolvedItems.reduce((sum, i) => sum + i.qty * i.price, 0);
    const totalAmount = subtotal + Number(deliveryCharge || 0);
    const productsSummary = resolvedItems.map((i) => `${i.name} (${i.qty} ${i.unit})`).join(', ');

    let paymentStatus = 'pending';
    let deliveryStatus = 'Order Placed';
    let stockRestored = false;
    const trackingHistory = [
      {
        stage: 'Order Placed',
        note: `Order submitted via ${paymentMethod}.`,
      },
    ];

    if (isImmediateFailure) {
      paymentStatus = 'failed';
      deliveryStatus = 'Cancelled';
      stockRestored = true;
      trackingHistory.push({
        stage: 'Cancelled',
        note: `Simulated ${paymentMethod} payment failed. No inventory deducted.`,
      });
    } else if (
      simulateOutcome === 'paid' ||
      paymentMethod === 'Demo UPI' ||
      paymentMethod === 'Demo Card'
    ) {
      paymentStatus = 'paid';
      deliveryStatus = 'Payment Confirmed';
      trackingHistory.push({
        stage: 'Payment Confirmed',
        note: `Simulated ${paymentMethod} payment completed.`,
      });
    }

    const order = await Order.create({
      orderNumber: generateOrderRef('ORD'),
      transactionRef: generateOrderRef('TXN-HH'),
      buyerId: req.user._id,
      buyerName: buyerName || req.user.name,
      buyerContact,
      deliveryAddress,
      paymentMethod,
      paymentStatus,
      deliveryStatus,
      items: resolvedItems,
      productsSummary,
      totalQty,
      subtotal,
      deliveryCharge: Number(deliveryCharge || 0),
      totalAmount,
      trackingHistory,
      stockRestored,
    });

    res.status(201).json({ ok: true, order });
  } catch (err) {
    if (deducted.length > 0) {
      await restoreOrderStock(deducted);
    }
    throw err;
  }
});

const simulateOrderPayment = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  const isBuyer = order.buyerId.toString() === req.user._id.toString();
  if (!isBuyer && req.user.role !== 'Admin') {
    throw new AppError('Only the order buyer or an Admin can update payment status.', 403);
  }

  const nextMethod = req.body.paymentMethod || order.paymentMethod;

  if (req.body.outcome === 'paid') {
    if (order.stockRestored || order.deliveryStatus === 'Cancelled') {
      throw new AppError(
        'Cannot complete payment on a cancelled order whose stock was already restored.',
        400
      );
    }
    if (order.paymentStatus === 'paid') {
      throw new AppError('Payment has already been completed for this order.', 400);
    }
    order.paymentMethod = nextMethod;
    order.paymentStatus = 'paid';
    if (order.deliveryStatus === 'Order Placed') {
      order.deliveryStatus = 'Payment Confirmed';
      order.trackingHistory.push({
        stage: 'Payment Confirmed',
        note: `Simulated ${nextMethod} payment confirmed.`,
      });
    }
    await order.save();
    return res.json({ ok: true, order });
  }

  if (
    order.paymentStatus === 'paid' ||
    ['Ready for Dispatch', 'Out for Delivery', 'Delivered'].includes(order.deliveryStatus)
  ) {
    throw new AppError(
      'Cannot mark an already paid or dispatched order as payment failed.',
      400
    );
  }

  // Atomic lock on stockRestored: false so concurrent failed callbacks cannot double-restore stock
  const lockedOrder = await Order.findOneAndUpdate(
    { _id: order._id, stockRestored: false },
    {
      $set: {
        paymentMethod: nextMethod,
        paymentStatus: 'failed',
        deliveryStatus: 'Cancelled',
        stockRestored: true,
      },
      $push: {
        trackingHistory: {
          stage: 'Cancelled',
          note: `Simulated ${nextMethod} payment failed; inventory restored.`,
        },
      },
    },
    { new: true }
  );

  if (lockedOrder) {
    await restoreOrderStock(lockedOrder.items);
    return res.json({ ok: true, order: lockedOrder });
  }

  const latestOrder = await Order.findById(order._id);
  return res.json({ ok: true, order: latestOrder });
});

const listOrders = asyncHandler(async (req, res) => {
  let filter = {};
  if (req.user.role === 'Farmer') {
    filter = {
      $or: [{ 'items.farmerId': req.user._id }, { buyerId: req.user._id }],
    };
  } else if (req.user.role !== 'Admin') {
    filter = { buyerId: req.user._id };
  }

  const orders = await Order.find(filter).sort({ createdAt: -1 });
  res.json({ ok: true, count: orders.length, orders });
});

const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  const isBuyer = order.buyerId.toString() === req.user._id.toString();
  const isFarmerInvolved = order.items.some(
    (item) => item.farmerId.toString() === req.user._id.toString()
  );

  if (!isBuyer && !isFarmerInvolved && req.user.role !== 'Admin') {
    throw new AppError('Access denied for this order.', 403);
  }

  res.json({ ok: true, order });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  const isFarmerInvolved = order.items.some(
    (item) => item.farmerId.toString() === req.user._id.toString()
  );
  if (!isFarmerInvolved && req.user.role !== 'Admin') {
    throw new AppError('Only an involved Farmer or Admin can update order status.', 403);
  }

  const { deliveryStatus, paymentStatus, note } = req.body;

  if (order.deliveryStatus === 'Cancelled' && deliveryStatus !== 'Cancelled') {
    throw new AppError('Cannot reactivate an order that has already been cancelled.', 400);
  }

  if (order.deliveryStatus === 'Delivered' && deliveryStatus === 'Cancelled') {
    throw new AppError('Delivered orders cannot be cancelled.', 400);
  }

  if (deliveryStatus === 'Cancelled') {
    const lockedCancel = await Order.findOneAndUpdate(
      { _id: order._id, stockRestored: false },
      {
        $set: {
          deliveryStatus: 'Cancelled',
          cancellationStatus: 'Approved',
          cancellationVerifiedAt: new Date(),
          ...(paymentStatus ? { paymentStatus } : {}),
          stockRestored: true,
        },
        $push: {
          trackingHistory: {
            stage: 'Cancelled',
            note: note || 'Order cancelled; inventory restored.',
          },
        },
      },
      { new: true }
    );

    if (lockedCancel) {
      await restoreOrderStock(lockedCancel.items);
      return res.json({ ok: true, order: lockedCancel });
    }
  }

  order.deliveryStatus = deliveryStatus;
  if (paymentStatus) {
    order.paymentStatus = paymentStatus;
  }
  order.trackingHistory.push({
    stage: deliveryStatus,
    note: note || `Order status updated to ${deliveryStatus}.`,
  });

  await order.save();
  res.json({ ok: true, order });
});

const requestOrderCancellation = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  const isBuyer = order.buyerId.toString() === req.user._id.toString();
  if (!isBuyer && req.user.role !== 'Admin') {
    throw new AppError('Only the order buyer or an Admin can request order cancellation.', 403);
  }

  if (order.deliveryStatus === 'Cancelled' || order.stockRestored) {
    throw new AppError('Order is already cancelled.', 400);
  }

  if (order.deliveryStatus === 'Delivered') {
    throw new AppError('Delivered orders cannot be cancelled.', 400);
  }

  if (order.cancellationStatus === 'Pending Farmer Verification') {
    throw new AppError('Cancellation request is already awaiting farmer verification.', 400);
  }

  const reason = (req.body.reason || '').trim() || 'Buyer requested order cancellation';
  order.cancellationStatus = 'Pending Farmer Verification';
  order.cancellationReason = reason;
  order.cancellationRequestedAt = new Date();
  order.trackingHistory.push({
    stage: order.deliveryStatus,
    note: `Cancellation requested (${reason}). Quantity will be restored after Farmer verification.`,
  });

  await order.save();
  res.json({ ok: true, order });
});

const verifyOrderCancellation = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  const isFarmerInvolved = order.items.some(
    (item) => item.farmerId.toString() === req.user._id.toString()
  );
  if (!isFarmerInvolved && req.user.role !== 'Admin') {
    throw new AppError('Only an involved Farmer or Admin can verify order cancellation.', 403);
  }

  if (order.deliveryStatus === 'Delivered') {
    throw new AppError('Delivered orders cannot be cancelled.', 400);
  }

  if (order.deliveryStatus === 'Cancelled') {
    throw new AppError('Order has already been cancelled.', 400);
  }

  if (order.cancellationStatus !== 'Pending Farmer Verification') {
    throw new AppError('No pending buyer cancellation request found for this order.', 400);
  }

  const { decision, note } = req.body;

  if (decision === 'approve') {
    const lockedOrder = await Order.findOneAndUpdate(
      { _id: order._id, stockRestored: false },
      {
        $set: {
          deliveryStatus: 'Cancelled',
          cancellationStatus: 'Approved',
          cancellationVerifiedAt: new Date(),
          ...(order.paymentStatus === 'pending' ? { paymentStatus: 'failed' } : {}),
          stockRestored: true,
        },
        $push: {
          trackingHistory: {
            stage: 'Cancelled',
            note:
              note ||
              'Farmer verified cancellation; ordered product quantity restored to inventory.',
          },
        },
      },
      { new: true }
    );

    if (lockedOrder) {
      await restoreOrderStock(lockedOrder.items);
      return res.json({ ok: true, order: lockedOrder });
    }

    const existing = await Order.findById(order._id);
    return res.json({ ok: true, order: existing });
  }

  order.cancellationStatus = 'Rejected';
  order.cancellationVerifiedAt = new Date();
  order.trackingHistory.push({
    stage: order.deliveryStatus,
    note: note || 'Farmer declined cancellation request; order continues.',
  });

  await order.save();
  res.json({ ok: true, order });
});

module.exports = {
  createOrder,
  simulateOrderPayment,
  listOrders,
  getOrderById,
  updateOrderStatus,
  requestOrderCancellation,
  verifyOrderCancellation,
};
