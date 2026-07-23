#!/usr/bin/env node
/**
 * Ensure MongoDB collections exist and all schema indexes are created.
 * Run explicitly — do not rely on Mongoose creating indexes only at runtime.
 *
 * Usage (from repo root): npm run db:init
 */
const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const { connectDB, disconnectDB } = require('../../backend/src/config/db');
const User = require('../../backend/src/models/User');
const Ticket = require('../../backend/src/models/Ticket');
const Comment = require('../../backend/src/models/Comment');

const MODELS = [
  { name: 'users', model: User },
  { name: 'tickets', model: Ticket },
  { name: 'comments', model: Comment },
];

async function ensureCollection(model) {
  const collections = await model.db.listCollections({ name: model.collection.name }).toArray();
  if (collections.length === 0) {
    await model.createCollection();
    console.log(`[init] Created collection: ${model.collection.name}`);
  } else {
    console.log(`[init] Collection exists: ${model.collection.name}`);
  }
}

async function syncModelIndexes({ name, model }) {
  await ensureCollection(model);
  const result = await model.syncIndexes();
  const created = Object.keys(result).filter((key) => result[key] === 'create');
  const dropped = Object.keys(result).filter((key) => result[key] === 'drop');

  if (created.length > 0) {
    console.log(`[init] ${name}: created indexes — ${created.join(', ')}`);
  }
  if (dropped.length > 0) {
    console.log(`[init] ${name}: dropped indexes — ${dropped.join(', ')}`);
  }
  if (created.length === 0 && dropped.length === 0) {
    console.log(`[init] ${name}: indexes already in sync`);
  }

  const indexes = await model.collection.indexes();
  console.log(`[init] ${name}: ${indexes.length} index(es) total`);
  indexes.forEach((idx) => {
    console.log(`       - ${idx.name}: ${JSON.stringify(idx.key)}`);
  });
}

async function main() {
  console.log('[init] Starting database initialization...');
  await connectDB();

  for (const entry of MODELS) {
    await syncModelIndexes(entry);
  }

  console.log('[init] Database initialization complete.');
  await disconnectDB();
}

main().catch((err) => {
  console.error('[init] Unexpected error:', err);
  process.exit(1);
});
