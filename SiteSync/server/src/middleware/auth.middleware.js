const prisma = require('../config/prisma');
const { verifyToken } = require('../utils/jwt');
const ApiError = require('../utils/ApiError');

async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please sign in.'));
    }

    const decoded = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        passwordUpdatedAt: true,
        avatarUrl: true,
        createdAt: true,
      },
    });

    if (!user) {
      return next(new ApiError(401, 'Session expired or user no longer exists.'));
    }

    if (!user.isActive) {
      return next(
        new ApiError(403, 'This admin account has been deactivated. Contact a Super Admin.')
      );
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError') {
      return next(new ApiError(401, 'Invalid or expired authentication token.'));
    }
    return next(err);
  }
}

function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required. Please sign in.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          'Insufficient permissions. You are not authorized to perform this action.'
        )
      );
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };
