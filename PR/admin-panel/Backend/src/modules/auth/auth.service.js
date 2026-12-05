import bcrypt from 'bcryptjs';
import { prisma } from '../../config/database.js';
import {
  generateAccessToken,
  generateRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
} from './auth.token.service.js';

function getSafeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl || null,
    isAdmin: user.isAdmin,
    isActive: user.isActive,
  };
}

function normalizeAvatarUrl(avatarUrl) {
  if (avatarUrl === undefined) return undefined;
  if (avatarUrl === null || avatarUrl === '') return null;
  if (typeof avatarUrl !== 'string') {
    throw new Error('Invalid avatar image');
  }
  if (!avatarUrl.startsWith('data:image/')) {
    throw new Error('Avatar must be an image');
  }
  if (avatarUrl.length > 900_000) {
    throw new Error('Avatar image is too large (max ~650KB)');
  }
  return avatarUrl;
}

export async function updateUserProfile(userId, { name, avatarUrl }) {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!existing || !existing.isActive) {
    throw new Error('Account not found or inactive');
  }

  const data = {};

  if (name !== undefined) {
    const trimmed = String(name).trim();
    if (!trimmed) {
      throw new Error('Name is required');
    }
    data.name = trimmed;
  }

  if (avatarUrl !== undefined) {
    data.avatarUrl = normalizeAvatarUrl(avatarUrl);
  }

  if (Object.keys(data).length === 0) {
    throw new Error('No valid fields provided to update');
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data,
  });

  return getSafeUser(user);
}

export async function loginUser(email, password) {
  const user = await prisma.user.findUnique({
    where: { email: String(email).trim().toLowerCase() },
  });

  if (!user || !user.isActive) {
    throw new Error('Invalid email or password');
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new Error('Invalid email or password');
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = await generateRefreshToken(user.id);

  return {
    user: getSafeUser(user),
    accessToken,
    refreshToken,
  };
}

export async function refreshUserSession(oldToken) {
  if (!oldToken) {
    throw new Error('Refresh token is required');
  }

  const rotated = await rotateRefreshToken(oldToken);

  if (!rotated) {
    throw new Error('Invalid or expired refresh token');
  }

  const user = await prisma.user.findUnique({
    where: { id: rotated.userId },
  });

  if (!user || !user.isActive) {
    await revokeRefreshToken(rotated.refreshToken);
    throw new Error('Account is not authorized');
  }

  return {
    user: getSafeUser(user),
    accessToken: generateAccessToken(user),
    refreshToken: rotated.refreshToken,
  };
}

export async function logoutUser(refreshToken) {
  await revokeRefreshToken(refreshToken);
}

export async function getCurrentUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user || !user.isActive) {
    throw new Error('Account not found or inactive');
  }

  return getSafeUser(user);
}
