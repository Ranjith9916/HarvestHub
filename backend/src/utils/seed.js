require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const { User } = require('../models/User');
const Category = require('../models/Category');
const MarketPrice = require('../models/MarketPrice');

const DEFAULT_CATEGORIES = [
  {
    slug: 'vegetables',
    name: 'Vegetables',
    description: 'Seasonal greens, roots, and vine produce.',
    image: '/images/prod-tomatoes.jpg',
    isDefault: true,
  },
  {
    slug: 'fruits',
    name: 'Fruits',
    description: 'Orchard-ripened seasonal fruits.',
    image: '/images/prod-mangoes.jpg',
    isDefault: true,
  },
  {
    slug: 'grains',
    name: 'Grains',
    description: 'Rice, wheat, millets, and cereal grains.',
    image: '/images/prod-basmati.jpg',
    isDefault: true,
  },
  {
    slug: 'pulses',
    name: 'Pulses',
    description: 'Lentils, beans, and unpolished dals.',
    image: '/images/prod-lentils.jpg',
    isDefault: true,
  },
  {
    slug: 'spices',
    name: 'Spices',
    description: 'Whole and ground culinary spices.',
    image: '/images/prod-turmeric.jpg',
    isDefault: true,
  },
  {
    slug: 'dairy',
    name: 'Dairy',
    description: 'Farm milk, butter, paneer, and ghee.',
    image: '/images/prod-milk.jpg',
    isDefault: true,
  },
  {
    slug: 'organic-produce',
    name: 'Organic Produce',
    description: 'Certified organic and residue-free crops.',
    image: '/images/prod-spinach.jpg',
    isDefault: true,
  },
];

const SAMPLE_MARKET_PRICES = [
  {
    commodity: 'Tomato (Hybrid)',
    category: 'Vegetables',
    location: 'Nashik, Maharashtra',
    market: 'Lasalgaon APMC Yard',
    farmPrice: 2400,
    mandiAvg: 2650,
    unit: 'quintal',
    dataSource: 'HarvestHub Sample Reference Benchmark (Illustrative)',
    dataType: 'Sample / Illustrative Data',
    lastUpdated: '2026-12-15',
  },
  {
    commodity: 'Basmati Rice (1121)',
    category: 'Grains',
    location: 'Karnal, Haryana',
    market: 'Karnal Grain Mandi',
    farmPrice: 8200,
    mandiAvg: 8650,
    unit: 'quintal',
    dataSource: 'HarvestHub Sample Reference Benchmark (Illustrative)',
    dataType: 'Sample / Illustrative Data',
    lastUpdated: '2026-12-15',
  },
  {
    commodity: 'Turmeric Finger',
    category: 'Spices',
    location: 'Erode, Tamil Nadu',
    market: 'Erode Turmeric Market',
    farmPrice: 13800,
    mandiAvg: 14500,
    unit: 'quintal',
    dataSource: 'HarvestHub Sample Reference Benchmark (Illustrative)',
    dataType: 'Sample / Illustrative Data',
    lastUpdated: '2026-12-15',
  },
  {
    commodity: 'Toor Dal (Unpolished)',
    category: 'Pulses',
    location: 'Kalaburagi, Karnataka',
    market: 'Kalaburagi Pulse Yard',
    farmPrice: 10900,
    mandiAvg: 11400,
    unit: 'quintal',
    dataSource: 'HarvestHub Sample Reference Benchmark (Illustrative)',
    dataType: 'Sample / Illustrative Data',
    lastUpdated: '2026-12-15',
  },
];

async function runSeed() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@harvesthub.local').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMeAdmin123!';
  const adminName = process.env.ADMIN_NAME || 'HarvestHub Admin';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: adminName,
      email: adminEmail,
      mobile: '9999999999',
      location: 'Bengaluru, Karnataka',
      password: adminPassword,
      role: 'Admin',
      accountStatus: 'Active',
    });
  }

  for (const cat of DEFAULT_CATEGORIES) {
    await Category.updateOne(
      { slug: cat.slug },
      { $setOnInsert: { ...cat, createdBy: admin._id } },
      { upsert: true }
    );
  }

  const existingPrices = await MarketPrice.countDocuments();
  if (existingPrices === 0) {
    await MarketPrice.insertMany(
      SAMPLE_MARKET_PRICES.map((entry) => ({ ...entry, createdBy: admin._id }))
    );
  }

  return {
    adminEmail: admin.email,
    categoriesCount: await Category.countDocuments(),
    marketPricesCount: await MarketPrice.countDocuments(),
  };
}

if (require.main === module) {
  connectDB()
    .then(() => runSeed())
    .then((summary) => {
      console.log('HarvestHub seed complete:', summary);
      return disconnectDB();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { runSeed, DEFAULT_CATEGORIES, SAMPLE_MARKET_PRICES };
