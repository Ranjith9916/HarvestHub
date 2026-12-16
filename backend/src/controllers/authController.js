const jwt = require('jsonwebtoken');
const { User, PUBLIC_ACCOUNT_TYPES } = require('../../../database/models/User');
const { Service } = require('../../../database/models/Service');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getJwtSecret } = require('../middleware/authMiddleware');

function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function normalizeMainCrops(mainCrops) {
  if (Array.isArray(mainCrops)) {
    return mainCrops.map((c) => String(c).trim()).filter(Boolean);
  }
  if (typeof mainCrops === 'string') {
    return mainCrops
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
  }
  return [];
}

const register = asyncHandler(async (req, res) => {
  const body = req.body;
  const role = body.role || body.accountType || 'Consumer/Buyer';

  if (!PUBLIC_ACCOUNT_TYPES.includes(role)) {
    throw new AppError(
      'Selected account type is not permitted for public self-registration.',
      403
    );
  }

  const email = body.email.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const fullName = (body.name || body.fullName).trim();

  const user = await User.create({
    name: fullName,
    email,
    mobile: body.mobile || '',
    location: body.location || '',
    password: body.password,
    role,
    accountStatus: 'Active',
    farmName: role === 'Farmer' ? body.farmName || '' : '',
    farmLocation: role === 'Farmer' ? body.farmLocation || body.location || '' : '',
    mainCrops: role === 'Farmer' ? normalizeMainCrops(body.mainCrops) : [],
    farmSize: role === 'Farmer' ? body.farmSize || '' : '',
    submittedDocument:
      role === 'Farmer' ? body.submittedDocument || body.verificationDocName || '' : '',
    farmerVerificationStatus: role === 'Farmer' ? 'Pending Verification' : undefined,
    bio: role === 'Farmer' && body.farmSize ? `Farm Size: ${body.farmSize}` : '',
    businessName: role === 'Agricultural Service Provider' ? body.businessName || '' : '',
    serviceCategories:
      role === 'Agricultural Service Provider' ? body.serviceCategories || [] : [],
    serviceLocation:
      role === 'Agricultural Service Provider'
        ? body.serviceLocation || body.location || ''
        : '',
    serviceDescription:
      role === 'Agricultural Service Provider' ? body.serviceDescription || '' : '',
    equipmentOffered:
      role === 'Agricultural Service Provider' ? body.equipmentOffered || '' : '',
    providerVerificationStatus:
      role === 'Agricultural Service Provider' ? 'Pending Verification' : undefined,
  });

  if (role === 'Agricultural Service Provider' && Array.isArray(body.serviceCategories)) {
    const validCategories = body.serviceCategories.filter(Boolean);
    if (validCategories.length > 0) {
      await Service.insertMany(
        validCategories.map((catName) => ({
          providerId: user._id,
          serviceCategory: catName,
          serviceName: catName,
          providerName: user.businessName || user.name,
          rate: user.equipmentOffered || 'Contact for quote',
          location: user.serviceLocation || user.location || 'Regional',
          equipment: user.equipmentOffered || '',
          description: user.serviceDescription || '',
          verificationStatus: 'Pending Verification',
          availability: 'Available',
        }))
      );
    }
  }

  const token = signToken(user);

  res.status(201).json({
    ok: true,
    token,
    user: user.toSafeJSON(),
  });
});

const login = asyncHandler(async (req, res) => {
  const rawId = (req.body.identifier || req.body.email || '').trim();
  const digitsId = rawId.replace(/\D/g, '');
  const { password, expectedRole } = req.body;

  let user = await User.findOne({ email: rawId.toLowerCase() }).select('+password');
  if (!user && digitsId.length >= 10) {
    const candidates = await User.find({ mobile: { $ne: '' } }).select('+password');
    user = candidates.find((u) => (u.mobile || '').replace(/\D/g, '') === digitsId) || null;
  }

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid credentials. Please check your email/mobile and password.', 401);
  }

  if (expectedRole && user.role !== expectedRole) {
    throw new AppError(
      `This account is registered as "${user.role}", not "${expectedRole}".`,
      403
    );
  }

  if (user.accountStatus === 'Deactivated') {
    throw new AppError('This account has been deactivated by an administrator.', 403);
  }

  const token = signToken(user);

  res.json({
    ok: true,
    token,
    user: user.toSafeJSON(),
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({
    ok: true,
    user: req.user.toSafeJSON(),
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const editableFields = [
    'name',
    'mobile',
    'location',
    'farmName',
    'farmLocation',
    'farmSize',
    'bio',
    'image',
    'businessName',
    'serviceLocation',
    'serviceDescription',
    'equipmentOffered',
    'companyName',
    'preferredDeliveryAddress',
    'settings',
  ];

  for (const field of editableFields) {
    if (req.body[field] !== undefined) {
      req.user[field] = req.body[field];
    }
  }

  if (req.body.mainCrops !== undefined) {
    req.user.mainCrops = normalizeMainCrops(req.body.mainCrops);
  }

  await req.user.save();
  res.json({ ok: true, user: req.user.toSafeJSON() });
});

module.exports = { register, login, getMe, updateProfile };
