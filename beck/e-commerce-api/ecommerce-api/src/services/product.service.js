const prisma = require('../lib/prisma');

const getRatingStats = async (productIds) => {
  if (productIds.length === 0) {
    return new Map();
  }

  const ratingStats = await prisma.review.groupBy({
    by: ['productId'],
    where: {
      productId: {
        in: productIds
      }
    },
    _avg: {
      rating: true
    },
    _count: {
      rating: true
    }
  });

  return new Map(
    ratingStats.map((stats) => [stats.productId, stats])
  );
};

const addRatingStats = async (products) => {
  const statsByProductId = await getRatingStats(
    products.map((product) => product.id)
  );

  return products.map((product) => {
    const stats = statsByProductId.get(product.id);

    return {
      ...product,
      averageRating: stats?._avg.rating ?? 0,
      reviewCount: stats?._count.rating ?? 0
    };
  });
};

// GET products
const getProducts = async ({
  category,
  search,
  page = 1,
  pageSize = 10
}) => {

  // Pagination
  const skip = (page - 1) * pageSize;

  // Build filters
  const where = {};

  // Category filter
  if (category) {
    where.categories = {
      some: {
        category: {
          name: category
        }
      }
    };
  }

  // Search filter
  if (search) {
    where.OR = [
      {
        name: {
          contains: search,
          mode: 'insensitive'
        }
      },
      {
        description: {
          contains: search,
          mode: 'insensitive'
        }
      }
    ];
  }

  // Get products
  const products = await prisma.product.findMany({
    where,

    include: {
      categories: {
        include: {
          category: true
        }
      }
    },

    orderBy: {
      id: 'desc'
    },

    skip,
    take: pageSize
  });

  // Get total number of matching products
  const total = await prisma.product.count({
    where
  });



  const items = await addRatingStats(products);

  return {
    items,
    total,
    page,
    pageSize
  };
};



// GET product by ID
const getProductById = async (id) => {

  const product = await prisma.product.findUnique({
    where: {
      id
    },

    include: {
      categories: {
        include: {
          category: true
        }
      },

      reviews: {
        include: {
          user: {
            select: {
              id: true,
              name: true
            }
          }
        }
      }
    }
  });

  if (!product) {
    return null;
  }

  const [productWithRating] = await addRatingStats([product]);
  return productWithRating;
};


// CREATE product
const createProduct = async ({
  name,
  description,
  price,
  stock,
  categoryIds,
   imageUrl
}) => {

  const product = await prisma.product.create({
    data: {
      name,
      description,
      price,
      stock: stock ?? 0,
       imageUrl,

      categories: categoryIds?.length
        ? {
            create: categoryIds.map((categoryId) => ({
              category: {
                connect: {
                  id: Number(categoryId)
                }
              }
            }))
          }
        : undefined
    },

    include: {
      categories: {
        include: {
          category: true
        }
      }
    }
  });

  const [productWithRating] = await addRatingStats([product]);
  return productWithRating;
};


// UPDATE product
const updateProduct = async (
  id,
  {
    name,
    description,
    price,
    stock,
    categoryIds,
    imageUrl
  }
) => {

  const product = await prisma.product.update({
    where: {
      id
    },

    data: {
      ...(name !== undefined && {
        name
      }),

      ...(description !== undefined && {
        description
      }),

      ...(price !== undefined && {
        price
      }),

      ...(stock !== undefined && {
        stock
      }),

      ...(imageUrl !== undefined && {
        imageUrl
      }),

      ...(categoryIds !== undefined && {
        categories: {
          deleteMany: {},

          create: categoryIds.map((categoryId) => ({
            category: {
              connect: {
                id: Number(categoryId)
              }
            }
          }))
        }
      })
    },

    include: {
      categories: {
        include: {
          category: true
        }
      }
    }
  });

  const [productWithRating] = await addRatingStats([product]);
  return productWithRating;
};


// DELETE product
const deleteProduct = async (id) => {

  return prisma.product.delete({
    where: {
      id
    }
  });
};


module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
};