import createBitcoinClient from '../src/services/blockchainClients/bitcoinClient';
import errors from '../src/errors/errors';

const { ExternalServiceError } = errors;

type MockFetch = jest.Mock<Promise<Response>, Parameters<typeof fetch>>;

function okJson(data: unknown): Response {
    return {
        ok: true,
        json: jest.fn<Promise<unknown>, []>().mockResolvedValue(data)
    } as unknown as Response;
}

function okText(data: string): Response {
    return {
        ok: true,
        text: jest.fn<Promise<string>, []>().mockResolvedValue(data)
    } as unknown as Response;
}

function errorResponse(status: number): Response {
    return {
        ok: false,
        status,
        text: jest.fn<Promise<string>, []>(),
        json: jest.fn<Promise<unknown>, []>()
    } as unknown as Response;
}

function createFetchClient(response: Response): MockFetch {
    return jest.fn<Promise<Response>, Parameters<typeof fetch>>().mockResolvedValue(response);
}

test('getHeight returns parsed Bitcoin height', async () => {
    const fetchClient = createFetchClient(okText('848000'));
    const client = createBitcoinClient(fetchClient, 'https://bitcoin.test/api', {
        timeoutMs: 1000
    });

    await expect(client.getHeight()).resolves.toBe(848000);
    expect(fetchClient).toHaveBeenCalledWith('https://bitcoin.test/api/blocks/tip/height', {
        signal: expect.any(AbortSignal)
    });
});

test('getHeight throws ExternalServiceError for failed response', async () => {
    const fetchClient = createFetchClient(errorResponse(503));
    const client = createBitcoinClient(fetchClient, 'https://bitcoin.test/api', {
        retries: 0
    });

    await expect(client.getHeight()).rejects.toBeInstanceOf(ExternalServiceError);
});

test('getBalance returns parsed Bitcoin address balance', async () => {
    const fetchClient = createFetchClient(okJson({
        address: 'bc1qtest',
        chain_stats: {
            tx_count: 2,
            funded_txo_count: 2,
            funded_txo_sum: 10000,
            spent_txo_count: 1,
            spent_txo_sum: 3000
        },
        mempool_stats: {
            tx_count: 1,
            funded_txo_count: 1,
            funded_txo_sum: 2000,
            spent_txo_count: 0,
            spent_txo_sum: 0
        }
    }));
    const client = createBitcoinClient(fetchClient, 'https://bitcoin.test/api', {
        timeoutMs: 1000
    });

    await expect(client.getBalance('bc1qtest')).resolves.toEqual({
        confirmedSats: 7000,
        mempoolSats: 2000,
        totalSats: 9000
    });
    expect(fetchClient).toHaveBeenCalledWith('https://bitcoin.test/api/address/bc1qtest', {
        signal: expect.any(AbortSignal)
    });
});

test('getBalance throws ExternalServiceError for failed response', async () => {
    const fetchClient = createFetchClient(errorResponse(503));
    const client = createBitcoinClient(fetchClient, 'https://bitcoin.test/api', {
        retries: 0
    });

    await expect(client.getBalance('bc1qtest')).rejects.toBeInstanceOf(ExternalServiceError);
});