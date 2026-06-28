import request from 'supertest';
import jwt from 'jsonwebtoken';
import createTestApp from './helpers/createTestApp';

const jwtKey = 'test-key';

type TestAppContext = Awaited<ReturnType<typeof createTestApp>>;
let context: TestAppContext;

type CurrencyPayload = {
    name?: string;
    ticker?: string;
    [key: string]: unknown;
};

beforeEach(async () => {
    context = await createTestApp(jwtKey);
});

afterEach(async () => {
    await context.close();
});

function authHeader(): string {
    const token = jwt.sign({ userId: 1 }, jwtKey);
    return `Bearer ${token}`;
}

async function createCurrency(app: TestAppContext['app'], data: CurrencyPayload) {
    return request(app).post('/currency').set('Authorization', authHeader()).send(data);
}

test('POST /currency creates item', async () => {
    const response = await createCurrency(context.app, {
        name: 'US Dollar',
        ticker: 'USD'
    });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
        id: 1,
        name: 'US Dollar',
        ticker: 'USD'
    });
});

test('POST /currency returns 400 for invalid item', async () => {
    const response = await createCurrency(context.app, { name: 'US Dollar' });

    expect(response.status).toBe(400);
});

test('POST /currency returns 400 for unexpected field', async () => {
    const response = await createCurrency(context.app, {
        name: 'US Dollar',
        ticker: 'USD',
        enabled: true
    });

    expect(response.status).toBe(400);
    expect(response.body.error.type).toBe('ValidationError');
});

test('GET /currency returns all items', async () => {
    await createCurrency(context.app, { name: 'US Dollar', ticker: 'USD' });
    await createCurrency(context.app, { name: 'Euro', ticker: 'EUR' });

    const response = await request(context.app)
        .get('/currency')
        .set('Authorization', authHeader());

    expect(response.status).toBe(200);
    expect(response.body).toEqual([
        { id: 1, name: 'US Dollar', ticker: 'USD' },
        { id: 2, name: 'Euro', ticker: 'EUR' }
    ]);
});

test('GET /currency returns 400 for unexpected query parameter', async () => {
    const response = await request(context.app)
        .get('/currency')
        .query({ page: '1' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(400);
    expect(response.body.error.type).toBe('ValidationError');
});

test('GET /currency/:id returns item by id', async () => {
    await createCurrency(context.app, { name: 'US Dollar', ticker: 'USD' });

    const response = await request(context.app)
        .get('/currency/1')
        .set('Authorization', authHeader());

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
        id: 1,
        name: 'US Dollar',
        ticker: 'USD'
    });
});

test('PUT /currency/:id updates item', async () => {
    await createCurrency(context.app, { name: 'US Dollar', ticker: 'USD' });

    const response = await request(context.app)
        .put('/currency/1')
        .set('Authorization', authHeader())
        .send({ name: 'Euro', ticker: 'EUR' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
        id: 1,
        name: 'Euro',
        ticker: 'EUR'
    });
});

test('PUT /currency/:id returns 404 when item does not exist', async () => {
    const response = await request(context.app)
        .put('/currency/999')
        .set('Authorization', authHeader())
        .send({ name: 'Euro', ticker: 'EUR' });

    expect(response.status).toBe(404);
});

test('DELETE /currency/:id deletes item', async () => {
    await createCurrency(context.app, { name: 'US Dollar', ticker: 'USD' });

    const deleteResponse = await request(context.app)
        .delete('/currency/1')
        .set('Authorization', authHeader());

    expect(deleteResponse.status).toBe(204);

    const getResponse = await request(context.app)
        .get('/currency/1')
        .set('Authorization', authHeader());

    expect(getResponse.status).toBe(404);
});

test('DELETE /currency/:id returns 404 when item does not exist', async () => {
    const response = await request(context.app)
        .delete('/currency/999')
        .set('Authorization', authHeader());

    expect(response.status).toBe(404);
});

test('unknown endpoint returns 404', async () => {
    const response = await request(context.app)
        .get('/unknown')
        .set('Authorization', authHeader());

    expect(response.status).toBe(404);
});

test('protected endpoint returns 403 for invalid token', async () => {
    const response = await request(context.app)
        .get('/status')
        .set('Authorization', 'Bearer invalid-token');

    expect(response.status).toBe(403);
});
