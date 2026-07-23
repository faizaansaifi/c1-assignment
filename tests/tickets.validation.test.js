const request = require('supertest');
const app = require('../backend/src/app');
const { createTestUser } = require('./helpers');

describe('POST /api/tickets validation', () => {
  test('returns 400 VALIDATION_ERROR when title is missing', async () => {
    const user = await createTestUser();

    const response = await request(app).post('/api/tickets').send({
      description: 'Missing title',
      priority: 'Medium',
      createdBy: user.id,
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.message).toBe('Validation failed');
    expect(response.body.error.details).toHaveProperty('title');
    expect(response.body.error.details.title.length).toBeGreaterThan(0);
  });

  test('returns 400 VALIDATION_ERROR when priority is invalid', async () => {
    const user = await createTestUser();

    const response = await request(app).post('/api/tickets').send({
      title: 'Bad priority ticket',
      description: 'Priority is not in the enum',
      priority: 'Urgent',
      createdBy: user.id,
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details.priority).toEqual(
      expect.arrayContaining([expect.stringMatching(/priority/i)])
    );
  });

  test('returns 400 INVALID_USER when createdBy does not exist', async () => {
    const response = await request(app).post('/api/tickets').send({
      title: 'Orphan ticket',
      description: 'No real creator',
      priority: 'Low',
      createdBy: '507f1f77bcf86cd799439011',
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_USER');
    expect(response.body.error.message).toBe('User not found for createdBy');
    expect(response.body.error.details.createdBy).toEqual([
      'User not found for createdBy',
    ]);
  });
});
