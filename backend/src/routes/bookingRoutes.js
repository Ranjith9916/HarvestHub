const express = require('express');
const {
  listBookings,
  createBooking,
  updateBookingStatus,
} = require('../controllers/serviceController');
const { protect } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const {
  createBookingSchema,
  updateBookingStatusSchema,
} = require('../validators/marketplaceValidator');

const router = express.Router();

router.use(protect);

router.get('/', listBookings);
router.post('/', validateBody(createBookingSchema), createBooking);
router.patch('/:id/status', validateBody(updateBookingStatusSchema), updateBookingStatus);

module.exports = router;
