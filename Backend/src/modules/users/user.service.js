import { prisma } from '../../config/database.js';

const userSelect = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
  isAdmin: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

class UserService {
  async create(data) {
    return prisma.user.create({
      data,
      select: userSelect,
    });
  }

  async getAll() {
    return prisma.user.findMany({
      where: {
        isAdmin: false,
      },
      select: userSelect,
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async getById(id) {
    return prisma.user.findFirst({
      where: {
        id,
        isAdmin: false,
      },
      select: userSelect,
    });
  }

  async update(id, data) {
    const result = await prisma.user.updateMany({
      where: {
        id,
        isAdmin: false,
      },
      data,
    });

    if (result.count === 0) {
      return null;
    }

    return this.getById(id);
  }

  async delete(id) {
    const result = await prisma.user.deleteMany({
      where: {
        id,
        isAdmin: false,
      },
    });

    return result.count > 0;
  }

  async getByEmail(email) {
    return prisma.user.findUnique({
      where: { email },
    });
  }
}

export default new UserService();
