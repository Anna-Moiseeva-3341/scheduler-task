const { ValidationError } = require('../errors/errors');
const { normalizeTicker } = require('../validation/common');

function createBlockchainService(clients) {
    function getClient(currency) {
        const ticker = normalizeTicker(currency, 'currency');
        const client = clients[ticker];

        if (!client) {
            throw new ValidationError('Unsupported blockchain currency', ticker);
        }

        return { ticker, client };
    }

    return {
        async getHeight(currency) {
            const { ticker, client } = getClient(currency);

            const height = await client.getHeight();

            return {
                currency: ticker,
                height,
                updatedAt: new Date().toISOString()
            };
        },

        async getBalance(currency, address) {
            const { ticker, client } = getClient(currency);

            if (typeof address !== 'string' || address.trim() === '') {
                throw new ValidationError('Address can not be empty');
            }

            const normalizedAddress = address.trim();
            const balance = await client.getBalance(normalizedAddress);

            return {
                currency: ticker,
                address: normalizedAddress,
                confirmedSats: balance.confirmedSats,
                mempoolSats: balance.mempoolSats,
                totalSats: balance.totalSats,
                updatedAt: new Date().toISOString()
            };
        }
    };
}

module.exports = createBlockchainService;
