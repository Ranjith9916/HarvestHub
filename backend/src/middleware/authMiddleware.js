const jwt = require('jsonwebtoken');
const { User } = require('../../../database/models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'harvesthub-dev-fallback-secret-key';
}

const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please provide a Bearer token.', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication token is missing.', 401);
  }

  const decoded = jwt.verify(token, getJwtSecret());
  const user = await User.findById(decoded.id);

  if (!user) {
    throw new AppError('User belonging to this token no longer exists.', 401);
  }

  if (user.accountStatus === 'Deactivated') {
    throw new AppError('This account has been deactivated by an administrator.', 403);
  }

  req.user = user;
  next();
});

function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Role "${req.user.role}" is not permitted for this action.`,
          403
        )
      );
    }

    return next();
  };
}

module.exports = { protect, authorizeRoles, getJwtSecret };
