import createBlockchainService from '../src/services/blockchainService';
import errors from '../src/errors/errors';

const { ValidationError } = errors;

const bitcoinClient = {
    getHeight: jest.fn<Promise<number>,[]>().mockResolvedValue(848000),
    getBalance: jest.fn()
};

const service = createBlockchainService({ BTC: bitcoinClient });

test('getHeight returns height for supported currency', async () => {
    await expect(service.getHeight('btc')).resolves.toEqual({
        currency: 'BTC',
        height: 848000,
        updatedAt: expect.any(String)
    });
    expect(bitcoinClient.getHeight).toHaveBeenCalledTimes(1);
});

test('getHeight rejects unsupported currency', async () => {
    await expect(service.getHeight('ETH')).rejects.toBeInstanceOf(ValidationError);
});