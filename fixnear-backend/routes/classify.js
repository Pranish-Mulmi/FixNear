const express = require('express');
const { classifyWithFallback } = require('../ml/naiveBayes');
const router = express.Router();

// POST /api/classify  Body: { description }  (Week 4: self-trained Naive Bayes only; Gemini is added in Week 5)
router.post('/', (req, res) => {
  const { description } = req.body || {};
  if (typeof description !== 'string' || !description.trim()) return res.status(400).json({ message: 'A problem description is required' });
  res.json(classifyWithFallback(description.trim()));
});
module.exports = router;
