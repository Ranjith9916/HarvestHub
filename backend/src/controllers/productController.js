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

const createProduct = asyncHandler(async (req, res) => {
  const body = req.body;
  const gallery =
    Array.isArray(body.images) && body.images.length > 0
      ? Array.from(new Set(body.image ? [body.image, ...body.images] : body.images))
      : [body.image || '/images/prod-tomatoes.jpg'];

  const product = await Product.create({
    ...body,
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
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  ensureProductAccess(product, req.user);

  const updates = { ...req.body };
  delete updates.farmerId;
  delete updates.moderationStatus;

  if (Array.isArray(updates.images) && updates.images.length > 0) {
    updates.image = updates.images[0];
  }

  Object.assign(product, updates);
  await product.save();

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
