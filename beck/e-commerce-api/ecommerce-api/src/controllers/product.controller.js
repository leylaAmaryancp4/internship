const {
  NotFoundError,
  BadRequestError
} = require('../utils/errors');

const catchAsync = require('../utils/catchAsync');
const uploadToCloudinary = require('../utils/uploadToCloudinary');

const productService = require('../services/product.service');

const normalizeCategoryIds = (categoryIds) => {
  if (categoryIds === undefined || categoryIds === null || categoryIds === '') {
    return undefined;
  }

  const ids = Array.isArray(categoryIds)
    ? categoryIds
    : [categoryIds];

  return ids.map((id) => Number(id));
};


// GET /api/products
// Optional: ?category=Electronics
// Optional: ?search=laptop
const getProducts = catchAsync(async (req, res) => {
  const {
    category,
    search,
    page = '1',
    pageSize = '10'
  } = req.query;

  const pageNumber = Number(page);
  const pageSizeNumber = Number(pageSize);

  if (
    !Number.isInteger(pageNumber) ||
    pageNumber < 1
  ) {
    throw new BadRequestError(
      'page must be a positive integer'
    );
  }

  if (
    !Number.isInteger(pageSizeNumber) ||
    pageSizeNumber < 1
  ) {
    throw new BadRequestError(
      'pageSize must be a positive integer'
    );
  }

  const result = await productService.getProducts({
    category,
    search,
    page: pageNumber,
    pageSize: pageSizeNumber
  });

  res.status(200).json(result);
});


// GET /api/products/:id
const getProductById = catchAsync(async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id)) {
    throw new BadRequestError('Invalid product ID');
  }

  const product = await productService.getProductById(id);

  if (!product) {
    throw new NotFoundError('Product not found');
  }

  res.status(200).json(product);
});


// POST /api/products
// Admin only
const createProduct = catchAsync(async (req, res) => {
  const {
    name,
    description,
    price,
    stock,
    categoryIds
  } = req.body;

  if (!name || price === undefined) {
    throw new BadRequestError(
      'Name and price are required'
    );
  }

  const normalizedCategoryIds =
    normalizeCategoryIds(categoryIds);

  if (
    categoryIds !== undefined &&
    categoryIds !== null &&
    categoryIds !== '' &&
    (!normalizedCategoryIds ||
      normalizedCategoryIds.some(
        (id) => !Number.isInteger(id)
      ))
  ) {
    throw new BadRequestError(
      'categoryIds must be an array of integers'
    );
  }

  let imageUrl = null;

  if (req.file) {
    const result = await uploadToCloudinary(
      req.file.buffer
    );

    imageUrl = result.secure_url;
  }

  const product = await productService.createProduct({
    name,
    description,
    price,
    stock,
    categoryIds: normalizedCategoryIds,
    imageUrl
  });

  res.status(201).json(product);
});


// PUT /api/products/:id
// Admin only
const updateProduct = catchAsync(async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id)) {
    throw new BadRequestError('Invalid product ID');
  }

  const {
    name,
    description,
    price,
    stock,
    categoryIds
  } = req.body;

  const normalizedCategoryIds =
    normalizeCategoryIds(categoryIds);

  if (
    categoryIds !== undefined &&
    categoryIds !== null &&
    categoryIds !== '' &&
    (!normalizedCategoryIds ||
      normalizedCategoryIds.some(
        (id) => !Number.isInteger(id)
      ))
  ) {
    throw new BadRequestError(
      'categoryIds must be an array of integers'
    );
  }

  const existingProduct =
    await productService.getProductById(id);

  if (!existingProduct) {
    throw new NotFoundError('Product not found');
  }

  let imageUrl;

  if (req.file) {
    const result = await uploadToCloudinary(
      req.file.buffer
    );

    imageUrl = result.secure_url;
  }

  const product = await productService.updateProduct(id, {
    name,
    description,
    price,
    stock,
    categoryIds: normalizedCategoryIds,
    ...(imageUrl !== undefined && { imageUrl })
  });

  res.status(200).json(product);
});


// DELETE /api/products/:id
// Admin only
const deleteProduct = catchAsync(async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id)) {
    throw new BadRequestError('Invalid product ID');
  }

  const existingProduct =
    await productService.getProductById(id);

  if (!existingProduct) {
    throw new NotFoundError('Product not found');
  }

  await productService.deleteProduct(id);

  res.status(200).json({
    message: 'Product deleted successfully'
  });
});


module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
};