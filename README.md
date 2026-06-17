# Custom Scheduler

Node.js приложение с JWT-авторизацией, фоновым планировщиком и SQLite-хранилищем. Сервис позволяет управлять списком валют и получать кэшированные цены валютных пар из Binance.

При запуске приложение инициализирует SQLite, поднимает HTTP API и запускает задачу `price-sync`. Эта задача раз в минуту получает данные из публичных endpoints Binance и обновляет таблицу `prices`. Endpoint `GET /price` читает уже сохраненные данные из SQLite.

## Конфигурация

Перед запуском создайте `.env` на основе `.env.example`:

```
cp .env.example .env
```

Переменные окружения:

- `PORT` - порт HTTP-сервера, по умолчанию `3000`
- `JWT_KEY` - обязательный JWT secret (64 символа)
- `DEFAULT_INTERVAL` - интервал по умолчанию для задач `Scheduler`, по умолчанию `10000` мс
- `LOG_LEVEL` - уровень логирования: `trace`, `debug`, `info`, `warn`, `error`; по умолчанию `debug`
- `DATABASE_PATH` - путь к SQLite, по умолчанию `./data/app.sqlite`.

## API

Все endpoints защищены JWT. Токен передается в заголовке:

```
Authorization: Bearer <token>
```

### Status

- `GET /status` - проверка доступности API, возвращает `ok`.

### Currency

- `GET /currency` - получить список валют
- `POST /currency` - создать валюту
- `GET /currency/{id}` - получить валюту по ID
- `PUT /currency/{id}` - обновить валюту по ID
- `DELETE /currency/{id}` - удалить валюту по ID

### Price

- `GET /price?currency=BTC` - получить кэшированные цены валютных пар, где сохраненный ticker является базовым или котируемым

Пример ответа:

```
{
    "currency": {
        "id": 1,
        "name": "Bitcoin",
        "ticker": "BTC"
    },
    "rates": [
        {
            "symbol": "BTCUSDT",
            "baseAsset": "BTC",
            "quoteAsset": "USDT",
            "price": "10000.00000000",
            "updatedAt": "2026-06-09T12:00:00.000Z"
        }
    ]
}
```

Если для валюты нет кэшированных цен, `rates` будет пустым массивом. Если ticker не сохранен как валюта, endpoint вернет `404`.

## OpenAPI

Спецификация API находится в `openapi.yaml`. Она описывает `/status`, `/currency` и `/price`, модели успешных ответов и формат ошибок.

## Коды ошибок

- `400` - ошибка валидации входных данных
- `401` - отсутствует или некорректно оформлен заголовок авторизации
- `403` - JWT токен истек или невалиден
- `404` - ресурс или endpoint не найден
- `409` - конфликт данных
- `500` - внутренняя ошибка сервера или ошибка SQLite

Ошибки фоновой синхронизации с Binance логируются через `Logger`.

## Структура проекта

- `index.js` - точка входа, сборка зависимостей, запуск сервера и задачи `price-sync`
- `src/app.js` - создание приложения, подключение middleware и роутов
- `src/server.js` - запуск сервера
- `src/config/config.js` - чтение и валидация переменных окружения
- `src/logger.js` - логирование
- `src/scheduler.js` - планировщик задач на базе `setInterval`
- `src/database/` - инициализация таблиц `currencies` и `prices`
- `src/repositories/` - доступ к данным валют и цен
- `src/services/` - бизнес-логика получения цен из кэша и фоновой синхронизации с Binance
- `src/routes/` -  роуты `/currency` и `/price`
- `src/middleware/` - JWT-авторизация и обработчик ошибок
- `src/errors/` - классы ошибок приложения
- `src/scripts/initDatabase.js` - скрипт инициализации SQLite
- `tests/` - Jest и Supertest тесты
- `openapi.yaml` - спецификация API

## Установка

```
npm install
```

## Инициализация базы

```
npm run db:init
```

Скрипт создает таблицы `currencies` и `prices`, если они еще не существуют.

## Запуск

```
npm start
```

Пример логов:

```
[2026-06-09T12:00:00.000Z] [INFO] [CustomScheduler] Server is up at http://localhost:3000
[2026-06-09T12:00:00.001Z] [INFO] [CustomScheduler] CustomScheduler v1.0.0 started
[2026-06-09T12:00:00.002Z] [INFO] [CustomScheduler] Task "price-sync" scheduled every 60000ms
```

Для остановки приложения нажмите `Ctrl + C`.

## Тестирование

```sh
# Запуск всех тестов
npm test

# Запуск в режиме разработки
npm run test:watch

# Отчет о покрытии тестами
npm run test:coverage
```