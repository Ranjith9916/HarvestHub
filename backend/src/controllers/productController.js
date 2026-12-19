const { Product } = require('../../../database/models/Product');
const Review = require('../../../database/models/Review');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

function ensureProductAccess(product, user) {
  const isOwner = product.farmerId.toString() === user._id.toString();
  if (!isOwner && user.role !== 'Admin') {
    throw new AppError('You do not have permission to modify this product.', 403);
  }
}

const listProducts = asyncHandler(async (req, res) => {
  const {
    category,
    location,
    grade,
    isOrganic,
    minPrice,
    maxPrice,
    search,
    sort = 'newest',
    includeInactive,
  } = req.query;

  const filter = {};
  if (includeInactive !== 'true') {
    filter.status = 'active';
    filter.moderationStatus = { $ne: 'Flagged' };
  }
  if (category && category !== 'All') filter.category = category;
  if (location && location !== 'All') {
    filter.location = { $regex: location, $options: 'i' };
  }
  if (grade && grade !== 'All') filter.qualityGrade = grade;
  if (isOrganic === 'true') filter.isOrganic = true;

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined && !Number.isNaN(Number(minPrice))) {
      filter.price.$gte = Number(minPrice);
    }
    if (maxPrice !== undefined && !Number.isNaN(Number(maxPrice))) {
      filter.price.$lte = Number(maxPrice);
    }
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), 'i');
    filter.$or = [{ name: regex }, { farmerName: regex }, { location: regex }, { category: regex }];
  }

  const sortMap = {
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    popularity: { cartAdds: -1, createdAt: -1 },
    newest: { createdAt: -1 },
  };

  const products = await Product.find(filter).sort(sortMap[sort] || sortMap.newest);
  res.json({ ok: true, count: products.length, products });
});

const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const reviews = await Review.find({ targetType: 'product', productId: product._id }).sort({
    createdAt: -1,
  });

  res.json({ ok: true, product, reviews });
});

function computeDefaultWholesaleRate(retailPrice) {
  const p = Number(retailPrice || 0);
  if (!Number.isFinite(p) || p <= 0) return 0;
  return Math.max(1, Math.round(p * 0.85 * 100) / 100);
}

function computeDefaultMinBulkQty(minOrderQty) {
  const retailMin = Math.max(1, Number(minOrderQty || 1));
  return Math.max(10, retailMin * 5);
}

const createProduct = asyncHandler(async (req, res) => {
  const body = req.body;
  const gallery =
    Array.isArray(body.images) && body.images.length > 0
      ? Array.from(new Set(body.image ? [body.image, ...body.images] : body.images))
      : [body.image || '/images/prod-tomatoes.jpg'];

  const resolvedWholesaleRate =
    body.wholesaleRate !== null &&
    body.wholesaleRate !== undefined &&
    Number(body.wholesaleRate) > 0
      ? Number(body.wholesaleRate)
      : computeDefaultWholesaleRate(body.price);

  const resolvedMinBulkQty =
    body.minBulkQty !== null &&
    body.minBulkQty !== undefined &&
    Number(body.minBulkQty) > 0
      ? Number(body.minBulkQty)
      : computeDefaultMinBulkQty(body.minOrderQty);

  const product = await Product.create({
    ...body,
    wholesaleRate: resolvedWholesaleRate,
    minBulkQty: resolvedMinBulkQty,
    image: gallery[0],
    images: gallery,
    isOrganic: Boolean(body.isOrganic || body.category === 'Organic Produce'),
    farmerId: req.user._id,
    farmerName: body.farmerName || req.user.name,
    farmerVerification: req.user.farmerVerificationStatus || 'Pending Verification',
    status: 'active',
    moderationStatus: 'Approved',
  });

  res.status(201).json({ ok: true, product });
});

const updateProduct = asyncHandler(async (req, res) => {
  const existing = await Product.findById(req.params.id);
  if (!existing) {
    throw new AppError('Product not found.', 404);
  }

  ensureProductAccess(existing, req.user);

  const updates = { ...req.body };
  delete updates.farmerId;
  delete updates.moderationStatus;

  const addQty = Number(updates.addQty || 0);
  delete updates.addQty;

  if (Array.isArray(updates.images) && updates.images.length > 0) {
    updates.image = updates.images[0];
  }

  if (updates.category === 'Organic Produce' && updates.isOrganic === undefined) {
    updates.isOrganic = true;
  }

  if (
    updates.price !== undefined &&
    updates.wholesaleRate === undefined &&
    (!existing.wholesaleRate || Number(existing.wholesaleRate) >= Number(existing.price))
  ) {
    updates.wholesaleRate = computeDefaultWholesaleRate(updates.price);
  }

  const updateOps = {};
  if (updates.availableQty !== undefined && addQty > 0) {
    updates.availableQty = Number(updates.availableQty) + addQty;
  } else if (addQty > 0) {
    updateOps.$inc = { availableQty: addQty };
  }

  if (Object.keys(updates).length > 0) {
    updateOps.$set = updates;
  }

  const product =
    Object.keys(updateOps).length > 0
      ? await Product.findOneAndUpdate({ _id: existing._id }, updateOps, {
          new: true,
          runValidators: true,
        })
      : existing;

  res.json({ ok: true, product });
});

const toggleProductStatus = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  ensureProductAccess(product, req.user);

  product.status = product.status === 'paused' ? 'active' : 'paused';
  await product.save();

  res.json({ ok: true, product });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  ensureProductAccess(product, req.user);
  await product.deleteOne();

  res.json({ ok: true, message: 'Product removed.' });
});

const addProductReview = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const review = await Review.create({
    targetType: 'product',
    productId: product._id,
    authorId: req.user._id,
    authorName: req.user.name,
    rating: req.body.rating,
    comment: req.body.comment,
  });

  res.status(201).json({ ok: true, review });
});

module.exports = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  toggleProductStatus,
  deleteProduct,
  addProductReview,
};
