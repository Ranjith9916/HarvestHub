const { z } = require('zod');
const { PUBLIC_ACCOUNT_TYPES, ALL_ROLES } = require('../../../database/models/User');

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    name: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().email('Valid email address is required'),
    mobile: z.string().trim().min(7, 'Valid mobile number is required').max(20).optional().default(''),
    location: z.string().trim().max(160).optional().default(''),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long')
      .max(128, 'Password is too long'),
    accountType: z.string().trim().optional(),
    role: z.string().trim().optional(),

    // Farmer fields
    farmName: z.string().trim().max(160).optional().default(''),
    farmLocation: z.string().trim().max(160).optional().default(''),
    mainCrops: z.union([z.string(), z.array(z.string())]).optional().default([]),
    farmSize: z.string().trim().max(80).optional().default(''),
    verificationDocName: z.string().trim().max(260).optional().default(''),
    submittedDocument: z.string().trim().max(260).optional().default(''),

    // Agricultural Service Provider fields
    businessName: z.string().trim().max(160).optional().default(''),
    serviceCategories: z.array(z.string().trim()).optional().default([]),
    serviceLocation: z.string().trim().max(160).optional().default(''),
    serviceDescription: z.string().trim().max(1000).optional().default(''),
    equipmentOffered: z.string().trim().max(500).optional().default(''),
  })
  .superRefine((data, ctx) => {
    const resolvedName = (data.name || data.fullName || '').trim();
    if (!resolvedName || resolvedName.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['name'],
        message: 'Full name (at least 2 characters) is required',
      });
    }

    const resolvedRole = data.role || data.accountType || 'Consumer/Buyer';
    if (!PUBLIC_ACCOUNT_TYPES.includes(resolvedRole)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['role'],
        message: 'Selected account type is not permitted for public self-registration',
      });
    }

    if (resolvedRole === 'Farmer' && !data.farmName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['farmName'],
        message: 'Farm name is required for Farmer registration',
      });
    }

    if (resolvedRole === 'Agricultural Service Provider' && !data.businessName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['businessName'],
        message: 'Business name is required for Agricultural Service Provider registration',
      });
    }
  });

const loginSchema = z
  .object({
    identifier: z.string().trim().optional(),
    email: z.string().trim().optional(),
    password: z.string().min(1, 'Password is required'),
    expectedRole: z.enum(ALL_ROLES).nullable().optional(),
  })
  .superRefine((data, ctx) => {
    const id = (data.identifier || data.email || '').trim();
    if (!id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['identifier'],
        message: 'Email or mobile number is required',
      });
    }
  });

module.exports = { registerSchema, loginSchema };
