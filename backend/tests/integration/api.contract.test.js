import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import app from '../../src/app.js';
import { errorHandler } from '../../src/middleware/errorHandler.js';

describe('API error contracts', () => {
  it('returns HTTP 400 and a JSON error for malformed JSON', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"name":"Incomplete JSON",');

    expect(response.status).toBe(400);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({ message: 'Invalid JSON payload.' });
  });

  it.each(['eventCode', '_id'])(
    'returns a generic conflict for an unhandled duplicate %s key',
    async field => {
      const privateValue = 'test-only-private-duplicate-value';
      const testApp = express();
      testApp.get('/duplicate', (req, res, next) => {
        next(new mongoose.mongo.MongoServerError({
          message: `E11000 duplicate key error collection: test-only.events index: ${field}_1 dup key: ${privateValue}`,
          code: 11000,
          keyPattern: { [field]: 1 },
          keyValue: { [field]: privateValue }
        }));
      });
      testApp.use(errorHandler);

      const response = await request(testApp).get('/duplicate');

      expect(response.status).toBe(409);
      expect(response.headers['content-type']).toMatch(/application\/json/);
      expect(response.body).toEqual({ message: expect.any(String) });
      expect(response.body.message.trim()).not.toBe('');
      expect(response.body.message).not.toMatch(/email|E11000|collection:|index:/i);
      expect(response.body.message).not.toContain(privateValue);
    }
  );
});
