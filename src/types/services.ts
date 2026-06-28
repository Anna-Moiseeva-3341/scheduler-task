import type { Currency, PriceHistory, PriceHistoryQuery } from "./models";

export interface BlockchainService {
    getHeight(currency: unknown): Promise<{
        currency: string;
        height: number;
        updatedAt: string;
    }>;

    getBalance(currency: unknown, address: string): Promise<{
        currency: string;
        address: string;
        confirmedSats: number;
        mempoolSats: number;
        totalSats: number;
        updatedAt: string;
    }>;
}

export interface PriceService {
    findPricesByCurrency(currency: unknown): Promise<{
        currency: Currency;
        rates: Array<{
            symbol: string;
            baseAsset: string;
            quoteAsset: string;
            price: string;
            updatedAt: string;
        }>;
    }>;

    findPriceHistoryByCurrency(query: PriceHistoryQuery): Promise<{
        currency: Currency;
        rates: PriceHistory[];
    }>;
}