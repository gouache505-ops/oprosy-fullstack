# 🎉 Проект готов к деплою на Vercel + Neon!

## Что было сделано

### ✅ Backend переделан под PostgreSQL
- Заменён SQLite на PostgreSQL (pg)
- Все запросы переписаны под PostgreSQL синтаксис
- Добавлена инициализация базы данных при старте
- Настроены индексы для производительности

### ✅ Конфигурация для Vercel
- Создан `vercel.json` с маршрутами
- Настроены переменные окружения
- Backend готов к serverless deployment

### ✅ Документация
- `DEPLOY_VERCEL_NEON.md` — пошаговая инструкция
- `init.sql` — скрипт инициализации БД
- Обновлён `README.md`

## Структура проекта

```
oprosy-fullstack/
├── server/                 # Backend (Node.js + Express + PostgreSQL)
│   ├── index.js           # API сервер
│   ├── db.js              # Подключение к PostgreSQL
│   ├── init.sql           # Скрипт инициализации БД
│   └── package.json       # Зависимости (pg вместо sqlite3)
├── client/                 # Frontend (React)
│   ├── src/
│   │   ├── App.tsx
│   │   ├── styles.css
│   │   └── index.js
│   └── package.json
├── vercel.json            # Конфигурация Vercel
├── README.md              # Общая документация
├── QUICKSTART.md          # Быстрый старт локально
└── DEPLOY_VERCEL_NEON.md  # Инструкция по деплою
```

## Быстрый старт (локально)

### 1. Установите PostgreSQL локально
Или используйте Docker:
```bash
docker run --name oprosy-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=oprosy -p 5432:5432 -d postgres:15
```

### 2. Настройте переменные окружения
Создайте файл `server/.env`:
```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/oprosy
JWT_SECRET=your-secret-key-here
PORT=5000
```

### 3. Запустите backend
```bash
cd server
npm install
npm start
```

### 4. Запустите frontend
В новом терминале:
```bash
cd client
npm install
npm start
```

## Деплой на Vercel + Neon

### Краткая инструкция:

1. **Neon**: создайте базу данных на neon.tech
2. **GitHub**: загрузите код в репозиторий
3. **Vercel Backend**: 
   - Root: `server`
   - Env: `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`
4. **Vercel Frontend**:
   - Root: `client`
   - Env: `REACT_APP_API_URL`

### Полная инструкция:
См. `DEPLOY_VERCEL_NEON.md`

## Переменные окружения

### Backend (server):
```
DATABASE_URL=postgresql://user:pass@host/db?sslmode=require
JWT_SECRET=your-super-secret-key-min-32-chars
FRONTEND_URL=https://your-frontend.vercel.app
```

### Frontend (client):
```
REACT_APP_API_URL=https://your-backend.vercel.app
```

## Проверка после деплоя

1. Откройте frontend URL
2. Зарегистрируйтесь
3. Создайте опрос
4. Добавьте комментарий
5. Проверьте в Neon dashboard, что данные сохраняются

## Полезные ссылки

- **Neon Console**: https://console.neon.tech
- **Vercel Dashboard**: https://vercel.com/dashboard
- **Vercel Docs**: https://vercel.com/docs
- **Neon Docs**: https://neon.tech/docs

## Что дальше?

### Рекомендации для продакшена:

1. **Безопасность**:
   - Измените `JWT_SECRET` на сложный ключ
   - Настройте HTTPS (Vercel делает автоматически)
   - Используйте переменные окружения для секретов

2. **Производительность**:
   - Включите кэширование на Vercel
   - Добавьте пагинацию для списка опросов
   - Используйте индексы в БД (уже добавлены)

3. **Мониторинг**:
   - Настройте логи в Vercel
   - Следите за использованием Neon
   - Добавьте error tracking (Sentry)

4. **Функциональность**:
   - Email-уведомления (nodemailer + SendGrid)
   - Загрузка изображений (Vercel Blob)
   - Полнотекстовый поиск
   - Админ-панель

## Стоимость

### Бесплатный план:
- **Vercel**: 100 GB bandwidth/мес
- **Neon**: 0.5 GB хранилища, 190 computational hours/мес

### Для продакшена:
- **Vercel Pro**: $20/мес (опционально)
- **Neon Launch**: $19/мес (больше hours)
- **Домен**: ~200₽/год

## Проблемы?

См. раздел "Проблемы и решения" в `DEPLOY_VERCEL_NEON.md`

---

**Удачи с деплоем! 🚀**

Ваш сайт будет доступен в интернете через несколько минут после выполнения инструкции.