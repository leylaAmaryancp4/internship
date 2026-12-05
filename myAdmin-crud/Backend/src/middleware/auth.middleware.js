import jwt from 'jsonwebtoken';
import { prisma } from '../config/database.js';

async function authenticateRequest(req, res, next, { requireAdmin = false } = {}) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access token is required',
      });
    }

    const accessToken = authHeader.split(' ')[1];

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured');
    }

    const decoded = jwt.verify(accessToken, process.env.JWT_SECRET);

    const account = await prisma.user.findUnique({
      where: { id: decoded.userId },
    });

    if (!account || !account.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    if (requireAdmin && !account.isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    req.user = {
      userId: account.id,
      email: account.email,
      isAdmin: account.isAdmin,
    };

    next();
  } catch (error) {
    if (
      error.name === 'JsonWebTokenError'
      || error.name === 'TokenExpiredError'
    ) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired access token',
      });
    }

    console.error('Authentication middleware error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

export function authenticateUser(req, res, next) {
  return authenticateRequest(req, res, next, { requireAdmin: false });
}

export function authenticateAdmin(req, res, next) {
  return authenticateRequest(req, res, next, { requireAdmin: true });
}
