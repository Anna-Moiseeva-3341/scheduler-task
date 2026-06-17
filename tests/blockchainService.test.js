const createBlockchainService = require('../src/services/blockchainService');
const { ValidationError } = require('../src/errors/errors');

test('getHeight returns height for supported currency', async () => {
    const bitcoinClient = {
        getHeight: jest.fn().mockResolvedValue(848000)
    };
    const service = createBlockchainService({ BTC: bitcoinClient });

    await expect(service.getHeight('btc')).resolves.toEqual({
        currency: 'BTC',
        height: 848000,
        updatedAt: expect.any(String)
    });
    expect(bitcoinClient.getHeight).toHaveBeenCalledTimes(1);
});

test('getHeight rejects unsupported currency', async () => {
    const service = createBlockchainService({ BTC: { getHeight: jest.fn() } });

    await expect(service.getHeight('ETH')).rejects.toBeInstanceOf(ValidationError);
});
