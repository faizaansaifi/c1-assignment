const express = require('express');
const cors = require('cors');
const usersRouter = require('./routes/users');
const ticketsRouter = require('./routes/tickets');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(
  cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  })
);

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/users', usersRouter);
app.use('/api/tickets', ticketsRouter);

app.use((_req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Route not found',
    },
  });
});

app.use(errorHandler);

module.exports = app;
