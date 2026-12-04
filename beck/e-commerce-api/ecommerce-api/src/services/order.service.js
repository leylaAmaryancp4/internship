const prisma = require('../lib/prisma');

const {
  NotFoundError,
  BadRequestError,
  ConflictError,
  ForbiddenError
} = require('../utils/errors');

const ALLOWED_PAYMENT_METHODS = ['card', 'cash_on_delivery'];

const validatePaymentDetails = (paymentDetails) => {
  if (!paymentDetails || typeof paymentDetails !== 'object') {
    throw new BadRequestError('Payment and shipping details are required');
  }

  const {
    shippingName,
    shippingAddress,
    shippingCity,
    shippingPostalCode,
    shippingPhone,
    paymentMethod,
    cardHolderName,
    cardNumber
  } = paymentDetails;

  if (!shippingName?.trim()) {
    throw new BadRequestError('Shipping name is required');
  }

  if (!shippingAddress?.trim()) {
    throw new BadRequestError('Shipping address is required');
  }

  if (!shippingCity?.trim()) {
    throw new BadRequestError('Shipping city is required');
  }

  if (!shippingPostalCode?.trim()) {
    throw new BadRequestError('Shipping postal code is required');
  }

  if (!shippingPhone?.trim()) {
    throw new BadRequestError('Shipping phone is required');
  }

  if (!ALLOWED_PAYMENT_METHODS.includes(paymentMethod)) {
    throw new BadRequestError(
      'Payment method must be card or cash_on_delivery'
    );
  }

  let cardLast4 = null;
  let normalizedCardHolderName = null;

  if (paymentMethod === 'card') {
    if (!cardHolderName?.trim()) {
      throw new BadRequestError('Card holder name is required');
    }

    const digitsOnly = String(cardNumber || '').replace(/\s+/g, '');

    if (!/^\d{13,19}$/.test(digitsOnly)) {
      throw new BadRequestError(
        'Card number must be between 13 and 19 digits'
      );
    }

    normalizedCardHolderName = cardHolderName.trim();
    cardLast4 = digitsOnly.slice(-4);
  }

  return {
    shippingName: shippingName.trim(),
    shippingAddress: shippingAddress.trim(),
    shippingCity: shippingCity.trim(),
    shippingPostalCode: shippingPostalCode.trim(),
    shippingPhone: shippingPhone.trim(),
    paymentMethod,
    cardHolderName: normalizedCardHolderName,
    cardLast4,
    status: paymentMethod === 'card' ? 'paid' : 'pending'
  };
};

const checkout = async (userId, paymentDetails) => {
  const validatedDetails = validatePaymentDetails(paymentDetails);

  return prisma.$transaction(async (tx) => {
    const cart = await tx.cart.findUnique({
      where: {
        userId
      },
      include: {
        items: {
          include: {
            product: true
          }
        }
      }
    });

    if (!cart) {
      throw new NotFoundError('Cart not found');
    }

    if (cart.items.length === 0) {
      throw new BadRequestError('Cart is empty');
    }

    const lockedProducts = new Map();
    const itemsToLock = [...cart.items].sort(
      (firstItem, secondItem) => firstItem.productId - secondItem.productId
    );

    for (const item of itemsToLock) {
      const [lockedProduct] = await tx.$queryRaw`
        SELECT id, stock
        FROM products
        WHERE id = ${item.productId}
        FOR UPDATE
      `;

      if (!lockedProduct) {
        throw new NotFoundError(
          `Product not found: ${item.productId}`
        );
      }

      lockedProducts.set(item.productId, lockedProduct);
    }

    let total = 0;

    for (const item of cart.items) {
      if (item.quantity <= 0) {
        throw new BadRequestError(
          'Cart item quantity must be greater than 0'
        );
      }

      const lockedProduct = lockedProducts.get(item.productId);

      if (lockedProduct.stock < item.quantity) {
        throw new ConflictError(
          `Not enough stock for product: ${item.product.name}`
        );
      }

      total += Number(item.product.price) * item.quantity;
    }

    const order = await tx.order.create({
      data: {
        userId,
        status: validatedDetails.status,
        total,
        shippingName: validatedDetails.shippingName,
        shippingAddress: validatedDetails.shippingAddress,
        shippingCity: validatedDetails.shippingCity,
        shippingPostalCode: validatedDetails.shippingPostalCode,
        shippingPhone: validatedDetails.shippingPhone,
        paymentMethod: validatedDetails.paymentMethod,
        cardHolderName: validatedDetails.cardHolderName,
        cardLast4: validatedDetails.cardLast4
      }
    });

    for (const item of cart.items) {
      await tx.orderItem.create({
        data: {
          orderId: order.id,
          productId: item.productId,
          quantity: item.quantity,
          priceAtPurchase: item.product.price
        }
      });
    }

    for (const item of cart.items) {
      await tx.product.update({
        where: {
          id: item.productId
        },
        data: {
          stock: {
            decrement: item.quantity
          }
        }
      });
    }

    await tx.cartItem.deleteMany({
      where: {
        cartId: cart.id
      }
    });

    return tx.order.findUnique({
      where: {
        id: order.id
      },
      include: {
        items: {
          include: {
            product: true
          }
        }
      }
    });
  });
};

const getOrders = async (userId) => {
  const user = await prisma.user.findUnique({
    where: {
      id: userId
    },
    select: {
      role: true
    }
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  const where = user.role === 'admin'
    ? {}
    : {
        userId
      };

  return prisma.order.findMany({
    where,
    include: {
      items: {
        include: {
          product: true
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
};

const getOrderById = async (userId, orderId) => {
  const user = await prisma.user.findUnique({
    where: {
      id: userId
    },
    select: {
      role: true
    }
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  const order = await prisma.order.findUnique({
    where: {
      id: orderId
    },
    include: {
      items: {
        include: {
          product: true
        }
      }
    }
  });

  if (!order) {
    throw new NotFoundError('Order not found');
  }

  if (user.role !== 'admin' && order.userId !== userId) {
    throw new ForbiddenError(
      'You do not have access to this order'
    );
  }

  return order;
};

const updateOrderStatus = async (orderId, status) => {
  const allowedStatuses = [
    'pending',
    'paid',
    'shipped',
    'delivered',
    'cancelled'
  ];

  if (!allowedStatuses.includes(status)) {
    throw new BadRequestError(
      'Invalid order status'
    );
  }

  const order = await prisma.order.findUnique({
    where: {
      id: orderId
    }
  });

  if (!order) {
    throw new NotFoundError('Order not found');
  }

  return prisma.order.update({
    where: {
      id: orderId
    },
    data: {
      status
    },
    include: {
      items: {
        include: {
          product: true
        }
      }
    }
  });
};

module.exports = {
  checkout,
  getOrders,
  getOrderById,
  updateOrderStatus
};
