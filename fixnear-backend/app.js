// Express app only — no DB connection, no listen(). server.js boots it; tests import it.
const express = require('express');
const cors = require('cors');
const { createRateLimiter } = require('./middleware/rateLimit');

const app = express();
app.set('trust proxy', 1); // behind Render's proxy: use the real client IP for rate limiting

const origins = (process.env.CORS_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors(origins.length && !origins.includes('*') ? { origin: origins } : undefined));
// Only the payment-QR upload gets a bigger body limit (600 KB image as base64 ~ 800 KB); must precede the global parser.
app.use('/api/providers/me/payment-qr', express.json({ limit: '1mb' }));
app.use(express.json({ limit: '100kb' }));

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, max: Number(process.env.RATE_LIMIT_AUTH_MAX) || 50,
  message: 'Too many attempts, please try again in a few minutes.'
});
const classifyLimiter = createRateLimiter({
  windowMs: 60 * 1000, max: Number(process.env.RATE_LIMIT_CLASSIFY_MAX) || 30,
  message: 'Too many classification requests, slow down.'
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/providers', require('./routes/providers'));
app.use('/api/requests', require('./routes/requests'));
app.use('/api/classify', classifyLimiter, require('./routes/classify'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/bills', require('./routes/bills'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/admin', require('./routes/admin'));

app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

// Central error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON body' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request body too large' });
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid id' });
  if (err.name === 'ValidationError') return res.status(400).json({ message: err.message });
  console.error(err);
  res.status(err.status && err.status < 500 ? err.status : 500).json({ message: err.status && err.status < 500 ? err.message : 'Unexpected server error' });
});

module.exports = app;
