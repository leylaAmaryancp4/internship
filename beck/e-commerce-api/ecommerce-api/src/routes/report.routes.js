const express = require('express');

const router = express.Router();

const {
  getBestSellers
} = require('../controllers/report.controller');

const requireAuth = require('../middlewares/auth');
const adminOnly = require('../middlewares/adminOnly');

router.get(
  '/best-sellers',
  requireAuth,
  adminOnly,
  getBestSellers
);

module.exports = router;