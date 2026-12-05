import userService from './user.service.js';
import bcrypt from 'bcryptjs';

function isPrismaUniqueViolation(error) {
  return error?.code === 'P2002';
}

export async function getUsers(req, res) {
  try {
    const users = await userService.getAll();

    return res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    console.error('Get users error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

export async function getUserById(req, res) {
  try {
    const { id } = req.params;
    const user = await userService.getById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error('Get user error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

function normalizeAvatarUrl(avatarUrl) {
  if (avatarUrl === undefined) return undefined;
  if (avatarUrl === null || avatarUrl === '') return null;
  if (typeof avatarUrl !== 'string' || !avatarUrl.startsWith('data:image/')) {
    return { error: 'Avatar must be an image' };
  }
  if (avatarUrl.length > 900_000) {
    return { error: 'Avatar image is too large (max ~650KB)' };
  }
  return { value: avatarUrl };
}

export async function createUser(req, res) {
  try {
    const { name, email, password, isActive, avatarUrl } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email and password are required',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters',
      });
    }

    const existingUser = await userService.getByEmail(email);

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email already exists',
      });
    }

    const avatar = normalizeAvatarUrl(avatarUrl);
    if (avatar?.error) {
      return res.status(400).json({
        success: false,
        message: avatar.error,
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await userService.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      isActive: isActive === undefined ? true : Boolean(isActive),
      ...(avatar?.value !== undefined ? { avatarUrl: avatar.value } : {}),
      ...(avatarUrl === null || avatarUrl === '' ? { avatarUrl: null } : {}),
    });

    return res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: user,
    });
  } catch (error) {
    if (isPrismaUniqueViolation(error)) {
      return res.status(409).json({
        success: false,
        message: 'Email already exists',
      });
    }

    console.error('Create user error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

async function applyUserChanges(id, { name, email, password, isActive, avatarUrl }, { requireFull = false } = {}) {
  const existingUser = await userService.getById(id);

  if (!existingUser) {
    return { status: 404, body: { success: false, message: 'User not found' } };
  }

  if (requireFull) {
    if (!name || !email || typeof isActive !== 'boolean') {
      return {
        status: 400,
        body: {
          success: false,
          message: 'Name, email and isActive are required',
        },
      };
    }
  }

  const data = {};

  if (name !== undefined) data.name = String(name).trim();
  if (email !== undefined) data.email = String(email).trim().toLowerCase();
  if (isActive !== undefined) data.isActive = Boolean(isActive);

  if (avatarUrl !== undefined) {
    const avatar = normalizeAvatarUrl(avatarUrl);
    if (avatar?.error) {
      return {
        status: 400,
        body: {
          success: false,
          message: avatar.error,
        },
      };
    }
    data.avatarUrl = avatarUrl === null || avatarUrl === '' ? null : avatar.value;
  }

  if (password !== undefined && password !== '') {
    if (password.length < 8) {
      return {
        status: 400,
        body: {
          success: false,
          message: 'Password must be at least 8 characters',
        },
      };
    }

    data.password = await bcrypt.hash(password, 12);
  }

  if (Object.keys(data).length === 0) {
    return {
      status: 400,
      body: {
        success: false,
        message: 'No valid fields provided to update',
      },
    };
  }

  if (data.email && data.email !== existingUser.email) {
    const emailOwner = await userService.getByEmail(data.email);
    if (emailOwner && emailOwner.id !== id) {
      return {
        status: 409,
        body: {
          success: false,
          message: 'Email already exists',
        },
      };
    }
  }

  const user = await userService.update(id, data);

  if (!user) {
    return {
      status: 404,
      body: {
        success: false,
        message: 'User not found',
      },
    };
  }

  return {
    status: 200,
    body: {
      success: true,
      message: requireFull ? 'User replaced successfully' : 'User updated successfully',
      data: user,
    },
  };
}

export async function replaceUser(req, res) {
  try {
    const { id } = req.params;
    const result = await applyUserChanges(id, req.body, { requireFull: true });
    return res.status(result.status).json(result.body);
  } catch (error) {
    if (isPrismaUniqueViolation(error)) {
      return res.status(409).json({
        success: false,
        message: 'Email already exists',
      });
    }

    console.error('Replace user error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

export async function updateUser(req, res) {
  try {
    const { id } = req.params;
    const result = await applyUserChanges(id, req.body, { requireFull: false });
    return res.status(result.status).json(result.body);
  } catch (error) {
    if (isPrismaUniqueViolation(error)) {
      return res.status(409).json({
        success: false,
        message: 'Email already exists',
      });
    }

    console.error('Update user error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

export async function deleteUser(req, res) {
  try {
    const { id } = req.params;
    const existingUser = await userService.getById(id);

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const deleted = await userService.delete(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    console.error('Delete user error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
