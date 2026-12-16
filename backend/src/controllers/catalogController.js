const Category = require('../../../database/models/Category');
const MarketPrice = require('../../../database/models/MarketPrice');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const listCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find().sort({ isDefault: -1, name: 1 });
  res.json({ ok: true, count: categories.length, categories });
});

const createCategory = asyncHandler(async (req, res) => {
  const name = req.body.name.trim();
  const slug = slugify(name);
  const existing = await Category.findOne({ $or: [{ slug }, { name }] });
  if (existing) {
    throw new AppError(`Category "${name}" already exists.`, 409);
  }

  const category = await Category.create({
    slug,
    name,
    description: req.body.description || '',
    image: req.body.image || '/images/prod-tomatoes.jpg',
    isDefault: false,
    createdBy: req.user._id,
  });

  res.status(201).json({ ok: true, category });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  if (category.isDefault) {
    throw new AppError('Default HarvestHub categories cannot be removed.', 400);
  }

  await category.deleteOne();
  res.json({ ok: true, message: 'Category removed.' });
});

const listMarketPrices = asyncHandler(async (req, res) => {
  const { category, location, commodity, market } = req.query;
  const filter = {};
  if (category && category !== 'All') filter.category = category;
  if (location && location !== 'All') {
    filter.location = { $regex: location, $options: 'i' };
  }
  if (market && market !== 'All') {
    filter.market = { $regex: market, $options: 'i' };
  }
  if (commodity && String(commodity).trim()) {
    filter.commodity = { $regex: String(commodity).trim(), $options: 'i' };
  }

  const marketPrices = await MarketPrice.find(filter).sort({ lastUpdated: -1, createdAt: -1 });
  res.json({ ok: true, count: marketPrices.length, marketPrices });
});

const createMarketPrice = asyncHandler(async (req, res) => {
  const entry = await MarketPrice.create({
    ...req.body,
    createdBy: req.user._id,
  });

  res.status(201).json({ ok: true, marketPrice: entry });
});

module.exports = {
  listCategories,
  createCategory,
  deleteCategory,
  listMarketPrices,
  createMarketPrice,
};
