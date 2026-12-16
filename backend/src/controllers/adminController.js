const { User } = require('../../../database/models/User');
const { Product } = require('../../../database/models/Product');
const { Order } = require('../../../database/models/Order');
const { Service } = require('../../../database/models/Service');
const { ServiceBooking } = require('../../../database/models/ServiceBooking');
const GroupPurchase = require('../../../database/models/GroupPurchase');
const WholesaleRequest = require('../../../database/models/WholesaleRequest');
const Review = require('../../../database/models/Review');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const getAdminOverview = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    totalFarmers,
    totalBuyers,
    totalWholesalers,
    totalProviders,
    pendingFarmerVerifications,
    pendingProviderVerifications,
    totalProducts,
    totalOrders,
    totalGroupPurchases,
    totalWholesaleRequests,
    totalServiceBookings,
    revenueAgg,
    categoryBreakdown,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'Farmer' }),
    User.countDocuments({ role: 'Consumer/Buyer' }),
    User.countDocuments({ role: 'Retailer/Wholesaler' }),
    User.countDocuments({ role: 'Agricultural Service Provider' }),
    User.countDocuments({ role: 'Farmer', farmerVerificationStatus: 'Pending Verification' }),
    User.countDocuments({
      role: 'Agricultural Service Provider',
      providerVerificationStatus: 'Pending Verification',
    }),
    Product.countDocuments(),
    Order.countDocuments(),
    GroupPurchase.countDocuments(),
    WholesaleRequest.countDocuments(),
    ServiceBooking.countDocuments(),
    Order.aggregate([
      { $match: { paymentStatus: { $ne: 'failed' } } },
      { $group: { _id: null, totalVolume: { $sum: '$totalAmount' } } },
    ]),
    Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);

  res.json({
    ok: true,
    overview: {
      totalUsers,
      totalFarmers,
      totalBuyers: totalBuyers + totalWholesalers,
      totalProviders,
      pendingVerifications: pendingFarmerVerifications + pendingProviderVerifications,
      totalProducts,
      totalOrders,
      totalGroupPurchases,
      totalWholesaleRequests,
      totalServiceBookings,
      platformTransactionVolume: revenueAgg[0]?.totalVolume || 0,
      categoryBreakdown,
    },
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const { role, search } = req.query;
  const filter = {};
  if (role && role !== 'All') filter.role = role;
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { location: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  res.json({ ok: true, count: users.length, users: users.map((u) => u.toSafeJSON()) });
});

const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  if (user._id.toString() === req.user._id.toString()) {
    throw new AppError('Admins cannot deactivate their own active account.', 400);
  }

  user.accountStatus = user.accountStatus === 'Deactivated' ? 'Active' : 'Deactivated';
  await user.save();

  res.json({ ok: true, user: user.toSafeJSON() });
});

const verifyFarmer = asyncHandler(async (req, res) => {
  const farmer = await User.findOne({ _id: req.params.id, role: 'Farmer' });
  if (!farmer) {
    throw new AppError('Farmer account not found.', 404);
  }

  farmer.farmerVerificationStatus = req.body.verificationStatus;
  await farmer.save();

  await Product.updateMany(
    { farmerId: farmer._id },
    { farmerVerification: req.body.verificationStatus }
  );

  res.json({ ok: true, farmer: farmer.toSafeJSON() });
});

const verifyProvider = asyncHandler(async (req, res) => {
  const provider = await User.findOne({
    _id: req.params.id,
    role: 'Agricultural Service Provider',
  });
  if (!provider) {
    throw new AppError('Agricultural Service Provider account not found.', 404);
  }

  provider.providerVerificationStatus = req.body.verificationStatus;
  await provider.save();

  await Service.updateMany(
    { providerId: provider._id },
    { verificationStatus: req.body.verificationStatus }
  );

  res.json({ ok: true, provider: provider.toSafeJSON() });
});

const moderateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  product.moderationStatus = req.body.moderationStatus;
  await product.save();
  res.json({ ok: true, product });
});

const listReviews = asyncHandler(async (_req, res) => {
  const reviews = await Review.find().sort({ createdAt: -1 });
  res.json({ ok: true, count: reviews.length, reviews });
});

const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new AppError('Review not found.', 404);
  }

  await review.deleteOne();
  res.json({ ok: true, message: 'Review removed.' });
});

module.exports = {
  getAdminOverview,
  listUsers,
  toggleUserStatus,
  verifyFarmer,
  verifyProvider,
  moderateProduct,
  listReviews,
  deleteReview,
};
