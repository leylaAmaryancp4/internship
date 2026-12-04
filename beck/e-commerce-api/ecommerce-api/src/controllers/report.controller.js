const catchAsync = require('../utils/catchAsync');
const reportService = require('../services/report.service');

const getBestSellers = catchAsync(async (req, res) => {
  const bestSellers = await reportService.getBestSellers();
  const result = bestSellers.map((product)=>({
    ...product,
    totalQuantitySold:Number(product.totalQuantitySold)
  }))

  res.status(200).json(result);
});

module.exports = {
  getBestSellers
};