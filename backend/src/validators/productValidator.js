const { z } = require('zod');
const { PRODUCT_UNITS, QUALITY_GRADES } = require('../../../database/models/Product');

const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Product name must be at least 2 characters').max(160),
  category: z.string().trim().min(2, 'Category is required'),
  description: z.string().trim().max(2000).optional().default(''),
  price: z.coerce.number().min(0, 'Price must be 0 or greater'),
  wholesaleRate: z.coerce.number().min(0).nullable().optional().default(null),
  unit: z.enum(PRODUCT_UNITS).default('kg'),
  availableQty: z.coerce.number().min(0, 'Available quantity cannot be negative'),
  minOrderQty: z.coerce.number().int().min(1, 'Minimum order quantity must be at least 1').default(1),
  minBulkQty: z.coerce.number().int().min(1).nullable().optional().default(null),
  qualityGrade: z.enum(QUALITY_GRADES).default('A'),
  harvestDate: z.string().trim().optional().default(''),
  location: z.string().trim().min(2, 'Location is required'),
  image: z.string().trim().optional(),
  images: z.array(z.string().trim()).optional(),
  isOrganic: z.boolean().optional().default(false),
  qualityInfo: z.string().trim().max(1000).optional().default(''),
  farmerName: z.string().trim().optional(),
});

// Explicit optional fields without .default() so partial PATCH updates never overwrite omitted values
const updateProductSchema = z.object({
  name: z.string().trim().min(2, 'Product name must be at least 2 characters').max(160).optional(),
  category: z.string().trim().min(2, 'Category is required').optional(),
  description: z.string().trim().max(2000).optional(),
  price: z.coerce.number().min(0, 'Price must be 0 or greater').optional(),
  wholesaleRate: z.coerce.number().min(0).nullable().optional(),
  unit: z.enum(PRODUCT_UNITS).optional(),
  availableQty: z.coerce.number().min(0, 'Available quantity cannot be negative').optional(),
  addQty: z.coerce.number().min(0, 'Extra quantity cannot be negative').optional(),
  minOrderQty: z.coerce.number().int().min(1, 'Minimum order quantity must be at least 1').optional(),
  minBulkQty: z.coerce.number().int().min(1).nullable().optional(),
  qualityGrade: z.enum(QUALITY_GRADES).optional(),
  harvestDate: z.string().trim().optional(),
  location: z.string().trim().min(2, 'Location is required').optional(),
  image: z.string().trim().optional(),
  images: z.array(z.string().trim()).optional(),
  isOrganic: z.boolean().optional(),
  qualityInfo: z.string().trim().max(1000).optional(),
  farmerName: z.string().trim().optional(),
  status: z.enum(['active', 'paused']).optional(),
});

const moderateProductSchema = z.object({
  moderationStatus: z.enum(['Approved', 'Pending', 'Flagged']),
});

module.exports = { createProductSchema, updateProductSchema, moderateProductSchema };
