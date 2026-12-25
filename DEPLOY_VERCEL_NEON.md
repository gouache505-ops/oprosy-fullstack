# Деплой на Vercel + Neon PostgreSQL

## Шаг 1: Создайте базу данных Neon

1. Зайдите на [neon.tech](https://neon.tech)
2. Зарегистрируйтесь (можно через GitHub)
3. Нажмите **"Create a project"**
4. Название: `oprosy-db`
5. Region: выберите ближайший (Frankfurt или London)
6. PostgreSQL version: 15 (или последняя)
7. Нажмите **"Create project"**

## Шаг 2: Получите строку подключения

1. В dashboard Neon нажмите **"Connection Details"**
2. Скопируйте строку подключения (выглядит так):
   ```
   postgresql://username:password@ep-xxx-xxx.region.aws.neon.tech/dbname?sslmode=require
   ```
3. Сохраните её — она понадобится для Vercel

## Шаг 3: Загрузите код на GitHub

```bash
cd oprosy-fullstack
git init
git add .
git commit -m "Initial commit: full-stack survey app"
git branch -M main
git remote add origin https://github.com/ВАШ_ЛОГИН/oprosy-fullstack.git
git push -u origin main
```

## Шаг 4: Деплой Backend на Vercel

1. Зайдите на [vercel.com](https://vercel.com)
2. Войдите через GitHub
3. Нажмите **"Add New Project"**
4. Найдите репозиторий `oprosy-fullstack` → **"Import"**

### Настройки backend:
- **Framework Preset**: Other
- **Root Directory**: `server`
- **Build Command**: `npm install`
- **Output Directory**: (оставьте пустым)
- **Environment Variables**:
  - `DATABASE_URL` — вставьте строку подключения из Neon
  - `JWT_SECRET` — введите случайный ключ (минимум 32 символа)
  - `FRONTEND_URL` — пока оставьте `*` (потом измените)

5. Нажмите **"Deploy"**
6. Скопируйте URL backend (например: `https://oprosy-server.vercel.app`)

## Шаг 5: Деплой Frontend на Vercel

1. В том же проекте нажмите **"Add New Project"** снова
2. Выберите тот же репозиторий `oprosy-fullstack`
3. **Framework Preset**: Create React App
4. **Root Directory**: `client`
5. **Build Command**: `npm run build`
6. **Output Directory**: `build`
7. **Environment Variables**:
   - `REACT_APP_API_URL` — URL вашего backend из шага 4

8. Нажмите **"Deploy"**

## Шаг 6: Обновите FRONTEND_URL на backend

1. Вернитесь в настройки backend проекта на Vercel
2. Перейдите в **Settings** → **Environment Variables**
3. Измените `FRONTEND_URL` на URL frontend (например: `https://oprosy.vercel.app`)
4. Сохраните и redeploy backend

## Шаг 7: Проверка

1. Откройте frontend URL
2. Зарегистрируйтесь (любой email и пароль)
3. Создайте опрос
4. Проверьте, что всё работает

## Шаг 8: Купите домен (опционально)

1. Зайдите на [reg.ru](https://reg.ru) или [beget.com](https://beget.com)
2. Купите домен (например: `oprosy.ru` — от 200₽/год)
3. В настройках Vercel:
   - Перейдите в **Settings** → **Domains**
   - Добавьте домен
   - Следуйте инструкциям для настройки DNS

## Шаг 9: Настройка CORS (если нужно)

Если возникают CORS ошибки, обновите `server/index.js`:

```javascript
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  credentials: true
}));
```

И убедитесь, что `FRONTEND_URL` установлен в переменных окружения.

## Переменные окружения (итого)

### Backend (server):
- `DATABASE_URL` — строка подключения Neon
- `JWT_SECRET` — случайный ключ (минимум 32 символа)
- `FRONTEND_URL` — URL frontend (например: `https://oprosy.vercel.app`)

### Frontend (client):
- `REACT_APP_API_URL` — URL backend (например: `https://oprosy-server.vercel.app`)

## Полезные команды

### Проверить логи backend:
```bash
vercel logs <backend-project-name>
```

### Перезапустить backend:
```bash
vercel --prod --force
```

### Проверить базу данных:
1. Зайдите в dashboard Neon
2. Нажмите **"SQL Editor"**
3. Выполните: `SELECT * FROM users;`

## Проблемы и решения

### "Cannot connect to database"
→ Проверьте `DATABASE_URL` в переменных окружения
→ Убедитесь, что Neon база активна (не заснула)

### "CORS policy blocked"
→ Установите `FRONTEND_URL` в переменные окружения backend
→ Убедитесь, что URL начинается с `https://`

### "JWT_SECRET is not defined"
→ Добавьте `JWT_SECRET` в переменные окружения backend
→ Используйте длинный случайный ключ

### "Build failed"
→ Проверьте логи сборки в Vercel
→ Убедитесь, что все зависимости в `package.json`

### База данных "засыпает"
→ Neon бесплатного плана засыпает после 5 минут неактивности
→ Первый запрос после сна может быть медленным (5-10 секунд)
→ Для продакшена рассмотрите платный план илиpgBouncer

## Мониторинг

### Neon dashboard:
- https://console.neon.tech
- Смотрите на использование хранилища и подключения

### Vercel dashboard:
- https://vercel.com/dashboard
- Логи, аналитика, метрики производительности

## Стоимость

### Бесплатно:
- **Vercel**: 100 GB bandwidth/мес, неограниченные deployments
- **Neon**: 0.5 GB хранилища, 190 computational hours/мес

### Платно (для продакшена):
- **Vercel Pro**: $20/мес (необязательно для старта)
- **Neon Launch**: $19/мес (больше computational hours)
- **Домен**: ~200₽/год

## Дальнейшие шаги

1. **Email-уведомления**: настройте nodemailer + SendGrid
2. **Загрузка изображений**: используйте Vercel Blob или Cloudinary
3. **Пагинация**: добавьте limit/offset в API
4. **Поиск**: реализуйте полнотекстовый поиск в PostgreSQL
5. **Админ-панель**: добавьте роль admin и соответствующие эндпоинты
6. **Аналитика**: подключите Google Analytics или Plausible

## Поддержка

- Vercel Docs: https://vercel.com/docs
- Neon Docs: https://neon.tech/docs
- PostgreSQL Docs: https://www.postgresql.org/docs/

---

**Готово! Ваш сайт в интернете! 🎉**