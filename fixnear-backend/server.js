require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { backfillTickets } = require('./services/tickets');
const { startWorker, stopWorker } = require('./services/jobQueue');

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => backfillTickets())
  .then(() => {
    startWorker();
    const server = app.listen(PORT, () => console.log(`FixNear API listening on port ${PORT}`));
    const shutdown = () => { stopWorker(); server.close(() => process.exit(0)); };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  })
  .catch(err => {
    console.error('Failed to start:', err.message);
    process.exit(1);
  });
