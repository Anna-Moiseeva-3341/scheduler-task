import type {
    Address,
    CreateAddressInput,
    CreateCurrencyInput,
    Currency,
    PriceInput,
    PriceRow,
    PriceHistory,
    PriceHistoryQuery
} from './models';

export interface CurrencyRepository {
    findAll(): Promise<Currency[]>;
    findById(id: number): Promise<Currency | null>;
    findByTicker(ticker: string): Promise<Currency | null>;
    create(data: CreateCurrencyInput): Promise<Currency>;
    update(id: number, data: CreateCurrencyInput): Promise<Currency | null>;
    remove(id: number): Promise<boolean>;
}

export interface AddressRepository {
    findAll(): Promise<Address[]>;
    findById(id: number): Promise<Address | null>;
    create(data: CreateAddressInput): Promise<Address>;
    update(id: number, data: CreateAddressInput): Promise<Address | null>;
    remove(id: number): Promise<boolean>;
}

export interface PriceRepository {
    findAll(): Promise<PriceRow[]>;
    findBySymbol(symbol: string): Promise<PriceRow | null>;
    findByAsset(asset: string): Promise<PriceRow[]>;
    upsert(items: PriceInput[]): Promise<void>;
    replaceAll(items: PriceInput[]): Promise<void>;
}

export interface PriceHistoryRepository {
    insertMany(items: PriceInput[]): Promise<void>;
    findByCurrency(query: PriceHistoryQuery): Promise<PriceHistory[]>;
}