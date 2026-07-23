const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const app = require('./app');
const { connectDB } = require('./config/db');

const PORT = Number(process.env.PORT) || 3001;

async function start() {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`[server] API listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('[server] Failed to start:', err.message);
  process.exit(1);
});
