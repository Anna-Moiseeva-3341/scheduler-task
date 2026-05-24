const request = require('supertest');
const jwt = require('jsonwebtoken');
const createApp = require('../src/app');

test('GET /status returns ok', async () => {
    const testKey = 'test-key';
    const app = createApp(testKey);

    const token = jwt.sign({ userId: 1 }, testKey);
    const response = await request(app)
        .get('/status')
        .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.text).toBe('ok');
});

test('GET /status returns 401 without token', async () => {
    const app = createApp('test-key');

    const response = await request(app).get('/status');
    expect(response.status).toBe(401);
});