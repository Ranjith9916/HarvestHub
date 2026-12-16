const express = require('express');
const { mongoose } = require('../../../database/config/db');

const router = express.Router();

const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

router.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'HarvestHub API',
    tagline: 'From Farm to Market, Everything in One Place.',
    dbState: DB_STATES[mongoose.connection.readyState] || 'unknown',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
