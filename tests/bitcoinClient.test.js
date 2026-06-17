const createBitcoinClient = require('../src/services/blockchainClients/bitcoinClient');
const { ExternalServiceError } = require('../src/errors/errors');

function okJson(data) {
    return {
        ok: true,
        json: jest.fn().mockResolvedValue(data)
    };
}

function okText(data) {
    return {
        ok: true,
        text: jest.fn().mockResolvedValue(data)
    };
}

test('getHeight returns parsed Bitcoin height', async () => {
    const fetchClient = jest.fn().mockResolvedValue(okText('848000'));
    const client = createBitcoinClient(fetchClient, 'https://bitcoin.test/api', {
        timeoutMs: 1000
    });

    await expect(client.getHeight()).resolves.toBe(848000);
    expect(fetchClient).toHaveBeenCalledWith('https://bitcoin.test/api/blocks/tip/height', {
        signal: expect.any(AbortSignal)
    });
});

test('getHeight throws ExternalServiceError for failed response', async () => {
    const fetchClient = jest.fn().mockResolvedValue({
        ok: false,
        status: 503,
        text: jest.fn()
    });
    const client = createBitcoinClient(fetchClient, 'https://bitcoin.test/api', {
        retries: 0
    });

    await expect(client.getHeight()).rejects.toBeInstanceOf(ExternalServiceError);
});

test('getBalance returns parsed Bitcoin address balance', async () => {
    const fetchClient = jest.fn().mockResolvedValue(okJson({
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
    const fetchClient = jest.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: jest.fn()
    });
    const client = createBitcoinClient(fetchClient, 'https://bitcoin.test/api', {
        retries: 0
    });

    await expect(client.getBalance('bc1qtest')).rejects.toBeInstanceOf(ExternalServiceError);
});