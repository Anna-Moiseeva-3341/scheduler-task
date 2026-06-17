const request = require('supertest');
const jwt = require('jsonwebtoken');

const createTestApp = require('./helpers/createTestApp');

test('GET /status returns ok', async () => {
    const testKey = 'test-key';
    const context = await createTestApp(testKey);

    const token = jwt.sign({ userId: 1 }, testKey);
    const response = await request(context.app)
        .get('/status')
        .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.text).toBe('ok');

    await context.close();
});

test('GET /status returns 401 without token', async () => {
    const testKey = 'test-key';
    const context = await createTestApp(testKey);

    const response = await request(context.app).get('/status');
    expect(response.status).toBe(401);

    await context.close();
});

test('GET /status returns 400 for unexpected query parameter', async () => {
    const testKey = 'test-key';
    const context = await createTestApp(testKey);

    const token = jwt.sign({ userId: 1 }, testKey);
    const response = await request(context.app)
        .get('/status')
        .query({ verbose: 'true' })
        .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(400);

    await context.close();
});
