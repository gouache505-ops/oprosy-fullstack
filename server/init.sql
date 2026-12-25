-- Инициализация базы данных для опросов
-- Выполните этот скрипт в SQL Editor на Neon

-- Таблица пользователей
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'respondent',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица опросов
CREATE TABLE IF NOT EXISTS surveys (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  format TEXT NOT NULL,
  gender TEXT NOT NULL,
  city TEXT NOT NULL,
  is_business INTEGER DEFAULT 0,
  reward TEXT NOT NULL,
  duration TEXT,
  address TEXT,
  age_range TEXT NOT NULL,
  description TEXT NOT NULL,
  author_id INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица комментариев
CREATE TABLE IF NOT EXISTS comments (
  id SERIAL PRIMARY KEY,
  survey_id INTEGER NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  text TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Индексы для производительности
CREATE INDEX IF NOT EXISTS idx_surveys_author ON surveys(author_id);
CREATE INDEX IF NOT EXISTS idx_surveys_format ON surveys(format);
CREATE INDEX IF NOT EXISTS idx_surveys_city ON surveys(city);
CREATE INDEX IF NOT EXISTS idx_comments_survey ON comments(survey_id);
CREATE INDEX IF NOT EXISTS idx_comments_user ON comments(user_id);

-- Демо-данные (опционально)
-- Раскомментируйте, если хотите добавить тестовые данные

-- INSERT INTO users (first_name, last_name, email, password, role) VALUES
--   ('Елена', 'Смирнова', 'elena@demo.ru', '$2a$10$rBvJ5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z', 'recruiter'),
--   ('Мария', 'Козлова', 'maria@demo.ru', '$2a$10$rBvJ5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z', 'recruiter');

-- Демо-хэш для пароля "demo123": $2a$10$rBvJ5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z

-- INSERT INTO surveys (title, format, gender, city, is_business, reward, duration, address, age_range, description, author_id) VALUES
--   ('Интервью о потреблении кофе', 'online', 'all', 'moscow', 0, '1500 руб', '30 мин', NULL, '18-55', 'Ищем респондентов для онлайн-интервью о привычках потребления кофе.', 1);

-- Проверка созданных таблиц
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';