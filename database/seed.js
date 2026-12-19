const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

const backendEnvPath = path.resolve(__dirname, '../backend/.env');
if (!process.env.MONGODB_URI && fs.existsSync(backendEnvPath)) {
  dotenv.config({ path: backendEnvPath });
} else {
  dotenv.config();
}

const { connectDB, disconnectDB } = require('./config/db');
const { User } = require('./models/User');
const Category = require('./models/Category');
const MarketPrice = require('./models/MarketPrice');
const { Product } = require('./models/Product');
const GroupPurchase = require('./models/GroupPurchase');
const Harvest = require('./models/Harvest');
const { Service } = require('./models/Service');
const Review = require('./models/Review');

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
    state: 'Maharashtra',
    district: 'Nashik',
    market: 'Lasalgaon APMC Yard',
    farmPrice: 2400,
    mandiAvg: 2650,
    minPrice: 2300,
    maxPrice: 2950,
    modalPrice: 2650,
    unit: 'quintal',
    dataSource: 'HarvestHub Sample Reference Benchmark (Illustrative)',
    dataType: 'Sample / Illustrative Data',
    lastUpdated: '2026-12-15',
    priceHistory: [
      { date: '2026-12-08', mandiAvg: 2520, farmPrice: 2290 },
      { date: '2026-12-10', mandiAvg: 2580, farmPrice: 2340 },
      { date: '2026-12-12', mandiAvg: 2610, farmPrice: 2360 },
      { date: '2026-12-15', mandiAvg: 2650, farmPrice: 2400 },
    ],
  },
  {
    commodity: 'Basmati Rice (1121)',
    category: 'Grains',
    location: 'Karnal, Haryana',
    state: 'Haryana',
    district: 'Karnal',
    market: 'Karnal Grain Mandi',
    farmPrice: 8200,
    mandiAvg: 8650,
    minPrice: 8100,
    maxPrice: 9100,
    modalPrice: 8650,
    unit: 'quintal',
    dataSource: 'HarvestHub Sample Reference Benchmark (Illustrative)',
    dataType: 'Sample / Illustrative Data',
    lastUpdated: '2026-12-15',
    priceHistory: [
      { date: '2026-12-08', mandiAvg: 8450, farmPrice: 8020 },
      { date: '2026-12-10', mandiAvg: 8510, farmPrice: 8080 },
      { date: '2026-12-12', mandiAvg: 8590, farmPrice: 8140 },
      { date: '2026-12-15', mandiAvg: 8650, farmPrice: 8200 },
    ],
  },
  {
    commodity: 'Turmeric Finger',
    category: 'Spices',
    location: 'Erode, Tamil Nadu',
    state: 'Tamil Nadu',
    district: 'Erode',
    market: 'Erode Turmeric Market',
    farmPrice: 13800,
    mandiAvg: 14500,
    minPrice: 13500,
    maxPrice: 15200,
    modalPrice: 14500,
    unit: 'quintal',
    dataSource: 'HarvestHub Sample Reference Benchmark (Illustrative)',
    dataType: 'Sample / Illustrative Data',
    lastUpdated: '2026-12-15',
    priceHistory: [
      { date: '2026-12-08', mandiAvg: 14100, farmPrice: 13450 },
      { date: '2026-12-10', mandiAvg: 14250, farmPrice: 13580 },
      { date: '2026-12-12', mandiAvg: 14380, farmPrice: 13700 },
      { date: '2026-12-15', mandiAvg: 14500, farmPrice: 13800 },
    ],
  },
  {
    commodity: 'Toor Dal (Unpolished)',
    category: 'Pulses',
    location: 'Kalaburagi, Karnataka',
    state: 'Karnataka',
    district: 'Kalaburagi',
    market: 'Kalaburagi Pulse Yard',
    farmPrice: 10900,
    mandiAvg: 11400,
    minPrice: 10600,
    maxPrice: 11900,
    modalPrice: 11400,
    unit: 'quintal',
    dataSource: 'HarvestHub Sample Reference Benchmark (Illustrative)',
    dataType: 'Sample / Illustrative Data',
    lastUpdated: '2026-12-15',
    priceHistory: [
      { date: '2026-12-08', mandiAvg: 11180, farmPrice: 10680 },
      { date: '2026-12-10', mandiAvg: 11260, farmPrice: 10740 },
      { date: '2026-12-12', mandiAvg: 11340, farmPrice: 10820 },
      { date: '2026-12-15', mandiAvg: 11400, farmPrice: 10900 },
    ],
  },
];

const SEED_FARMERS = [
  {
    name: 'Anita Deshmukh',
    email: 'anita.deshmukh@harvesthub.local',
    mobile: '9822011401',
    location: 'Nashik, Maharashtra',
    role: 'Farmer',
    accountStatus: 'Active',
    farmName: 'Sahyadri Organic Valley',
    farmLocation: 'Nashik, Maharashtra',
    mainCrops: ['Heirloom Tomatoes', 'Baby Spinach', 'Gir Cow Milk'],
    farmSize: '18 Acres',
    submittedDocument: 'sahyadri-fpo-verification.pdf',
    farmerVerificationStatus: 'Verified',
    image: '/images/farmer-1.jpg',
    bio: 'Second-generation drip-irrigated vegetable and organic dairy collective in Nashik.',
  },
  {
    name: 'Lakshmi Narayanan',
    email: 'lakshmi.narayanan@harvesthub.local',
    mobile: '9443011402',
    location: 'Erode, Tamil Nadu',
    role: 'Farmer',
    accountStatus: 'Active',
    farmName: 'Kaveri Spice & Orchard Estate',
    farmLocation: 'Erode, Tamil Nadu',
    mainCrops: ['Erode Turmeric', 'Alphonso Mangoes', 'Malabar Black Pepper'],
    farmSize: '24 Acres',
    submittedDocument: 'erode-spice-board-cert.pdf',
    farmerVerificationStatus: 'Verified',
    image: '/images/farmer-2.jpg',
    bio: 'Traceable spice grower and seasonal orchard cooperative supplying direct wholesale lots.',
  },
  {
    name: 'Harpreet Singh Gill',
    email: 'harpreet.gill@harvesthub.local',
    mobile: '9814011403',
    location: 'Karnal, Haryana',
    role: 'Farmer',
    accountStatus: 'Active',
    farmName: 'Gill Golden Grain Farms',
    farmLocation: 'Karnal, Haryana',
    mainCrops: ['Aged Basmati 1121', 'Unpolished Toor Dal'],
    farmSize: '42 Acres',
    submittedDocument: 'haryana-mandi-license.pdf',
    farmerVerificationStatus: 'Verified',
    image: '/images/farmer-3.jpg',
    bio: 'Laser-leveled basmati paddy and pulse producer offering bulk lot moisture grading.',
  },
];

const SEED_PROVIDER = {
  name: 'Kaveri AgriTech Services',
  email: 'kaveri.agritech@harvesthub.local',
  mobile: '9741011404',
  location: 'Mandya, Karnataka',
  role: 'Agricultural Service Provider',
  accountStatus: 'Active',
  businessName: 'Kaveri AgriTech & Mechanization',
  serviceCategories: ['Tractor Rental', 'Soil Testing', 'Crop Spraying'],
  serviceLocation: 'Mandya, Karnataka',
  serviceDescription:
    'On-demand 55HP tractor plowing, NPK soil lab diagnostics, and precision crop spraying.',
  equipmentOffered: 'Mahindra 575 DI Tractor, NPK Soil Analyzer, 16L Precision Agri Drone',
  providerVerificationStatus: 'Verified',
};

async function ensureUser(profile, defaultPassword) {
  let user = await User.findOne({ email: profile.email });
  if (!user) {
    user = await User.create({
      ...profile,
      password: defaultPassword,
    });
  }
  return user;
}

async function runSeed() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@harvesthub.local').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMeAdmin123!';
  const adminName = process.env.ADMIN_NAME || 'HarvestHub Admin';
  const seedMemberPassword = process.env.SEED_USER_PASSWORD || 'HarvestHub123!';

  const admin = await ensureUser(
    {
      name: adminName,
      email: adminEmail,
      mobile: '9999999999',
      location: 'Bengaluru, Karnataka',
      role: 'Admin',
      accountStatus: 'Active',
    },
    adminPassword
  );

  for (const cat of DEFAULT_CATEGORIES) {
    await Category.updateOne(
      { slug: cat.slug },
      { $setOnInsert: { ...cat, createdBy: admin._id } },
      { upsert: true }
    );
  }

  if ((await MarketPrice.countDocuments()) === 0) {
    await MarketPrice.insertMany(
      SAMPLE_MARKET_PRICES.map((entry) => ({ ...entry, createdBy: admin._id }))
    );
  }

  const farmers = [];
  for (const farmerProfile of SEED_FARMERS) {
    farmers.push(await ensureUser(farmerProfile, seedMemberPassword));
  }
  const providerUser = await ensureUser(SEED_PROVIDER, seedMemberPassword);

  const [anita, lakshmi, harpreet] = farmers;

  let seededProducts = await Product.find().sort({ createdAt: 1 });
  if (seededProducts.length === 0) {
    seededProducts = await Product.insertMany([
      {
        name: 'Heirloom Vine Tomatoes',
        category: 'Vegetables',
        description:
          'Hand-picked firm red vine tomatoes harvested at peak ripeness using drip irrigation.',
        price: 42,
        wholesaleRate: 34,
        unit: 'kg',
        availableQty: 420,
        minOrderQty: 5,
        qualityGrade: 'A',
        harvestDate: '2026-12-14',
        location: 'Nashik, Maharashtra',
        image: '/images/prod-tomatoes.jpg',
        images: ['/images/prod-tomatoes.jpg', '/images/hero-farm.jpg'],
        isOrganic: false,
        qualityInfo: 'Brix 5.4°, zero bruising, sorted in ventilated 20kg crates.',
        farmerId: anita._id,
        farmerName: anita.name,
        farmerVerification: anita.farmerVerificationStatus,
        status: 'active',
        moderationStatus: 'Approved',
      },
      {
        name: 'Ratnagiri Alphonso Mangoes',
        category: 'Fruits',
        description:
          'GI-zone naturally hay-ripened Alphonso mangoes with rich saffron pulp and aroma.',
        price: 480,
        wholesaleRate: 410,
        unit: 'kg',
        availableQty: 260,
        minOrderQty: 3,
        qualityGrade: 'A',
        harvestDate: '2026-12-12',
        location: 'Ratnagiri, Maharashtra',
        image: '/images/prod-mangoes.jpg',
        images: ['/images/prod-mangoes.jpg'],
        isOrganic: false,
        qualityInfo: '220–260g uniform fruit caliber, carbide-free natural ripening.',
        farmerId: lakshmi._id,
        farmerName: lakshmi.name,
        farmerVerification: lakshmi.farmerVerificationStatus,
        status: 'active',
        moderationStatus: 'Approved',
      },
      {
        name: 'Aged Basmati Rice 1121',
        category: 'Grains',
        description:
          '18-month aged extra-long-grain 1121 steam basmati rice with clean non-sticky elongation.',
        price: 94,
        wholesaleRate: 82,
        unit: 'kg',
        availableQty: 1500,
        minOrderQty: 10,
        qualityGrade: 'A',
        harvestDate: '2026-11-28',
        location: 'Karnal, Haryana',
        image: '/images/prod-basmati.jpg',
        images: ['/images/prod-basmati.jpg'],
        isOrganic: false,
        qualityInfo: '8.3mm average grain length, 11.8% moisture, double sortex cleaned.',
        farmerId: harpreet._id,
        farmerName: harpreet.name,
        farmerVerification: harpreet.farmerVerificationStatus,
        status: 'active',
        moderationStatus: 'Approved',
      },
      {
        name: 'Unpolished Toor Dal',
        category: 'Pulses',
        description:
          'Stone-milled unpolished pigeon pea lentils rich in natural husk aroma and protein.',
        price: 138,
        wholesaleRate: 122,
        unit: 'kg',
        availableQty: 680,
        minOrderQty: 5,
        qualityGrade: 'A',
        harvestDate: '2026-12-02',
        location: 'Kalaburagi, Karnataka',
        image: '/images/prod-lentils.jpg',
        images: ['/images/prod-lentils.jpg'],
        isOrganic: false,
        qualityInfo: 'Zero oil/water polish, 99.5% purity grade, 10.5% moisture.',
        farmerId: harpreet._id,
        farmerName: harpreet.name,
        farmerVerification: harpreet.farmerVerificationStatus,
        status: 'active',
        moderationStatus: 'Approved',
      },
      {
        name: 'Erode Salem Turmeric Fingers',
        category: 'Spices',
        description:
          'Sun-cured whole Erode turmeric fingers tested for high natural curcumin concentration.',
        price: 215,
        wholesaleRate: 185,
        unit: 'kg',
        availableQty: 540,
        minOrderQty: 5,
        qualityGrade: 'A',
        harvestDate: '2026-12-05',
        location: 'Erode, Tamil Nadu',
        image: '/images/prod-turmeric.jpg',
        images: ['/images/prod-turmeric.jpg', '/images/prod-spices.jpg'],
        isOrganic: false,
        qualityInfo: 'Curcumin 4.8% lab-verified, sun-dried to 9.2% moisture.',
        farmerId: lakshmi._id,
        farmerName: lakshmi.name,
        farmerVerification: lakshmi.farmerVerificationStatus,
        status: 'active',
        moderationStatus: 'Approved',
      },
      {
        name: 'Malabar Whole Spice Blend',
        category: 'Spices',
        description:
          'Single-estate shade-dried black pepper, cloves, and green cardamom whole spice harvest.',
        price: 560,
        wholesaleRate: 495,
        unit: 'kg',
        availableQty: 190,
        minOrderQty: 2,
        qualityGrade: 'B',
        harvestDate: '2026-12-08',
        location: 'Idukki, Kerala',
        image: '/images/prod-spices.jpg',
        images: ['/images/prod-spices.jpg'],
        isOrganic: false,
        qualityInfo: '570 GL density black pepper grades packed in moisture-barrier bags.',
        farmerId: lakshmi._id,
        farmerName: lakshmi.name,
        farmerVerification: lakshmi.farmerVerificationStatus,
        status: 'active',
        moderationStatus: 'Approved',
      },
      {
        name: 'A2 Fresh Gir Cow Milk',
        category: 'Dairy',
        description:
          'Morning-milked A2 beta-casein raw chilled farm milk from free-grazing Gir cows.',
        price: 78,
        wholesaleRate: 68,
        unit: 'litre',
        availableQty: 320,
        minOrderQty: 2,
        qualityGrade: 'A',
        harvestDate: '2026-12-16',
        location: 'Nashik, Maharashtra',
        image: '/images/prod-milk.jpg',
        images: ['/images/prod-milk.jpg'],
        isOrganic: false,
        qualityInfo: '4.6% natural milk fat, chilled at 4°C within 45 minutes of milking.',
        farmerId: anita._id,
        farmerName: anita.name,
        farmerVerification: anita.farmerVerificationStatus,
        status: 'active',
        moderationStatus: 'Approved',
      },
      {
        name: 'Certified Organic Baby Spinach',
        category: 'Organic Produce',
        description:
          'Tender hydroponic-free soil-grown organic spinach leaves washed in ozonated spring water.',
        price: 58,
        wholesaleRate: 46,
        unit: 'kg',
        availableQty: 210,
        minOrderQty: 2,
        qualityGrade: 'A',
        harvestDate: '2026-12-16',
        location: 'Nashik, Maharashtra',
        image: '/images/prod-spinach.jpg',
        images: ['/images/prod-spinach.jpg'],
        isOrganic: true,
        qualityInfo: 'NPOP residue-free verified batch, crisp 6–8cm leaf harvest.',
        farmerId: anita._id,
        farmerName: anita.name,
        farmerVerification: anita.farmerVerificationStatus,
        status: 'active',
        moderationStatus: 'Approved',
      },
    ]);
  }

  if ((await GroupPurchase.countDocuments()) === 0) {
    const basmatiProduct = seededProducts.find((p) => p.category === 'Grains') || seededProducts[0];
    const turmericProduct = seededProducts.find((p) => p.category === 'Spices') || seededProducts[0];

    await GroupPurchase.insertMany([
      {
        title: 'Karnal Aged Basmati 1121 Bulk Pool',
        category: 'Grains',
        productId: basmatiProduct?._id || null,
        createdBy: harpreet._id,
        farmerName: harpreet.name,
        location: 'Karnal, Haryana',
        requiredQty: 500,
        joinedQty: 220,
        unit: 'kg',
        groupPrice: 79,
        closingDate: '2027-01-15',
        image: '/images/prod-basmati.jpg',
        membersJoined: 2,
        status: 'Open',
        participants: [
          {
            buyerId: admin._id,
            buyerName: 'GreenBasket Retailers',
            contact: '9880112201',
            quantity: 120,
            location: 'Bengaluru, Karnataka',
            joinedAt: '2026-12-14',
          },
          {
            buyerId: anita._id,
            buyerName: 'Sahyadri Co-op Kitchen',
            contact: '9822011401',
            quantity: 100,
            location: 'Nashik, Maharashtra',
            joinedAt: '2026-12-15',
          },
        ],
      },
      {
        title: 'Erode Salem Turmeric Collective Pool',
        category: 'Spices',
        productId: turmericProduct?._id || null,
        createdBy: lakshmi._id,
        farmerName: lakshmi.name,
        location: 'Erode, Tamil Nadu',
        requiredQty: 300,
        joinedQty: 0,
        unit: 'kg',
        groupPrice: 175,
        closingDate: '2027-01-25',
        image: '/images/prod-turmeric.jpg',
        membersJoined: 0,
        status: 'Open',
        participants: [],
      },
    ]);
  }

  if ((await Harvest.countDocuments()) === 0) {
    await Harvest.insertMany([
      {
        crop: 'Ratnagiri Alphonso Early Orchard Lot',
        farmerId: lakshmi._id,
        farmerName: lakshmi.name,
        location: 'Ratnagiri, Maharashtra',
        expectedDate: '2027-03-15',
        expectedQty: 800,
        availableQty: 800,
        unit: 'kg',
        preBookPrice: 390,
        availability: 'Open',
        image: '/images/prod-mangoes.jpg',
        reservations: [],
      },
      {
        crop: 'Sahyadri Summer Heirloom Tomatoes',
        farmerId: anita._id,
        farmerName: anita.name,
        location: 'Nashik, Maharashtra',
        expectedDate: '2027-02-10',
        expectedQty: 600,
        availableQty: 600,
        unit: 'kg',
        preBookPrice: 32,
        availability: 'Open',
        image: '/images/prod-tomatoes.jpg',
        reservations: [],
      },
    ]);
  }

  if ((await Service.countDocuments()) === 0) {
    await Service.insertMany([
      {
        providerId: providerUser._id,
        serviceCategory: 'Tractor Rental',
        serviceName: '55HP Rotavator & Plowing Tractor Rental',
        providerName: providerUser.businessName,
        rate: '₹950 / hour',
        priceValue: 950,
        location: 'Mandya, Karnataka',
        equipment: 'Mahindra 575 DI Tractor + 6ft Rotavator',
        description: 'Trained operator included for primary tillage, bund making, and haulage.',
        image: '/images/srv-tractor.jpg',
        verificationStatus: 'Verified',
        availability: 'Available',
      },
      {
        providerId: providerUser._id,
        serviceCategory: 'Soil Testing',
        serviceName: 'Complete NPK, pH & Organic Carbon Soil Lab',
        providerName: providerUser.businessName,
        rate: '₹650 / sample',
        priceValue: 650,
        location: 'Mandya, Karnataka',
        equipment: 'Portable Digital Soil Spectrometer + Lab Report',
        description:
          'Field sample collection with 48-hour macro/micronutrient fertilizer advisory.',
        image: '/images/hero-farm.jpg',
        verificationStatus: 'Verified',
        availability: 'Available',
      },
      {
        providerId: providerUser._id,
        serviceCategory: 'Crop Spraying',
        serviceName: 'Precision Foliar & Orchard Crop Spraying',
        providerName: providerUser.businessName,
        rate: '₹500 / acre',
        priceValue: 500,
        location: 'Mandya, Karnataka',
        equipment: '16L Agricultural Spraying Drone & Micronozzle Rig',
        description: 'Uniform low-drift foliar nutrition and pest protection across field crops.',
        image: '/images/hero-farm.jpg',
        verificationStatus: 'Verified',
        availability: 'Available',
      },
    ]);
  }

  if ((await Review.countDocuments({ targetType: 'product' })) === 0 && seededProducts.length > 0) {
    await Review.insertMany([
      {
        targetType: 'product',
        productId: seededProducts[0]._id,
        authorId: harpreet._id,
        authorName: harpreet.name,
        rating: 5,
        comment: 'Crisp vine tomatoes packed cleanly in ventilated crates with zero transit bruising.',
      },
      {
        targetType: 'product',
        productId: (seededProducts[2] || seededProducts[0])._id,
        authorId: anita._id,
        authorName: anita.name,
        rating: 5,
        comment: 'Authentic long-grain aged basmati with uniform cooking aroma and accurate weight.',
      },
      {
        targetType: 'product',
        productId: (seededProducts[4] || seededProducts[0])._id,
        authorId: admin._id,
        authorName: 'Wholesale Buyer Desk',
        rating: 4,
        comment: 'High curcumin turmeric batch delivered on schedule with verified moisture report.',
      },
    ]);
  }

  return {
    adminEmail: admin.email,
    usersCount: await User.countDocuments(),
    categoriesCount: await Category.countDocuments(),
    marketPricesCount: await MarketPrice.countDocuments(),
    productsCount: await Product.countDocuments(),
    groupPurchasesCount: await GroupPurchase.countDocuments(),
    harvestsCount: await Harvest.countDocuments(),
    servicesCount: await Service.countDocuments(),
    reviewsCount: await Review.countDocuments(),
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
