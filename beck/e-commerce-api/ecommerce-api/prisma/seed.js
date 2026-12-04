require('dotenv').config();

const prisma = require('../src/lib/prisma');
const bcrypt = require('bcrypt');

async function main() {
  console.log('Starting production seed...');

  // Clear catalog + related demo data (keep users)
  await prisma.orderItem.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.review.deleteMany();
  await prisma.productCategory.deleteMany();
  await prisma.product.deleteMany();
  await prisma.order.deleteMany();
  await prisma.category.deleteMany();

  console.log('Cleared old products, orders, and categories.');

  // Categories
  const categoryData = [
    {
      name: 'Electronics',
      description: 'Phones, tablets, and everyday tech'
    },
    {
      name: 'Laptops',
      description: 'Portable computers for work and study'
    },
    {
      name: 'Accessories',
      description: 'Mice, keyboards, headphones, and more'
    }
  ];

  const categories = {};

  for (const data of categoryData) {
    const category = await prisma.category.create({ data });
    categories[data.name] = category;
    console.log(`Created category: ${data.name}`);
  }

  // Real catalog with Unsplash product photos
  const products = [
    {
      name: 'MacBook Pro 14"',
      description:
        'Powerful laptop with Liquid Retina XDR display, ideal for creative work and development.',
      price: 1999.0,
      stock: 12,
      imageUrl:
        'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
      categoryNames: ['Electronics', 'Laptops']
    },
    {
      name: 'Dell XPS 15',
      description:
        'Slim Windows laptop with a vivid display and long battery life for professionals.',
      price: 1499.0,
      stock: 18,
      imageUrl:
        'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&w=800&q=80',
      categoryNames: ['Electronics', 'Laptops']
    },
    {
      name: 'Ultrabook 13"',
      description:
        'Lightweight everyday laptop for students and remote work.',
      price: 899.0,
      stock: 25,
      imageUrl:
        'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80',
      categoryNames: ['Laptops']
    },
    {
      name: 'Wireless Mouse',
      description:
        'Ergonomic wireless mouse with silent clicks and multi-device pairing.',
      price: 39.99,
      stock: 80,
      imageUrl:
        'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80',
      categoryNames: ['Accessories', 'Electronics']
    },
    {
      name: 'Mechanical Keyboard',
      description:
        'Compact mechanical keyboard with tactile switches for comfortable typing.',
      price: 89.99,
      stock: 40,
      imageUrl:
        'https://images.unsplash.com/photo-1511467687898-71892bde6df0?auto=format&fit=crop&w=800&q=80',
      categoryNames: ['Accessories']
    },
    {
      name: 'Noise-Canceling Headphones',
      description:
        'Over-ear headphones with active noise canceling and all-day comfort.',
      price: 249.99,
      stock: 30,
      imageUrl:
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
      categoryNames: ['Accessories', 'Electronics']
    },
    {
      name: 'Wireless Earbuds',
      description:
        'Compact earbuds with clear sound and a portable charging case.',
      price: 129.99,
      stock: 55,
      imageUrl:
        'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80',
      categoryNames: ['Accessories']
    },
    {
      name: '4K Webcam',
      description:
        'Sharp webcam for video calls, streaming, and online meetings.',
      price: 119.0,
      stock: 35,
      imageUrl:
        'https://images.unsplash.com/photo-1587826080692-f439cd0b70da?auto=format&fit=crop&w=800&q=80',
      categoryNames: ['Electronics', 'Accessories']
    },
    {
      name: 'USB-C Hub',
      description:
        '7-in-1 USB-C hub with HDMI, USB ports, and SD card reader.',
      price: 59.99,
      stock: 60,
      imageUrl:
        'https://images.unsplash.com/photo-1625948515291-69613efd103f?auto=format&fit=crop&w=800&q=80',
      categoryNames: ['Accessories']
    },
    {
      name: 'Portable SSD 1TB',
      description:
        'Fast external SSD for backups, media, and on-the-go storage.',
      price: 139.99,
      stock: 45,
      imageUrl:
        'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=800&q=80',
      categoryNames: ['Electronics', 'Accessories']
    }
  ];

  for (const productData of products) {
    const product = await prisma.product.create({
      data: {
        name: productData.name,
        description: productData.description,
        price: productData.price,
        stock: productData.stock,
        imageUrl: productData.imageUrl,
        categories: {
          create: productData.categoryNames.map((categoryName) => ({
            category: {
              connect: { id: categories[categoryName].id }
            }
          }))
        }
      }
    });

    console.log(`Created product: ${product.name}`);
  }

  // Admin user
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!';
  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail }
  });

  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        password: hashedPassword,
        name: 'Store Admin',
        role: 'admin'
      }
    });
    console.log(`Created admin user: ${adminEmail}`);
  } else {
    await prisma.user.update({
      where: { email: adminEmail },
      data: {
        password: hashedPassword,
        name: 'Store Admin',
        role: 'admin'
      }
    });
    console.log(`Updated admin user: ${adminEmail}`);
  }

  console.log('\nSeed completed successfully!');
  console.log(`Admin login: ${adminEmail} / ${adminPassword}`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
