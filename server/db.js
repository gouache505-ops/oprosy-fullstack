const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function initDB() {
  const client = await pool.connect();
  try {
    // Users table
    await client.query(`CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'respondent',
      reset_token TEXT,
      reset_expires TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);
    // Add reset columns if table already exists
    await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token TEXT`);
    await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_expires TIMESTAMP`);
    await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_blocked INTEGER DEFAULT 0`);

    // Surveys table
    await client.query(`CREATE TABLE IF NOT EXISTS surveys (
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
    )`);

    // Comments table
    await client.query(`CREATE TABLE IF NOT EXISTS comments (
      id SERIAL PRIMARY KEY,
      survey_id INTEGER NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id),
      text TEXT NOT NULL,
      reply_to INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    // Add reply_to column if table already exists
    await client.query(`ALTER TABLE comments ADD COLUMN IF NOT EXISTS reply_to INTEGER`);
    await client.query(`ALTER TABLE surveys ADD COLUMN IF NOT EXISTS is_pinned INTEGER DEFAULT 0`);

    // Reports table
    await client.query(`CREATE TABLE IF NOT EXISTS reports (
      id SERIAL PRIMARY KEY,
      reporter_id INTEGER NOT NULL REFERENCES users(id),
      target_type TEXT NOT NULL,
      target_id INTEGER NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      image_url TEXT,
      status TEXT DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    // Favorites table
    await client.query(`CREATE TABLE IF NOT EXISTS favorites (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      survey_id INTEGER NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, survey_id)
    )`);

    // Notifications table
    await client.query(`CREATE TABLE IF NOT EXISTS notifications (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      survey_id INTEGER NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
      comment_id INTEGER,
      text TEXT NOT NULL,
      is_read INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    // Seed demo data if empty
    const userCount = await client.query('SELECT COUNT(*) as count FROM users');
    if (parseInt(userCount.rows[0].count) === 0) {
      const bcrypt = require('bcryptjs');
      const hash = bcrypt.hashSync('demo123', 10);
      
      await client.query(`INSERT INTO users (first_name, last_name, email, password, role) VALUES
        ('Елена', 'Смирнова', 'elena@demo.ru', $1, 'recruiter'),
        ('Мария', 'Козлова', 'maria@demo.ru', $1, 'recruiter'),
        ('Иван', 'Волков', 'ivan@demo.ru', $1, 'recruiter'),
        ('Анна', 'Петрова', 'anna@demo.ru', $1, 'respondent')`, [hash]);

      await client.query(`INSERT INTO surveys (title, format, gender, city, is_business, reward, duration, address, age_range, description, author_id) VALUES
        ('Интервью о потреблении кофе', 'online', 'all', 'moscow', 0, '1500 руб', '30 мин', NULL, '18-55', 'Ищем респондентов для онлайн-интервью о привычках потребления кофе.', 1),
        ('Холл-тест косметики', 'halltest', 'female', 'spb', 0, '2000 руб', '60 мин', 'м. Садовая, ул. Цветочная 15', '20-45', 'Холл-тест новой линейки уходовой косметики.', 2),
        ('Офлайн-опрос о финансах', 'offline', 'male', 'moscow', 1, '3000 руб', '45 мин', 'м. Тверская, пр. Ленина 24', '25-60', 'Бизнес-опрос о финансовых привычках.', 1),
        ('Анкета о здоровом питании', 'survey', 'all', 'moscow', 0, '500 руб', '15 мин', NULL, '18-70', 'Короткая анкета о привычках здорового питания.', 1),
        ('Тест мобильного приложения', 'online', 'all', 'spb', 0, '1200 руб', '40 мин', NULL, '20-40', 'Тестирование нового финансового приложения.', 3)`);
    }
  } finally {
    client.release();
  }
}

module.exports = { pool, initDB };