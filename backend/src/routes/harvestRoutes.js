const express = require('express');
const {
  listHarvests,
  getHarvestById,
  createHarvest,
  toggleHarvestAvailability,
  reserveHarvest,
  updateReservationStatus,
} = require('../controllers/harvestController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const {
  createHarvestSchema,
  reserveHarvestSchema,
  updateReservationStatusSchema,
} = require('../validators/marketplaceValidator');

const router = express.Router();

router.get('/', listHarvests);
router.get('/:id', getHarvestById);
router.post(
  '/',
  protect,
  authorizeRoles('Farmer', 'Admin'),
  validateBody(createHarvestSchema),
  createHarvest
);
router.patch(
  '/:id/availability',
  protect,
  authorizeRoles('Farmer', 'Admin'),
  toggleHarvestAvailability
);
router.post('/:id/reserve', protect, validateBody(reserveHarvestSchema), reserveHarvest);
router.patch(
  '/:id/reservations/:reservationId',
  protect,
  authorizeRoles('Farmer', 'Admin'),
  validateBody(updateReservationStatusSchema),
  updateReservationStatus
);

module.exports = router;
