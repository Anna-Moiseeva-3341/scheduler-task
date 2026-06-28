export interface Currency {
    id: number;
    name: string;
    ticker: string;
}

export interface CreateCurrencyInput {
    name: string;
    ticker: string;
}

export interface Address {
    id: number;
    currencyId: number;
    name: string;
    address: string;
    createdAt: string;
    updatedAt: string;
}

export interface CreateAddressInput {
    currencyId: number;
    name: string;
    address: string;
}

export interface PriceInput {
    symbol: string;
    baseAsset: string;
    quoteAsset: string;
    price: string;
}

export interface PriceRow {
    symbol: string;
    base_asset: string;
    quote_asset: string;
    price: string;
    updated_at: string;
}

export interface PriceHistory {
    symbol: string;
    baseAsset: string;
    quoteAsset: string;
    price: string;
    fetchedAt: string;
}

export interface PriceHistoryQuery {
    currency: string;
    quote?: string | null;
    from?: string | null;
    to?: string | null;
    limit: number;
}
