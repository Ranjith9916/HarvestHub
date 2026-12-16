const express = require('express');
const { listMarketPrices, createMarketPrice } = require('../controllers/catalogController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { createMarketPriceSchema } = require('../validators/marketplaceValidator');

const router = express.Router();

router.get('/', listMarketPrices);
router.post(
  '/',
  protect,
  authorizeRoles('Farmer', 'Retailer/Wholesaler', 'Admin'),
  validateBody(createMarketPriceSchema),
  createMarketPrice
);

module.exports = router;
