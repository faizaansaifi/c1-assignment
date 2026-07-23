const mongoose = require('mongoose');

/**
 * Mask credentials in a MongoDB URI for safe logging.
 */
function maskUri(uri) {
  return uri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:***@');
}

/**
 * Connect to MongoDB using MONGODB_URI from the environment.
 * Exits the process with code 1 if the URI is missing or connection fails.
 */
async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    console.error('[db] MONGODB_URI is not set.');
    console.error('[db] Copy .env.example to .env and set MONGODB_URI.');
    process.exit(1);
  }

  try {
    await mongoose.connect(uri);
    const { host, port, name } = mongoose.connection;
    console.log(`[db] Connected to MongoDB (${host}:${port}/${name})`);
    return mongoose.connection;
  } catch (err) {
    console.error('[db] Failed to connect to MongoDB.');
    console.error(`[db] URI: ${maskUri(uri)}`);
    console.error(`[db] Error: ${err.message}`);
    if (err.code) {
      console.error(`[db] Code: ${err.code}`);
    }
    process.exit(1);
  }
}

/**
 * Gracefully disconnect from MongoDB.
 */
async function disconnectDB() {
  if (mongoose.connection.readyState === 0) {
    return;
  }
  await mongoose.disconnect();
  console.log('[db] Disconnected from MongoDB');
}

module.exports = { connectDB, disconnectDB, maskUri };
