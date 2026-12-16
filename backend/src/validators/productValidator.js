const { z } = require('zod');
const { PRODUCT_UNITS, QUALITY_GRADES } = require('../models/Product');

const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Product name must be at least 2 characters').max(160),
  category: z.string().trim().min(2, 'Category is required'),
  description: z.string().trim().max(2000).optional().default(''),
  price: z.coerce.number().min(0, 'Price must be 0 or greater'),
  wholesaleRate: z.coerce.number().min(0).nullable().optional().default(null),
  unit: z.enum(PRODUCT_UNITS).default('kg'),
  availableQty: z.coerce.number().min(0, 'Available quantity cannot be negative'),
  minOrderQty: z.coerce.number().int().min(1, 'Minimum order quantity must be at least 1').default(1),
  qualityGrade: z.enum(QUALITY_GRADES).default('A'),
  harvestDate: z.string().trim().optional().default(''),
  location: z.string().trim().min(2, 'Location is required'),
  image: z.string().trim().optional().default('/images/prod-tomatoes.jpg'),
  images: z.array(z.string().trim()).optional(),
  isOrganic: z.boolean().optional().default(false),
  qualityInfo: z.string().trim().max(1000).optional().default(''),
  farmerName: z.string().trim().optional(),
});

const updateProductSchema = createProductSchema.partial().extend({
  status: z.enum(['active', 'paused']).optional(),
});

const moderateProductSchema = z.object({
  moderationStatus: z.enum(['Approved', 'Pending', 'Flagged']),
});

module.exports = { createProductSchema, updateProductSchema, moderateProductSchema };
