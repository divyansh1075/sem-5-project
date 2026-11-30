import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';


export const requireAuth = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Token missing');
  }

  const token = authHeader.split(' ')[1]?.trim();
  if (!token) {
    throw new ApiError(401, 'Token missing');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch (err) {
    throw new ApiError(401, 'Invalid token');
  }

  if (!decoded || !decoded.sub) {
    throw new ApiError(401, 'Invalid token');
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new ApiError(401, 'User no longer exists');
  }

  req.user = user;
  next();
});

export const optionalAuth = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1]?.trim();
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (decoded?.sub) {
      const user = await User.findById(decoded.sub);
      if (user) {
        req.user = user;
      }
    }
  } catch (err) {
    // Continue unauthenticated if token is invalid or expired
  }

  next();
});

export const auth = requireAuth;
export default requireAuth;
