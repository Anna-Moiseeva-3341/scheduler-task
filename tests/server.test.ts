import request from 'supertest';
import jwt from 'jsonwebtoken';
import createTestApp from './helpers/createTestApp';

type TestAppContext = Awaited<ReturnType<typeof createTestApp>>;
const testKey = 'test-key';
let context: TestAppContext;

beforeEach(async () => {
    context = await createTestApp(testKey);
});

afterEach(async () => {
    await context.close();
});

test('GET /status returns ok', async () => {
    const token = jwt.sign({ userId: 1 }, testKey);
    const response = await request(context.app)
        .get('/status')
        .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.text).toBe('ok');
});

test('GET /status returns 401 without token', async () => {
    const response = await request(context.app).get('/status');
    expect(response.status).toBe(401);
});

test('GET /status returns 400 for unexpected query parameter', async () => {
    const token = jwt.sign({ userId: 1 }, testKey);
    const response = await request(context.app)
        .get('/status')
        .query({ verbose: 'true' })
        .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(400);
});
