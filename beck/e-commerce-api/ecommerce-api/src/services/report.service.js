const prisma = require('../lib/prisma');

const getBestSellers = async () => {
  const bestSellers = await prisma.$queryRaw`
    SELECT
      p.id,
      p.name,
      SUM(oi.quantity) AS "totalQuantitySold"
    FROM products p
    JOIN order_items oi
      ON p.id = oi.product_id
    JOIN orders o
      ON oi.order_id = o.id
    WHERE o.status = 'delivered'
    GROUP BY
      p.id,
      p.name
    ORDER BY
      "totalQuantitySold" DESC
    LIMIT 10;
  `;

  return bestSellers;
};

module.exports = {
  getBestSellers
};