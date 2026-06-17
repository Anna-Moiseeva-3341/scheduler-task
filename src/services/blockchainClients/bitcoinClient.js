const { ConfigurationError, ExternalServiceError } = require('../../errors/errors');

const DEFAULT_TIMEOUT_MS = 3000;
const DEFAULT_RETRIES = 2;
const DEFAULT_RETRY_DELAY_MS = 100;

function buildUrl(baseUrl, pathname) {
    const normalizedBaseUrl = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    return new URL(pathname, normalizedBaseUrl).toString();
}

function parseHeight(rawHeight) {
    const height = Number(rawHeight);

    if (!Number.isInteger(height) || height <= 0) {
        throw new ExternalServiceError('Invalid Bitcoin height response');
    }

    return height;
}

function readSum(stats, fieldName) {
    const value = stats[fieldName];

    if (!Number.isSafeInteger(value) || value < 0) {
        throw new ExternalServiceError('Invalid Bitcoin address response');
    }
    
    return value;
}

function parseBalance(data) {
    if (!data || typeof data !== 'object' || !data.chain_stats ||
        typeof data.chain_stats !== 'object' || !data.mempool_stats ||
        typeof data.mempool_stats !== 'object'
    ) {
        throw new ExternalServiceError('Invalid Bitcoin address response');
    }

    const confirmedSats = readSum(data.chain_stats, 'funded_txo_sum') - readSum(data.chain_stats, 'spent_txo_sum');
    const mempoolSats = readSum(data.mempool_stats, 'funded_txo_sum') - readSum(data.mempool_stats, 'spent_txo_sum');

    return {
        confirmedSats,
        mempoolSats,
        totalSats: confirmedSats + mempoolSats
    };
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(fetchClient, url, options) {
    for (let attempt = 0; attempt <= options.retries; attempt += 1) {
        try {
            const response = await fetchClient(url, {
                signal: AbortSignal.timeout(options.timeoutMs)
            });

            if (!response.ok) {
                if (attempt < options.retries) {
                    await sleep(options.retryDelayMs);
                    continue;
                }

                throw new ExternalServiceError(`Bitcoin API request failed with status ${response.status}`);
            }

            return response;
        } catch (err) {
            if (err instanceof ExternalServiceError) {
                if (attempt < options.retries) {
                    await sleep(options.retryDelayMs);
                    continue;
                }

                throw err;
            }

            if (attempt < options.retries) {
                await sleep(options.retryDelayMs);
                continue;
            }

            throw new ExternalServiceError('Bitcoin API request failed');
        }
    }

    throw new ExternalServiceError('Bitcoin API request failed');
}

function createBitcoinClient(fetchClient, baseUrl, dependencies = {}) {
    if (typeof fetchClient !== 'function') {
        throw new ConfigurationError('Fetch client is not available');
    }

    const requestOptions = {
        timeoutMs: dependencies.timeoutMs ?? DEFAULT_TIMEOUT_MS,
        retries: dependencies.retries ?? DEFAULT_RETRIES,
        retryDelayMs: dependencies.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS
    };

    return {
        async getHeight() {
            try {
                const response = await fetchWithRetry(fetchClient, buildUrl(baseUrl, 'blocks/tip/height'), requestOptions);
                return parseHeight(await response.text());
            } catch (err) {
                if (err instanceof ConfigurationError || err instanceof ExternalServiceError) {
                    throw err;
                }

                throw new ExternalServiceError('Bitcoin API request failed');
            }
        },

        async getBalance(address) {
            try {
                const response = await fetchWithRetry(fetchClient, buildUrl(baseUrl, `address/${encodeURIComponent(address)}`), requestOptions);
                return parseBalance(await response.json());
            } catch (err) {
                if (err instanceof ConfigurationError || err instanceof ExternalServiceError) {
                    throw err;
                }

                throw new ExternalServiceError('Bitcoin API request failed');
            }
        }
    };
}

module.exports = createBitcoinClient;
