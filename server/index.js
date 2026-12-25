require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool, initDB } = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'oprosy-secret-key-change-in-production';

app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(bodyParser.json());

// Middleware: authenticate token
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Нет токена' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Недействительный токен' });
  }
};

// ========== AUTH ==========

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { firstName, lastName, email, password, role } = req.body;
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ error: 'Заполните все поля' });
    }
    const hash = bcrypt.hashSync(password, 10);
    const result = await pool.query(
      'INSERT INTO users (first_name, last_name, email, password, role) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [firstName, lastName, email, hash, role || 'respondent']
    );
    const userId = result.rows[0].id;
    const token = jwt.sign({ id: userId, email, role: role || 'respondent' }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: userId, firstName, lastName, email, role: role || 'respondent' } });
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'Email уже занят' });
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) return res.status(400).json({ error: 'Неверный email или пароль' });
    const user = result.rows[0];
    if (!bcrypt.compareSync(password, user.password)) {
      return res.status(400).json({ error: 'Неверный email или пароль' });
    }
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, firstName: user.first_name, lastName: user.last_name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Forgot password (demo)
app.post('/api/auth/forgot', (req, res) => {
  const { email } = req.body;
  res.json({ message: 'Письмо отправлено на ' + email });
});

// ========== SURVEYS ==========

// Get all surveys (with filters)
app.get('/api/surveys', async (req, res) => {
  try {
    const { format, gender, city, business } = req.query;
    let sql = `SELECT s.*, u.first_name, u.last_name, u.role as author_role,
      (SELECT COUNT(*) FROM comments WHERE survey_id = s.id) as comment_count
      FROM surveys s JOIN users u ON s.author_id = u.id WHERE 1=1`;
    const params = [];
    let paramCount = 0;
    
    if (format) {
      const formats = format.split(',');
      sql += ` AND s.format IN (${formats.map((_, i) => `$${++paramCount}`).join(',')})`;
      params.push(...formats);
    }
    if (gender) {
      sql += ` AND (s.gender = $${++paramCount} OR s.gender = 'all')`;
      params.push(gender);
    }
    if (city) {
      const cities = city.split(',');
      sql += ` AND s.city IN (${cities.map((_, i) => `$${++paramCount}`).join(',')})`;
      params.push(...cities);
    }
    if (business === 'true') sql += ' AND s.is_business = 1';
    sql += ' ORDER BY s.created_at DESC';
    
    const result = await pool.query(sql, params);
    res.json(result.rows.map(r => ({
      id: r.id, t: r.title, f: r.format, g: r.gender, c: r.city,
      b: !!r.is_business, r: r.reward, d: r.duration, a: r.address,
      age: r.age_range, ds: r.description, ai: r.author_id,
      an: r.first_name + ' ' + r.last_name, ar: r.author_role,
      cm: parseInt(r.comment_count)
    })));
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Get single survey with comments
app.get('/api/surveys/:id', async (req, res) => {
  try {
    const surveyResult = await pool.query(
      `SELECT s.*, u.first_name, u.last_name, u.role as author_role
       FROM surveys s JOIN users u ON s.author_id = u.id WHERE s.id = $1`,
      [req.params.id]
    );
    if (surveyResult.rows.length === 0) return res.status(404).json({ error: 'Опрос не найден' });
    const row = surveyResult.rows[0];
    
    const commentsResult = await pool.query(
      `SELECT c.*, u.first_name, u.last_name FROM comments c
       JOIN users u ON c.user_id = u.id WHERE c.survey_id = $1 ORDER BY c.created_at`,
      [req.params.id]
    );
    
    res.json({
      id: row.id, t: row.title, f: row.format, g: row.gender, c: row.city,
      b: !!row.is_business, r: row.reward, d: row.duration, a: row.address,
      age: row.age_range, ds: row.description, ai: row.author_id,
      an: row.first_name + ' ' + row.last_name, ar: row.author_role,
      cm: commentsResult.rows.map(c => ({ 
        id: c.id, 
        au: c.first_name + ' ' + c.last_name, 
        tx: c.text, 
        dt: c.created_at.toISOString().split('T')[0] 
      }))
    });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Create survey
app.post('/api/surveys', auth, async (req, res) => {
  try {
    if (req.user.role !== 'recruiter') return res.status(403).json({ error: 'Только рекрутеры могут создавать опросы' });
    const { t, f, g, c, b, r, d, a, age, ds } = req.body;
    if (!t || !ds || !r || !age || !g) return res.status(400).json({ error: 'Заполните все обязательные поля' });
    
    const result = await pool.query(
      `INSERT INTO surveys (title, format, gender, city, is_business, reward, duration, address, age_range, description, author_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
      [t, f, g, c, b ? 1 : 0, r, d, a, age, ds, req.user.id]
    );
    res.json({ id: result.rows[0].id, message: 'Опрос создан' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Update survey
app.put('/api/surveys/:id', auth, async (req, res) => {
  try {
    const checkResult = await pool.query('SELECT author_id FROM surveys WHERE id = $1', [req.params.id]);
    if (checkResult.rows.length === 0) return res.status(404).json({ error: 'Опрос не найден' });
    if (checkResult.rows[0].author_id !== req.user.id) return res.status(403).json({ error: 'Можно редактировать только свои опросы' });
    
    const { t, f, g, c, b, r, d, a, age, ds } = req.body;
    await pool.query(
      `UPDATE surveys SET title=$1, format=$2, gender=$3, city=$4, is_business=$5, reward=$6, duration=$7, address=$8, age_range=$9, description=$10
       WHERE id = $11`,
      [t, f, g, c, b ? 1 : 0, r, d, a, age, ds, req.params.id]
    );
    res.json({ message: 'Опрос обновлён' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Delete survey
app.delete('/api/surveys/:id', auth, async (req, res) => {
  try {
    const checkResult = await pool.query('SELECT author_id FROM surveys WHERE id = $1', [req.params.id]);
    if (checkResult.rows.length === 0) return res.status(404).json({ error: 'Опрос не найден' });
    if (checkResult.rows[0].author_id !== req.user.id) return res.status(403).json({ error: 'Можно удалять только свои опросы' });
    
    await pool.query('DELETE FROM comments WHERE survey_id = $1', [req.params.id]);
    await pool.query('DELETE FROM surveys WHERE id = $1', [req.params.id]);
    res.json({ message: 'Опрос удалён' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ========== COMMENTS ==========

app.post('/api/surveys/:id/comments', auth, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) return res.status(400).json({ error: 'Введите текст' });
    
    const result = await pool.query(
      'INSERT INTO comments (survey_id, user_id, text) VALUES ($1, $2, $3) RETURNING id',
      [req.params.id, req.user.id, text.trim()]
    );
    
    const userResult = await pool.query('SELECT first_name, last_name FROM users WHERE id = $1', [req.user.id]);
    const user = userResult.rows[0];
    
    res.json({ 
      id: result.rows[0].id, 
      au: user.first_name + ' ' + user.last_name, 
      tx: text.trim(), 
      dt: new Date().toISOString().split('T')[0] 
    });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ========== USER STATS ==========

app.get('/api/profile/stats', auth, async (req, res) => {
  try {
    const surveysResult = await pool.query('SELECT COUNT(*) as count FROM surveys WHERE author_id = $1', [req.user.id]);
    const commentsResult = await pool.query('SELECT COUNT(*) as count FROM comments WHERE user_id = $1', [req.user.id]);
    
    res.json({
      surveys: parseInt(surveysResult.rows[0].count),
      comments: parseInt(commentsResult.rows[0].count)
    });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Initialize DB and start server
initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});