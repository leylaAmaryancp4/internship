
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { redis } from '../../config/redis.js';

const ACCESS_TOKEN_TTL = 30 * 60; //30 min
const REFRESH_TOKEN_TTL = 7 * 24 * 60 * 60;// 7 days

export function generateAccessToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign(
    {
      userId: user.id,
      isAdmin: user.isAdmin,
    },
    process.env.JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_TTL }
  );
}

export async function generateRefreshToken(userId) {
  const token = crypto.randomBytes(64).toString('hex');

  await redis.set(
    `refresh_token:${token}`,
    userId,
    'EX',
    REFRESH_TOKEN_TTL
  );

  return token;
}

export async function rotateRefreshToken(oldToken) {
  const oldKey = `refresh_token:${oldToken}`;
  const newToken = crypto.randomBytes(64).toString('hex');
  const newKey = `refresh_token:${newToken}`;

  // Atomically replace the old token in Redis.
  const result = await redis.eval(
    `
      local userId = redis.call('GET', KEYS[1])
      if not userId then
        return nil
      end

      redis.call('DEL', KEYS[1])
      redis.call('SET', KEYS[2], userId, 'EX', ARGV[1])

      return userId
    `,
    2,
    oldKey,
    newKey,
    REFRESH_TOKEN_TTL
  );

  if (!result) {
    return null;
  }

  return {
    userId: result,
    refreshToken: newToken,
  };
}

export async function revokeRefreshToken(token) {
  if (!token) return;
  await redis.del(`refresh_token:${token}`);
}


