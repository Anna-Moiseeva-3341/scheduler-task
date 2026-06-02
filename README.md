# Custom Scheduler
Node.js приложение с планировщиком задач и HTTP API. API поддерживает управление валютами, получение актуальных цен через публичное `Binance API` и JWT авторизацию.

## Конфигурация
Перед запуском приложения необходимо задать переменные окружения в файле `.env`:
```
# скопируйте файл .env.example
cp .env.example .env
# при необходимости измените переменные окружения
```

- `PORT` - порт сервера, по умолчанию `3000`
- `JWT_KEY` - обязательный JWT secret (64 символа)
- `DEFAULT_INTERVAL` - интервал выполнения задачи планировщика, по умолчанию `10000` (в мс)
- `LOG_LEVEL` - уровень логирования: `trace`, `debug`, `info`, `warn`, `error`, по умолчанию `debug`
- `DATABASE_PATH` - путь хранения данных БД sqlite

## API
Все endpoint защищены JWT. Токен необходимо передавать в заголовке запроса
```
Authorization: Bearer <token>
```

### Currency
- GET /currency - получить список валют
- POST /currency - создать валюту
- GET /currency/{id} - получить валюту по ID
- PUT /currency/{id} - обновить валюту по ID
- DELETE /currency/{id} - удалить валюту по ID

### Price
- GET /price?currency=USD - получить цены для валюты через Binance API

## OpenAPI
Спецификация API (endpoints /currency) находится в файле `openapi.yaml`

### Коды ошибок
- 400 - ошибка валидации входных данных
- 401 - отсутствует заголовок авторизации
- 403 - JWT токен истек или невалиден
- 404 - ресурс не найден
- 502 - ошибка запроса к Binance API

## Структура проекта
- `index.js` - точка входа
- `src/config/config.js` - настройки параметров приложения 
- `src/logger.js` - модуль логирования
- `src/scheduler.js` - модуль управления задачами
- `src/errors/errors.js` - библиотека кастомных ошибок
- `tests/` - unit тесты приложения (Jest)
- `src/app.js` - создает экземпляр приложения, настраивает маршрутизацию 
- `src/routes/` - роуты /currency и /price
- `src/repositories/` - сохранение данных о валютах через sqlite
- `src/services/` - работа с сервисом currency
- `src/middleware/` - middleware авторизации и обработки ошибок
- `openapi.yaml` - описание endpoint'ов /currency по спецификации OpenAPI
- `src/scripts/initDatabase.js` - скрипт инициализации БД

## Установка
Для установки необходимо ввести команду:
```
npm install
```

## Запуск 
Для запуска приложения необходимо ввести команду:
```
npm start
```

## Пример вывода работы программы: 
```
[2026-05-15T21:44:02.254Z] [INFO] [CustomScheduler] App v1.0.0 started
[2026-05-15T21:44:02.261Z] [INFO] [CustomScheduler] Task "main" scheduled every 10000ms
[2026-05-15T21:44:12.272Z] [DEBUG] [CustomScheduler] [req: 52] Starting main task func
[2026-05-15T21:44:12.272Z] [INFO] [CustomScheduler] [req: 52] Main task executed successfully
```

## Завершение работы
Для завершения работы проекта необходимо нажать 
`Ctrl + C`

## Тестирование
Для запуска тестов необходимо ввести одну из указанных команд:
```
# Запуск всех тестов
npm test

# Запуск в режиме разработки
npm run test:watch

# Запуск с просмотром информации о покрытии кода тестами
npm run test:coverage

# Инициализация базы данных sqlite
npm run db:init
```