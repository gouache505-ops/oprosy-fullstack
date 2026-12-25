# Опросы для всей семьи — Full-Stack приложение

Полноценное веб-приложение для публикации платных опросов с backend на Node.js + Express + SQLite.

## Структура проекта

```
oprosy-fullstack/
├── server/          # Backend (Node.js + Express + SQLite)
│   ├── index.js     # Главный файл сервера
│   ├── db.js        # Настройка базы данных
│   └── package.json
└── client/          # Frontend (React)
    ├── src/
    │   ├── App.tsx  # Главный компонент
    │   ├── styles.css
    │   └── index.js
    ├── public/
    │   └── index.html
    └── package.json
```

## Установка и запуск

### 1. Backend

```bash
cd server
npm install
npm start
```

Сервер запустится на `http://localhost:5000`

База данных SQLite создастся автоматически при первом запуске.

### 2. Frontend

В новом терминале:

```bash
cd client
npm install
npm start
```

Frontend запустится на `http://localhost:3000`

## Демо-данные

При первом запуске создаются тестовые пользователи:

- **Рекрутер**: elena@demo.ru / demo123
- **Рекрутер**: maria@demo.ru / demo123
- **Рекрутер**: ivan@demo.ru / demo123
- **Респондент**: anna@demo.ru / demo123

Также создаются 5 демо-опросов.

## API эндпоинты

### Авторизация
- `POST /api/auth/register` — регистрация
- `POST /api/auth/login` — вход
- `POST /api/auth/forgot` — восстановление пароля

### Опросы
- `GET /api/surveys` — список опросов (с фильтрами: format, gender, city, business)
- `GET /api/surveys/:id` — один опрос с комментариями
- `POST /api/surveys` — создать опрос (только рекрутеры)
- `PUT /api/surveys/:id` — редактировать опрос (только автор)
- `DELETE /api/surveys/:id` — удалить опрос (только автор)

### Комментарии
- `POST /api/surveys/:id/comments` — добавить комментарий

### Профиль
- `GET /api/profile/stats` — статистика пользователя

## Деплой в интернет

### Вариант 1: Vercel (рекомендуется)

1. Загрузите код на GitHub
2. Зайдите на [vercel.com](https://vercel.com)
3. Подключите репозиторий
4. Настройте:
   - **Frontend**: Root directory = `client`, Build command = `npm run build`, Output directory = `build`
   - **Backend**: Root directory = `server`, Build command = `npm install`, Output directory = (оставьте пустым)
5. Добавьте переменную окружения `JWT_SECRET` для backend

### Вариант 2: VPS (Timeweb, Beget, Reg.ru)

1. Установите Node.js на сервер
2. Склонируйте репозиторий
3. Установите зависимости: `npm install` в обоих папках
4. Соберите frontend: `cd client && npm run build`
5. Запустите backend: `cd server && npm start`
6. Настройте Nginx как reverse proxy

### Вариант 3: Railway / Render

1. Подключите GitHub репозиторий
2. Создайте два сервиса: один для frontend, один для backend
3. Настройте переменные окружения

## Безопасность

⚠️ **Перед деплоем обязательно:**

1. Измените `JWT_SECRET` в `server/index.js` на сложный случайный ключ
2. Настройте HTTPS (обязательно для продакшена)
3. Добавьте rate limiting для защиты от DDoS
4. Настройте валидацию входных данных
5. Используйте переменные окружения для секретов

## Дальнейшее развитие

- [ ] Email-уведомления (nodemailer)
- [ ] Загрузка изображений для опросов
- [ ] Пагинация для списка опросов
- [ ] Поиск по названию
- [ ] Система рейтинга опросов
- [ ] Админ-панель
- [ ] Интеграция с платёжными системами

## Технологии

- **Backend**: Node.js, Express, SQLite, bcryptjs, jsonwebtoken
- **Frontend**: React 18, TypeScript, lucide-react
- **Стили**: CSS custom properties (переменные)

## Лицензия

MIT