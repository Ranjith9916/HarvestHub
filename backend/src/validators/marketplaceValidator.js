const { z } = require('zod');
const { PRODUCT_UNITS } = require('../../../database/models/Product');
const { SERVICE_CATEGORIES } = require('../../../database/models/Service');
const { BOOKING_STATUSES } = require('../../../database/models/ServiceBooking');

const createGroupSchema = z.object({
  title: z.string().trim().min(2, 'Group title is required').max(160),
  category: z.string().trim().optional().default('Grains'),
  productId: z.string().trim().nullable().optional().default(null),
  farmerName: z.string().trim().optional(),
  location: z.string().trim().min(2, 'Location is required'),
  requiredQty: z.coerce.number().int().min(1, 'Required quantity must be at least 1'),
  unit: z.enum(PRODUCT_UNITS).default('kg'),
  groupPrice: z.coerce.number().min(0, 'Group price must be non-negative'),
  closingDate: z.string().trim().optional().default(''),
  image: z.string().trim().optional().default('/images/prod-basmati.jpg'),
});

const joinGroupSchema = z.object({
  buyerName: z.string().trim().min(2).optional(),
  contact: z.string().trim().min(5, 'Contact is required'),
  quantity: z.coerce.number().int().min(1, 'Join quantity must be at least 1'),
  location: z.string().trim().min(2, 'Location is required'),
});

const createHarvestSchema = z.object({
  crop: z.string().trim().min(2, 'Crop name is required').max(120),
  farmerName: z.string().trim().optional(),
  location: z.string().trim().min(2, 'Location is required'),
  expectedDate: z.string().trim().min(4, 'Expected harvest date is required'),
  expectedQty: z.coerce.number().int().min(1, 'Expected quantity must be at least 1'),
  availableQty: z.coerce.number().int().min(0).optional(),
  unit: z.enum(PRODUCT_UNITS).default('kg'),
  preBookPrice: z.coerce.number().min(0, 'Pre-book price must be non-negative'),
  availability: z.enum(['Open', 'Closed']).default('Open'),
  image: z.string().trim().optional().default('/images/hero-farm.jpg'),
});

const reserveHarvestSchema = z.object({
  buyerName: z.string().trim().min(2).optional(),
  contact: z.string().trim().min(5, 'Contact is required'),
  quantity: z.coerce.number().int().min(1, 'Reservation quantity must be at least 1'),
  location: z.string().trim().min(2, 'Location is required'),
});

const updateReservationStatusSchema = z.object({
  status: z.enum(['Pending', 'Confirmed', 'Cancelled', 'Fulfilled']),
});

const createWholesaleSchema = z.object({
  mode: z.enum(['rfq', 'negotiate']).default('rfq'),
  buyerName: z.string().trim().optional(),
  contact: z.string().trim().min(5, 'Contact is required'),
  productId: z.string().trim().nullable().optional().default(null),
  productName: z.string().trim().min(2, 'Product name is required'),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  unit: z.string().trim().default('kg'),
  targetPrice: z.coerce.number().min(0).nullable().optional().default(null),
  deliveryLocation: z.string().trim().optional().default(''),
  requiredDeliveryDate: z.string().trim().optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
});

const negotiateWholesaleSchema = z.object({
  action: z.enum(['accept', 'reject', 'counteroffer', 'quote']),
  buyerOffer: z.coerce.number().min(0).optional(),
  farmerQuotation: z.coerce.number().min(0).optional(),
  quantity: z.coerce.number().int().min(1).optional(),
  note: z.string().trim().max(500).optional().default(''),
});

const bulkStatusSchema = z.object({
  status: z.enum(['Processing', 'Dispatched', 'Delivered', 'Cancelled']),
});

const createServiceSchema = z.object({
  serviceCategory: z.enum(SERVICE_CATEGORIES),
  serviceName: z.string().trim().min(2, 'Service name is required'),
  providerName: z.string().trim().optional(),
  rate: z.string().trim().min(1, 'Rate description is required'),
  priceValue: z.coerce.number().min(0).optional().default(0),
  location: z.string().trim().min(2, 'Location is required'),
  equipment: z.string().trim().optional().default(''),
  description: z.string().trim().optional().default(''),
  image: z.string().trim().optional().default('/images/srv-tractor.jpg'),
});

const createBookingSchema = z.object({
  serviceId: z.string().trim().min(1, 'serviceId is required'),
  farmerName: z.string().trim().optional(),
  contact: z.string().trim().min(5, 'Contact is required'),
  location: z.string().trim().min(2, 'Service location is required'),
  date: z.string().trim().min(4, 'Booking date is required'),
  notes: z.string().trim().max(1000).optional().default(''),
  estimatedPrice: z.coerce.number().min(0).optional(),
});

const updateBookingStatusSchema = z.object({
  status: z.enum(BOOKING_STATUSES),
});

const createReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(2, 'Review comment is required').max(1000),
});

const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(80),
  description: z.string().trim().max(300).optional().default(''),
  image: z.string().trim().optional().default('/images/prod-tomatoes.jpg'),
});

const createMarketPriceSchema = z.object({
  commodity: z.string().trim().min(2),
  category: z.string().trim().min(2),
  location: z.string().trim().min(2),
  state: z.string().trim().optional().default(''),
  district: z.string().trim().optional().default(''),
  market: z.string().trim().min(2),
  farmPrice: z.coerce.number().min(0),
  mandiAvg: z.coerce.number().min(0),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  modalPrice: z.coerce.number().min(0).optional(),
  unit: z.enum(PRODUCT_UNITS).default('quintal'),
  dataSource: z.string().trim().min(2),
  dataType: z
    .enum(['Live APMC Feed', 'Verified Market Feed', 'Sample / Illustrative Data'])
    .default('Sample / Illustrative Data'),
  lastUpdated: z.string().trim().min(4),
});

const verificationStatusSchema = z.object({
  verificationStatus: z.enum(['Pending Verification', 'Verified', 'Rejected']),
});

module.exports = {
  createGroupSchema,
  joinGroupSchema,
  createHarvestSchema,
  reserveHarvestSchema,
  updateReservationStatusSchema,
  createWholesaleSchema,
  negotiateWholesaleSchema,
  bulkStatusSchema,
  createServiceSchema,
  createBookingSchema,
  updateBookingStatusSchema,
  createReviewSchema,
  createCategorySchema,
  createMarketPriceSchema,
  verificationStatusSchema,
};
