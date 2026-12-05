import {
  loginUser,
  refreshUserSession,
  logoutUser,
  getCurrentUser,
  updateUserProfile,
} from './auth.service.js';

import { refreshCookieOptions } from './auth.cookies.js';

export async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const result = await loginUser(email, password);

    res.cookie(
      'refreshToken',
      result.refreshToken,
      refreshCookieOptions,
    );

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    if (error.message === 'Invalid email or password') {
      return res.status(401).json({
        success: false,
        message: error.message,
      });
    }

    console.error('Login error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

export async function refresh(req, res) {
  try {
    const oldToken = req.cookies?.refreshToken;

    const result = await refreshUserSession(oldToken);

    res.cookie(
      'refreshToken',
      result.refreshToken,
      refreshCookieOptions,
    );

    return res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    res.clearCookie('refreshToken', refreshCookieOptions);

    if (
      error.message === 'Refresh token is required'
      || error.message === 'Invalid or expired refresh token'
      || error.message === 'Account is not authorized'
    ) {
      return res.status(401).json({
        success: false,
        message: error.message,
      });
    }

    console.error('Refresh error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

export async function logout(req, res) {
  try {
    const refreshToken = req.cookies?.refreshToken;

    await logoutUser(refreshToken);

    res.clearCookie('refreshToken', refreshCookieOptions);

    return res.status(200).json({
      success: true,
      message: 'Logout successful',
    });
  } catch (error) {
    console.error('Logout error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

export async function me(req, res) {
  try {
    const user = await getCurrentUser(req.user.userId);

    return res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    if (error.message === 'Account not found or inactive') {
      return res.status(401).json({
        success: false,
        message: error.message,
      });
    }

    console.error('Get current user error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

export async function updateProfile(req, res) {
  try {
    const user = await updateUserProfile(req.user.userId, {
      name: req.body.name,
      avatarUrl: req.body.avatarUrl,
    });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: user,
    });
  } catch (error) {
    if (
      error.message === 'Name is required'
      || error.message === 'No valid fields provided to update'
      || error.message === 'Invalid avatar image'
      || error.message === 'Avatar must be an image'
      || error.message.startsWith('Avatar image is too large')
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    if (error.message === 'Account not found or inactive') {
      return res.status(401).json({
        success: false,
        message: error.message,
      });
    }

    console.error('Update profile error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
