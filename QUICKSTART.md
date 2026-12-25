# 🚀 Быстрый старт

## Что нужно установить

1. **Node.js** — скачайте с [nodejs.org](https://nodejs.org/) (версия 18 или выше)
2. После установки перезагрузите компьютер

## Запуск проекта

### Шаг 1: Backend (сервер)

Откройте терминал в папке `oprosy-fullstack/server` и выполните:

```bash
npm install
npm start
```

Вы должны увидеть: `Server running on http://localhost:5000`

### Шаг 2: Frontend (сайт)

Откройте **новый терминал** в папке `oprosy-fullstack/client` и выполните:

```bash
npm install
npm start
```

Автоматически откроется браузер с адресом `http://localhost:3000`

## Демо-аккаунты

Для тестирования используйте:

- **Рекрутер**: `elena@demo.ru` / `demo123`
- **Респондент**: `anna@demo.ru` / `demo123`

## Что дальше?

### Для локальной разработки:
- Backend: `http://localhost:5000`
- Frontend: `http://localhost:3000`

### Для деплоя в интернет:
См. раздел "Деплой" в `README.md`

Самые простые варианты:
1. **Vercel** — бесплатно, автодеплой из GitHub
2. **Railway** — $5/мес, простой деплой
3. **VPS** — полный контроль (Timeweb, Beget)

## Проблемы?

### "npm не является внутренней командой"
→ Node.js не установлен или не добавлен в PATH. Переустановите Node.js и перезагрузите компьютер.

### Порт 5000 занят
→ Измените порт в `server/index.js`: `const PORT = process.env.PORT || 5001;`

### Порт 3000 занят
→ React сам предложит другой порт (3001, 3002 и т.д.)

### Ошибка при npm install
→ Проверьте интернет-соединение. Попробуйте: `npm cache clean --force` затем `npm install`

## Структура проекта

```
oprosy-fullstack/
├── server/           # Backend
│   ├── index.js      # Главный файл сервера
│   ├── db.js         # База данных SQLite
│   ├── package.json  # Зависимости
│   └── oprosy.db     # База данных (создаётся автоматически)
├── client/           # Frontend
│   ├── src/
│   │   ├── App.tsx   # React-компонент
│   │   ├── styles.css
│   │   └── index.js
│   ├── public/
│   │   └── index.html
│   └── package.json
└── README.md         # Полная документация
```

## API документация

Полный список эндпоинтов в `README.md`.

Кратко:
- `POST /api/auth/register` — регистрация
- `POST /api/auth/login` — вход
- `GET /api/surveys` — список опросов
- `POST /api/surveys` — создать опрос
- `PUT /api/surveys/:id` — редактировать
- `DELETE /api/surveys/:id` — удалить
- `POST /api/surveys/:id/comments` — комментарий

## Безопасность

⚠️ **Перед деплоем:**
1. Измените `JWT_SECRET` в `server/index.js`
2. Настройте HTTPS
3. Используйте переменные окружения для секретов

## Поддержка

Возникли вопросы? Создайте Issue в репозитории.

---

**Удачи с проектом! 🎉**