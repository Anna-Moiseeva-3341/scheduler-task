# Custom Scheduler

Node.js приложение с JWT-авторизацией, фоновым планировщиком и SQLite-хранилищем. Сервис позволяет управлять списком валют, отслеживаемыми адресами и получать цены валютных пар из Binance.

При запуске приложение инициализирует SQLite, поднимает HTTP API и запускает задачу `price-sync`. Эта задача раз в минуту получает данные из публичных endpoints Binance, обновляет таблицу `prices` и добавляет снимки в `price_history`. Endpoint `GET /price` читает текущий кэш из SQLite, а `GET /price/history` возвращает накопленную историю.

## Конфигурация

Перед запуском создайте `.env` на основе `.env.example`:

```
cp .env.example .env
```

Переменные окружения:

- `PORT` - порт HTTP-сервера, по умолчанию `3000`
- `JWT_KEY` - обязательный JWT secret (64 символа)
- `DEFAULT_INTERVAL` - интервал по умолчанию для задач `Scheduler`, по умолчанию `60000` мс
- `LOG_LEVEL` - уровень логирования: `trace`, `debug`, `info`, `warn`, `error`; по умолчанию `debug`
- `DATABASE_PATH` - путь к SQLite, по умолчанию `./data/app.sqlite`.
- `BITCOIN_API_BASE_URL` - базовый URL Bitcoin API для получения высоты блокчейна, по умолчанию `https://blockstream.info/api`.

Если переменная окружения задана, она должна пройти валидацию: некорректные `PORT`, `DEFAULT_INTERVAL`, `LOG_LEVEL`, `JWT_KEY` или пустой `DATABASE_PATH` останавливают запуск приложения.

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

### Address

- `GET /address` - получить список отслеживаемых адресов
- `POST /address` - создать отслеживаемый адрес
- `GET /address/{id}` - получить адрес по ID
- `PUT /address/{id}` - обновить адрес по ID
- `DELETE /address/{id}` - удалить адрес по ID

### Price

- `GET /price?currency=BTC` - получить кэшированные цены валютных пар, где сохраненный ticker является базовым или котируемым
- `GET /price/history?currency=BTC&quote=USDT&from=2026-06-01T00:00:00.000Z&to=2026-06-17T00:00:00.000Z&limit=100` - получить историю сохраненных снимков цен

### Blockchain

- `GET /blockchain/BTC/height` - получить актуальную высоту Bitcoin blockchain
- `GET /blockchain/BTC/address/{address}/balance` - получить актуальный баланс Bitcoin address

Пример ответа:

```
{
    "currency": "BTC",
    "height": 848000,
    "updatedAt": "2026-06-17T10:00:00.000Z"
}
```

Сейчас поддерживается только `BTC`. Для неподдержанных валют endpoint возвращает `400`. Blockchain endpoints обращаются к внешнему Bitcoin API при каждом запросе и не сохраняют высоту или балансы в памяти приложения.

## OpenAPI

Спецификация API находится в `openapi.yaml`. Она описывает `/status`, `/currency`, `/address`, `/price` и `/blockchain`, модели успешных ответов и формат ошибок.

## Коды ошибок

- `400` - ошибка валидации входных данных
- `401` - отсутствует или некорректно оформлен заголовок авторизации
- `403` - JWT токен истек или невалиден
- `404` - ресурс или endpoint не найден
- `409` - конфликт данных
- `500` - внутренняя ошибка сервера или ошибка SQLite
- `502` - ошибка внешнего сервиса

Ошибки фоновой синхронизации с Binance логируются через `Logger`.

## Структура проекта

- `index.ts` - точка входа, сборка зависимостей, запуск сервера и задачи `price-sync`
- `src/app.ts` - создание приложения, подключение middleware и роутов
- `src/server.ts` - запуск сервера
- `src/config/config.ts` - чтение и валидация переменных окружения
- `src/logger.ts` - логирование
- `src/scheduler.ts` - планировщик задач на базе `setInterval`
- `src/database/` - инициализация таблиц `currencies`, `addresses`, `prices` и `price_history`
- `src/repositories/` - доступ к данным валют, адресов, текущих цен и истории цен
- `src/services/` - бизнес-логика получения цен из кэша, фоновой синхронизации с Binance и обращения к blockchain API
- `src/routes/` -  роуты `/currency`, `/address`, `/price` и `/blockchain`
- `src/middleware/` - JWT-авторизация и обработчик ошибок
- `src/errors/` - классы ошибок приложения
- `src/scripts/initDatabase.ts` - скрипт инициализации SQLite
- `tests/` - Jest и Supertest тесты
- `openapi.yaml` - спецификация API

## Установка

```
npm install
```

## Инициализация базы

```
npm run build
npm run db:init
```

Скрипт создает таблицы `currencies`, `addresses`, `prices` и `price_history`, если они еще не существуют.

## Запуск

```
npm run build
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