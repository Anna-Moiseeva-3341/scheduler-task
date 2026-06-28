import errors = require('../../errors/errors');

const { ConfigurationError, ExternalServiceError } = errors;

const DEFAULT_TIMEOUT_MS = 3000;
const DEFAULT_RETRIES = 2;
const DEFAULT_RETRY_DELAY_MS = 100;

type FetchClient = typeof fetch;

interface RequestOptions {
    timeoutMs: number;
    retries: number;
    retryDelayMs: number;
}

interface BitcoinClientOptions {
    timeoutMs?: number;
    retries?: number;
    retryDelayMs?: number;
}

interface BitcoinBalance {
    confirmedSats: number;
    mempoolSats: number;
    totalSats: number;
}

interface BitcoinClient {
    getHeight(): Promise<number>;
    getBalance(address: string): Promise<BitcoinBalance>;
}

type BitcoinStatsField = 'funded_txo_sum' | 'spent_txo_sum';

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function buildUrl(baseUrl: string, pathname: string): string {
    const normalizedBaseUrl = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    return new URL(pathname, normalizedBaseUrl).toString();
}

function parseHeight(rawHeight: string): number {
    const height = Number(rawHeight);

    if (!Number.isInteger(height) || height <= 0) {
        throw new ExternalServiceError('Invalid Bitcoin height response');
    }

    return height;
}

function readSum(stats: Record<string, unknown>, fieldName: BitcoinStatsField): number {
    const value = stats[fieldName];

    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
        throw new ExternalServiceError('Invalid Bitcoin address response');
    }
    
    return value;
}

function parseBalance(data: unknown): BitcoinBalance {
    if (!isRecord(data)) {
        throw new ExternalServiceError('Invalid Bitcoin address response');
    }

    const chainStats = data.chain_stats;
    const mempoolStats = data.mempool_stats;

    if (!isRecord(chainStats) || !isRecord(mempoolStats)) {
        throw new ExternalServiceError('Invalid Bitcoin address response');
    }

    const confirmedSats = readSum(chainStats, 'funded_txo_sum') - readSum(chainStats, 'spent_txo_sum');
    const mempoolSats = readSum(mempoolStats, 'funded_txo_sum') - readSum(mempoolStats, 'spent_txo_sum');

    return {
        confirmedSats,
        mempoolSats,
        totalSats: confirmedSats + mempoolSats
    };
}

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(
    fetchClient: FetchClient, 
    url: string, 
    options: RequestOptions
): Promise<Response> {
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

function createBitcoinClient(
    fetchClient: FetchClient, 
    baseUrl: string, 
    dependencies: BitcoinClientOptions = {}
): BitcoinClient {
    if (typeof fetchClient !== 'function') {
        throw new ConfigurationError('Fetch client is not available');
    }

    const requestOptions = {
        timeoutMs: dependencies.timeoutMs ?? DEFAULT_TIMEOUT_MS,
        retries: dependencies.retries ?? DEFAULT_RETRIES,
        retryDelayMs: dependencies.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS
    };

    return {
        async getHeight(): Promise<number> {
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

        async getBalance(address: string): Promise<BitcoinBalance> {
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

export = createBitcoinClient;