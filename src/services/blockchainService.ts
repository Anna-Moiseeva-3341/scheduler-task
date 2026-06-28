import errors = require('../errors/errors');
import validation = require('../validation/common');

const { ValidationError } = errors;
const { normalizeTicker } = validation;

interface BlockchainClient {
    getHeight(): Promise<number>;
    getBalance(address: string): Promise<{
        confirmedSats: number;
        mempoolSats: number;
        totalSats: number;
    }>;
}

type BlockchainClients = Record<string, BlockchainClient>;

function createBlockchainService(clients: BlockchainClients) {
    function getClient(currency: unknown): { ticker: string; client: BlockchainClient } {
        const ticker = normalizeTicker(currency, 'currency');
        const client = clients[ticker];

        if (!client) {
            throw new ValidationError('Unsupported blockchain currency', ticker);
        }

        return { ticker, client };
    }

    return {
        async getHeight(currency: unknown) {
            const { ticker, client } = getClient(currency);

            const height = await client.getHeight();

            return {
                currency: ticker,
                height,
                updatedAt: new Date().toISOString()
            };
        },

        async getBalance(currency: unknown, address: string) {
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

export = createBlockchainService;