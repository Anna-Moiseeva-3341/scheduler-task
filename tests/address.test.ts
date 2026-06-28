import request from 'supertest';
import jwt from 'jsonwebtoken';
import createTestApp from './helpers/createTestApp';

const jwtKey = 'test-key';

type TestAppContext = Awaited<ReturnType<typeof createTestApp>>;
let context: TestAppContext;

type AddressPayload = {
    currencyId?: number;
    name?: string;
    address?: string;
    [key: string]: unknown;
};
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

async function createCurrency(app: TestAppContext['app'], data: CurrencyPayload = { name: 'Bitcoin', ticker: 'BTC' }) {
    return request(app)
        .post('/currency')
        .set('Authorization', authHeader())
        .send(data);
}

async function createAddress(app: TestAppContext['app'], data: AddressPayload) {
    return request(app)
        .post('/address')
        .set('Authorization', authHeader())
        .send(data);
}

test('POST /address creates item', async () => {
    await createCurrency(context.app);

    const response = await createAddress(context.app, {
        currencyId: 1,
        name: 'Main wallet',
        address: 'bc1qmainaddress'
    });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
        id: 1,
        currencyId: 1,
        name: 'Main wallet',
        address: 'bc1qmainaddress',
        createdAt: expect.any(String),
        updatedAt: expect.any(String)
    });
});

test('POST /address returns 400 for invalid item', async () => {
    await createCurrency(context.app);

    const response = await createAddress(context.app, {
        currencyId: 1,
        name: 'Main wallet'
    });

    expect(response.status).toBe(400);
});

test('POST /address returns 404 when currency does not exist', async () => {
    const response = await createAddress(context.app, {
        currencyId: 99,
        name: 'Main wallet',
        address: 'bc1qmainaddress'
    });

    expect(response.status).toBe(404);
});

test('POST /address returns 409 for duplicate address in same currency', async () => {
    await createCurrency(context.app);
    await createAddress(context.app, {
        currencyId: 1,
        name: 'Main wallet',
        address: 'bc1qmainaddress'
    });

    const response = await createAddress(context.app, {
        currencyId: 1,
        name: 'Second wallet',
        address: 'bc1qmainaddress'
    });

    expect(response.status).toBe(409);
});

test('GET /address returns all items', async () => {
    await createCurrency(context.app);
    await createAddress(context.app, {
        currencyId: 1,
        name: 'Main wallet',
        address: 'bc1qmainaddress'
    });
    await createAddress(context.app, {
        currencyId: 1,
        name: 'Savings wallet',
        address: 'bc1qsavingsaddress'
    });

    const response = await request(context.app)
        .get('/address')
        .set('Authorization', authHeader());

    expect(response.status).toBe(200);
    expect(response.body).toEqual([
        {
            id: 1,
            currencyId: 1,
            name: 'Main wallet',
            address: 'bc1qmainaddress',
            createdAt: expect.any(String),
            updatedAt: expect.any(String)
        },
        {
            id: 2,
            currencyId: 1,
            name: 'Savings wallet',
            address: 'bc1qsavingsaddress',
            createdAt: expect.any(String),
            updatedAt: expect.any(String)
        }
    ]);
});

test('GET /address returns 400 for unexpected query parameter', async () => {
    const response = await request(context.app)
        .get('/address')
        .query({ page: '1' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(400);
    expect(response.body.error.type).toBe('ValidationError');
});

test('GET /address/:id returns item by id', async () => {
    await createCurrency(context.app);
    await createAddress(context.app, {
        currencyId: 1,
        name: 'Main wallet',
        address: 'bc1qmainaddress'
    });

    const response = await request(context.app)
        .get('/address/1')
        .set('Authorization', authHeader());

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
        id: 1,
        currencyId: 1,
        name: 'Main wallet',
        address: 'bc1qmainaddress',
        createdAt: expect.any(String),
        updatedAt: expect.any(String)
    });
});

test('PUT /address/:id updates item', async () => {
    await createCurrency(context.app);
    await createAddress(context.app, {
        currencyId: 1,
        name: 'Main wallet',
        address: 'bc1qmainaddress'
    });

    const response = await request(context.app)
        .put('/address/1')
        .set('Authorization', authHeader())
        .send({
            currencyId: 1,
            name: 'Updated wallet',
            address: 'bc1qupdatedaddress'
        });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
        id: 1,
        currencyId: 1,
        name: 'Updated wallet',
        address: 'bc1qupdatedaddress',
        createdAt: expect.any(String),
        updatedAt: expect.any(String)
    });
});

test('PUT /address/:id returns 404 when item does not exist', async () => {
    await createCurrency(context.app);

    const response = await request(context.app)
        .put('/address/999')
        .set('Authorization', authHeader())
        .send({
            currencyId: 1,
            name: 'Updated wallet',
            address: 'bc1qupdatedaddress'
        });

    expect(response.status).toBe(404);
});

test('DELETE /address/:id deletes item', async () => {
    await createCurrency(context.app);
    await createAddress(context.app, {
        currencyId: 1,
        name: 'Main wallet',
        address: 'bc1qmainaddress'
    });

    const deleteResponse = await request(context.app)
        .delete('/address/1')
        .set('Authorization', authHeader());

    expect(deleteResponse.status).toBe(204);

    const getResponse = await request(context.app)
        .get('/address/1')
        .set('Authorization', authHeader());

    expect(getResponse.status).toBe(404);
});

test('DELETE /address/:id returns 404 when item does not exist', async () => {
    const response = await request(context.app)
        .delete('/address/999')
        .set('Authorization', authHeader());

    expect(response.status).toBe(404);
});
