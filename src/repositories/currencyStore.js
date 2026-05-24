function createCurrencyStore() {
    const items = new Map();
    let nextId = 1;

    return {
        findAll() {
            return Array.from(items.values());
        },

        findById(id) {
            return items.get(id) || null;
        },

        findByTicker(ticker) {
            return Array.from(items.values()).find((item) => item.ticker === ticker) || null;
        },

        create(data) {
            const item = {
                id: nextId++,
                name: data.name,
                ticker: data.ticker
            };
            items.set(item.id, item);
            return item;
        },

        update(id, data) {
            if (!items.has(id)) {
                return null;
            }

            const item = {
                id,
                name: data.name,
                ticker: data.ticker
            };
            items.set(id, item);
            return item;
        },

        remove(id) {
            return items.delete(id);
        }
    };
}

module.exports = createCurrencyStore;
