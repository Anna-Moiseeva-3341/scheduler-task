const request = require('supertest');
const jwt = require('jsonwebtoken');
const createApp = require('../src/app');
const createCurrencyStore = require('../src/repositories/currencyStore');

const jwtKey = 'test-key';

function authHeader() {
    const token = jwt.sign({ userId: 1 }, jwtKey);
    return `Bearer ${token}`;
}

function createTestApp() {
    return createApp(jwtKey, { currencyStore: createCurrencyStore() });
}

async function createCurrency(app, data) {
    return request(app)
        .post('/currency')
        .set('Authorization', authHeader())
        .send(data);
}

test('POST /currency creates item', async () => {
    const app = createTestApp();

    const response = await createCurrency(app, {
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

test('GET /currency returns all items', async () => {
    const app = createTestApp();

    await createCurrency(app, { name: 'US Dollar', ticker: 'USD' });
    await createCurrency(app, { name: 'Euro', ticker: 'EUR' });

    const response = await request(app)
        .get('/currency')
        .set('Authorization', authHeader());

    expect(response.status).toBe(200);
    expect(response.body).toEqual([
        { id: 1, name: 'US Dollar', ticker: 'USD' },
        { id: 2, name: 'Euro', ticker: 'EUR' }
    ]);
});

test('GET /currency/:id returns item by id', async () => {
    const app = createTestApp();

    await createCurrency(app, { name: 'US Dollar', ticker: 'USD' });

    const response = await request(app)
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
    const app = createTestApp();

    await createCurrency(app, { name: 'US Dollar', ticker: 'USD' });

    const response = await request(app)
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

test('DELETE /currency/:id deletes item', async () => {
    const app = createTestApp();

    await createCurrency(app, { name: 'US Dollar', ticker: 'USD' });

    const deleteResponse = await request(app)
        .delete('/currency/1')
        .set('Authorization', authHeader());

    expect(deleteResponse.status).toBe(204);

    const getResponse = await request(app)
        .get('/currency/1')
        .set('Authorization', authHeader());

    expect(getResponse.status).toBe(404);
});

test('POST /currency returns 400 for invalid item', async () => {
    const app = createTestApp();

    const response = await createCurrency(app, { name: 'US Dollar' });

    expect(response.status).toBe(400);
});