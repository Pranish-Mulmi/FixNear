const express = require('express');
const { CATEGORIES } = require('../config/categories');

const router = express.Router();

// GET /api/categories
router.get('/', (req, res) => {
  res.json(CATEGORIES);
});

module.exports = router;
