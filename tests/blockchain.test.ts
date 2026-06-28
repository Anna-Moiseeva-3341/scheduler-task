import request from 'supertest';
import jwt from 'jsonwebtoken';
import createTestApp from './helpers/createTestApp';
import createBlockchainService from '../src/services/blockchainService';
import type { BlockchainService } from '../src/types/services';

const jwtKey = 'test-key';
type TestAppContext = Awaited<ReturnType<typeof createTestApp>>;

let context: TestAppContext;

function createMockBlockchainService(): BlockchainService {
    return createBlockchainService({
        BTC: {
            getHeight: jest.fn<Promise<number>, []>().mockResolvedValue(848000),
            getBalance: jest.fn().mockResolvedValue({
                confirmedSats: 7000,
                mempoolSats: 2000,
                totalSats: 9000
            })
        }
    });
}

beforeEach(async () => {
    context = await createTestApp(jwtKey, {
        blockchainService: createMockBlockchainService()
    });
});

afterEach(async () => {
    await context.close();
});

function authHeader(): string {
    const token = jwt.sign({ userId: 1 }, jwtKey);
    return `Bearer ${token}`;
}

test('GET /blockchain/BTC/height returns current height', async () => {
    const response = await request(context.app)
        .get('/blockchain/BTC/height')
        .set('Authorization', authHeader());

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
        currency: 'BTC',
        height: 848000,
        updatedAt: expect.any(String)
    });
});

test('GET /blockchain/BTC/height returns 400 for unexpected query parameter', async () => {
    const response = await request(context.app)
        .get('/blockchain/BTC/height')
        .query({ verbose: 'true' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(400);
});

test('GET /blockchain/BTC/address/:address/balance returns current balance', async () => {
    const response = await request(context.app)
        .get('/blockchain/BTC/address/bc1qtest/balance')
        .set('Authorization', authHeader());

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
        currency: 'BTC',
        address: 'bc1qtest',
        confirmedSats: 7000,
        mempoolSats: 2000,
        totalSats: 9000,
        updatedAt: expect.any(String)
    });
});

test('GET /blockchain/:currency/address/:address/balance returns 400 for unsupported currency', async () => {
    const response = await request(context.app)
        .get('/blockchain/ETH/address/0xtest/balance')
        .set('Authorization', authHeader());

    expect(response.status).toBe(400);
    expect(response.body.error.type).toBe('ValidationError');
});
