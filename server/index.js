require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Resend } = require('resend');
const { pool, initDB } = require('./db');

const resend = new Resend(process.env.RESEND_API_KEY);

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
    if (user.is_blocked) return res.status(403).json({ error: 'Ваш аккаунт заблокирован' });
    if (!bcrypt.compareSync(password, user.password)) {
      return res.status(400).json({ error: 'Неверный email или пароль' });
    }
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, firstName: user.first_name, lastName: user.last_name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Forgot password
const crypto = require('crypto');
app.post('/api/auth/forgot', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Укажите email' });
    const user = await pool.query('SELECT id, first_name FROM users WHERE email = $1', [email]);
    if (user.rows.length === 0) return res.json({ message: 'Если такой email зарегистрирован, письмо отправлено' });
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 3600000);
    await pool.query('UPDATE users SET reset_token = $1, reset_expires = $2 WHERE id = $3', [resetToken, expires, user.rows[0].id]);
    const resetUrl = `${process.env.FRONTEND_URL || 'https://oprosv7.vercel.app'}/reset-password?token=${resetToken}`;
    
    // Send email via Resend
    await resend.emails.send({
      from: 'Опросы для всей семьи <onboarding@resend.dev>',
      to: email,
      subject: 'Восстановление пароля — Опросы для всей семьи',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2E7D4F;">Восстановление пароля</h2>
          <p>Здравствуйте, ${user.rows[0].first_name}!</p>
          <p>Вы запросили восстановление пароля для аккаунта на сайте «Опросы для всей семьи».</p>
          <p><a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background: #2E7D4F; color: white; text-decoration: none; border-radius: 8px; margin: 16px 0;">Сбросить пароль</a></p>
          <p style="color: #666; font-size: 14px;">Или скопируйте эту ссылку в браузер:<br>${resetUrl}</p>
          <p style="color: #999; font-size: 12px; margin-top: 24px;">Ссылка действительна 1 час. Если вы не запрашивали сброс пароля, проигнорируйте это письмо.</p>
        </div>
      `
    });
    
    console.log(`Password reset email sent to ${email}`);
    res.json({ message: 'Письмо отправлено на ' + email });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Reset password
app.post('/api/auth/reset', async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ error: 'Неверные данные' });
    const user = await pool.query('SELECT id FROM users WHERE reset_token = $1 AND reset_expires > NOW()', [token]);
    if (user.rows.length === 0) return res.status(400).json({ error: 'Ссылка недействительна или истекла' });
    const hash = await bcrypt.hash(password, 10);
    await pool.query('UPDATE users SET password = $1, reset_token = NULL, reset_expires = NULL WHERE id = $2', [hash, user.rows[0].id]);
    res.json({ message: 'Пароль успешно изменён' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ========== SURVEYS ==========

// Get all surveys (with filters)
app.get('/api/surveys', async (req, res) => {
  try {
    const { format, gender, city, business, search } = req.query;
    let sql = `SELECT s.*, u.first_name, u.last_name, u.role as author_role,
      (SELECT COUNT(*) FROM comments WHERE survey_id = s.id) as comment_count
      FROM surveys s JOIN users u ON s.author_id = u.id WHERE 1=1`;
    const params = [];
    let paramCount = 0;
    
    if (format) {
      const formats = format.split(',');
      sql += ` AND s.format IN (${formats.map((_, i) => `${++paramCount}`).join(',')})`;
      params.push(...formats);
    }
    if (gender) {
      sql += ` AND (s.gender = ${++paramCount} OR s.gender = 'all')`;
      params.push(gender);
    }
    if (city) {
      const cities = city.split(',');
      sql += ` AND s.city IN (${cities.map((_, i) => `${++paramCount}`).join(',')})`;
      params.push(...cities);
    }
    if (business === 'true') sql += ' AND s.is_business = 1';
    if (search) {
      sql += ` AND (s.title ILIKE ${++paramCount} OR s.description ILIKE ${paramCount})`;
      params.push(`%${search}%`);
    }
    sql += ' ORDER BY s.is_pinned DESC, s.created_at DESC';
    
    const result = await pool.query(sql, params);
    res.json(result.rows.map(r => ({
      id: r.id, t: r.title, f: r.format, g: r.gender, c: r.city,
      b: !!r.is_business, r: r.reward, d: r.duration, a: r.address,
      age: r.age_range, ds: r.description, ai: r.author_id,
      an: r.first_name + ' ' + r.last_name, ar: r.author_role,
      cm: parseInt(r.comment_count),
      p: !!r.is_pinned,
      dt: r.created_at.toISOString()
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
      `SELECT c.*, u.first_name, u.last_name, ru.first_name as rt_first, ru.last_name as rt_last
       FROM comments c
       JOIN users u ON c.user_id = u.id
       LEFT JOIN users ru ON c.reply_to = ru.id
       WHERE c.survey_id = $1 ORDER BY c.created_at`,
      [req.params.id]
    );
    
    res.json({
      id: row.id, t: row.title, f: row.format, g: row.gender, c: row.city,
      b: !!row.is_business, r: row.reward, d: row.duration, a: row.address,
      age: row.age_range, ds: row.description, ai: row.author_id,
      an: row.first_name + ' ' + row.last_name, ar: row.author_role,
      dt: row.created_at.toISOString(),
      cm: commentsResult.rows.map(c => ({ 
        id: c.id, 
        au: c.first_name + ' ' + c.last_name, 
        ui: c.user_id,
        tx: c.text, 
        rt: c.reply_to || null,
        rta: c.rt_first ? c.rt_first + ' ' + c.rt_last : null,
        dt: c.created_at.toISOString() 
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
    const { text, replyTo } = req.body;
    if (!text || !text.trim()) return res.status(400).json({ error: 'Введите текст' });
    if (text.trim().length > 2000) return res.status(400).json({ error: 'Слишком длинный комментарий (макс. 2000 символов)' });
    
    // Anti-spam: max 5 comments per minute per user
    const recent = await pool.query(
      `SELECT COUNT(*) as count FROM comments WHERE user_id = $1 AND created_at > NOW() - INTERVAL '1 minute'`,
      [req.user.id]
    );
    if (parseInt(recent.rows[0].count) >= 5) {
      return res.status(429).json({ error: 'Слишком часто. Подождите минуту перед следующим комментарием.' });
    }
    
    const result = await pool.query(
      'INSERT INTO comments (survey_id, user_id, text, reply_to) VALUES ($1, $2, $3, $4) RETURNING id',
      [req.params.id, req.user.id, text.trim(), replyTo || null]
    );
    
    const userResult = await pool.query('SELECT first_name, last_name FROM users WHERE id = $1', [req.user.id]);
    const user = userResult.rows[0];
    
    // Notify survey author and replied-to user (if not themselves)
    const surveyRes = await pool.query('SELECT author_id, title FROM surveys WHERE id = $1', [req.params.id]);
    if (surveyRes.rows.length > 0) {
      const authorId = surveyRes.rows[0].author_id;
      const surveyTitle = surveyRes.rows[0].title;
      const commenterName = user.first_name + ' ' + user.last_name;
      
      const notifyUsers = new Set([authorId]);
      if (replyTo) {
        const origComment = await pool.query('SELECT user_id FROM comments WHERE id = $1', [replyTo]);
        if (origComment.rows.length > 0) notifyUsers.add(origComment.rows[0].user_id);
      }
      
      for (const uid of notifyUsers) {
        if (uid !== req.user.id) {
          const msg = replyTo
            ? `${commenterName} ответил(а) на ваш комментарий в опросе «${surveyTitle}»`
            : (uid === authorId
              ? `${commenterName} прокомментировал(а) ваш опрос «${surveyTitle}»`
              : `${commenterName} ответил(а) на ваш комментарий в опросе «${surveyTitle}»`);
          await pool.query(
            'INSERT INTO notifications (user_id, survey_id, comment_id, text) VALUES ($1, $2, $3, $4)',
            [uid, req.params.id, result.rows[0].id, msg]
          );
        }
      }
    }
    
    res.json({ 
      id: result.rows[0].id, 
      au: user.first_name + ' ' + user.last_name, 
      ui: req.user.id,
      tx: text.trim(), 
      rt: replyTo || null,
      dt: new Date().toISOString() 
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

// ========== PROFILE ==========

// Update profile
app.put('/api/profile', auth, async (req, res) => {
  try {
    const { firstName, lastName } = req.body;
    if (!firstName || !lastName) return res.status(400).json({ error: 'Заполните имя и фамилию' });
    
    await pool.query(
      'UPDATE users SET first_name = $1, last_name = $2 WHERE id = $3',
      [firstName, lastName, req.user.id]
    );
    
    res.json({ message: 'Профиль обновлён', user: { firstName, lastName } });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Get user comments
app.get('/api/profile/comments', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.*, s.title as survey_title 
       FROM comments c 
       JOIN surveys s ON c.survey_id = s.id 
       WHERE c.user_id = $1 
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );
    
    res.json(result.rows.map(r => ({
      id: r.id,
      surveyId: r.survey_id,
      surveyTitle: r.survey_title,
      text: r.text,
      date: r.created_at.toISOString()
    })));
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Get user surveys
app.get('/api/profile/surveys', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT s.*, 
        (SELECT COUNT(*) FROM comments WHERE survey_id = s.id) as comment_count
       FROM surveys s 
       WHERE s.author_id = $1 
       ORDER BY s.created_at DESC`,
      [req.user.id]
    );
    
    res.json(result.rows.map(r => ({
      id: r.id, t: r.title, f: r.format, g: r.gender, c: r.city,
      b: !!r.is_business, r: r.reward, d: r.duration, a: r.address,
      age: r.age_range, ds: r.description, ai: r.author_id,
      cm: parseInt(r.comment_count),
      dt: r.created_at.toISOString()
    })));
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ========== COMMENTS MANAGEMENT ==========

// Update comment
app.put('/api/comments/:id', auth, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) return res.status(400).json({ error: 'Введите текст' });
    
    const checkResult = await pool.query('SELECT user_id FROM comments WHERE id = $1', [req.params.id]);
    if (checkResult.rows.length === 0) return res.status(404).json({ error: 'Комментарий не найден' });
    if (checkResult.rows[0].user_id !== req.user.id) return res.status(403).json({ error: 'Можно редактировать только свои комментарии' });
    
    await pool.query('UPDATE comments SET text = $1 WHERE id = $2', [text.trim(), req.params.id]);
    res.json({ message: 'Комментарий обновлён' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Delete comment
app.delete('/api/comments/:id', auth, async (req, res) => {
  try {
    const checkResult = await pool.query('SELECT user_id FROM comments WHERE id = $1', [req.params.id]);
    if (checkResult.rows.length === 0) return res.status(404).json({ error: 'Комментарий не найден' });
    if (checkResult.rows[0].user_id !== req.user.id) return res.status(403).json({ error: 'Можно удалять только свои комментарии' });
    
    await pool.query('DELETE FROM comments WHERE id = $1', [req.params.id]);
    res.json({ message: 'Комментарий удалён' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ========== FAVORITES ==========

// Get user favorites
app.get('/api/favorites', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT s.*, u.first_name, u.last_name, u.role as author_role,
        (SELECT COUNT(*) FROM comments WHERE survey_id = s.id) as comment_count
       FROM surveys s 
       JOIN users u ON s.author_id = u.id 
       JOIN favorites f ON f.survey_id = s.id 
       WHERE f.user_id = $1 
       ORDER BY f.created_at DESC`,
      [req.user.id]
    );
    
    res.json(result.rows.map(r => ({
      id: r.id, t: r.title, f: r.format, g: r.gender, c: r.city,
      b: !!r.is_business, r: r.reward, d: r.duration, a: r.address,
      age: r.age_range, ds: r.description, ai: r.author_id,
      an: r.first_name + ' ' + r.last_name, ar: r.author_role,
      cm: parseInt(r.comment_count),
      dt: r.created_at.toISOString()
    })));
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Toggle favorite
app.post('/api/favorites/:surveyId', auth, async (req, res) => {
  try {
    const surveyId = parseInt(req.params.surveyId, 10);
    const existing = await pool.query(
      'SELECT id FROM favorites WHERE user_id = $1 AND survey_id = $2',
      [req.user.id, surveyId]
    );
    
    if (existing.rows.length > 0) {
      await pool.query('DELETE FROM favorites WHERE id = $1', [existing.rows[0].id]);
      res.json({ favorited: false });
    } else {
      await pool.query(
        'INSERT INTO favorites (user_id, survey_id) VALUES ($1, $2)',
        [req.user.id, surveyId]
      );
      res.json({ favorited: true });
    }
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ========== NOTIFICATIONS ==========

// Get user notifications
app.get('/api/notifications', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT n.*, s.title as survey_title 
       FROM notifications n 
       JOIN surveys s ON n.survey_id = s.id 
       WHERE n.user_id = $1 
       ORDER BY n.created_at DESC 
       LIMIT 50`,
      [req.user.id]
    );
    
    res.json(result.rows.map(r => ({
      id: r.id,
      surveyId: r.survey_id,
      surveyTitle: r.survey_title,
      text: r.text,
      isRead: !!r.is_read,
      date: r.created_at.toISOString()
    })));
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Mark notification as read
app.put('/api/notifications/:id/read', auth, async (req, res) => {
  try {
    await pool.query(
      'UPDATE notifications SET is_read = 1 WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Отметка обновлена' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Mark all notifications as read
app.put('/api/notifications/read-all', auth, async (req, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read = 1 WHERE user_id = $1', [req.user.id]);
    res.json({ message: 'Все уведомления прочитаны' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ========== REPORTS ==========

// Create report
app.post('/api/reports', auth, async (req, res) => {
  try {
    const { targetType, targetId, subject, message, imageUrl } = req.body;
    if (!targetType || !targetId || !subject || !message) {
      return res.status(400).json({ error: 'Заполните все обязательные поля' });
    }
    
    await pool.query(
      `INSERT INTO reports (reporter_id, target_type, target_id, subject, message, image_url)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [req.user.id, targetType, targetId, subject, message, imageUrl || null]
    );
    
    // Send email notification
    await resend.emails.send({
      from: 'Опросы для всей семьи <onboarding@resend.dev>',
      to: 'Partofyou12@yandex.ru',
      subject: `Жалоба: ${subject}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2E7D4F;">Новая жалоба</h2>
          <p><strong>Тип:</strong> ${targetType === 'survey' ? 'Опрос' : 'Комментарий'}</p>
          <p><strong>ID:</strong> ${targetId}</p>
          <p><strong>Тема:</strong> ${subject}</p>
          <p><strong>Сообщение:</strong></p>
          <p>${message}</p>
          ${imageUrl ? `<p><strong>Изображение:</strong> <a href="${imageUrl}">${imageUrl}</a></p>` : ''}
        </div>
      `
    });
    
    res.json({ message: 'Жалоба отправлена' });
  } catch (err) {
    console.error('Report error:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ========== ADMIN ==========

const adminAuth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Нет токена' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    if (req.user.email !== 'Partofyou12@yandex.ru') {
      return res.status(403).json({ error: 'Доступ только для админа' });
    }
    next();
  } catch {
    res.status(401).json({ error: 'Недействительный токен' });
  }
};

// Get all reports
app.get('/api/admin/reports', adminAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, u.first_name, u.last_name, u.email as reporter_email
       FROM reports r 
       JOIN users u ON r.reporter_id = u.id 
       ORDER BY r.created_at DESC`
    );
    
    res.json(result.rows.map(r => ({
      id: r.id,
      reporterName: r.first_name + ' ' + r.last_name,
      reporterEmail: r.reporter_email,
      targetType: r.target_type,
      targetId: r.target_id,
      subject: r.subject,
      message: r.message,
      imageUrl: r.image_url,
      status: r.status,
      date: r.created_at.toISOString().split('T')[0]
    })));
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Update report status
app.put('/api/admin/reports/:id', adminAuth, async (req, res) => {
  try {
    const { status } = req.body;
    await pool.query('UPDATE reports SET status = $1 WHERE id = $2', [status, req.params.id]);
    res.json({ message: 'Статус обновлён' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Delete survey (admin)
app.delete('/api/admin/surveys/:id', adminAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM comments WHERE survey_id = $1', [req.params.id]);
    await pool.query('DELETE FROM surveys WHERE id = $1', [req.params.id]);
    res.json({ message: 'Опрос удалён' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Pin/unpin survey (admin)
app.put('/api/admin/surveys/:id/pin', adminAuth, async (req, res) => {
  try {
    const { pinned } = req.body;
    await pool.query('UPDATE surveys SET is_pinned = $1 WHERE id = $2', [pinned ? 1 : 0, req.params.id]);
    res.json({ message: pinned ? 'Опрос закреплён' : 'Опрос откреплён' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Block/unblock user (admin)
app.put('/api/admin/users/:id/block', adminAuth, async (req, res) => {
  try {
    const { blocked } = req.body;
    await pool.query('UPDATE users SET is_blocked = $1 WHERE id = $2', [blocked ? 1 : 0, req.params.id]);
    res.json({ message: blocked ? 'Пользователь заблокирован' : 'Пользователь разблокирован' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Get all users (admin)
app.get('/api/admin/users', adminAuth, async (req, res) => {
  try {
    const result = await pool.query('SELECT id, first_name, last_name, email, role, is_blocked, created_at FROM users ORDER BY created_at DESC');
    res.json(result.rows.map(r => ({
      id: r.id,
      firstName: r.first_name,
      lastName: r.last_name,
      email: r.email,
      role: r.role,
      isBlocked: !!r.is_blocked,
      date: r.created_at.toISOString()
    })));
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Delete own profile
app.delete('/api/profile', auth, async (req, res) => {
  try {
    await pool.query('DELETE FROM comments WHERE user_id = $1', [req.user.id]);
    await pool.query('DELETE FROM favorites WHERE user_id = $1', [req.user.id]);
    await pool.query('DELETE FROM notifications WHERE user_id = $1', [req.user.id]);
    await pool.query('DELETE FROM reports WHERE reporter_id = $1', [req.user.id]);
    await pool.query('DELETE FROM surveys WHERE author_id = $1', [req.user.id]);
    await pool.query('DELETE FROM users WHERE id = $1', [req.user.id]);
    res.json({ message: 'Профиль удалён' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Delete comment (admin)
app.delete('/api/admin/comments/:id', adminAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM comments WHERE id = $1', [req.params.id]);
    res.json({ message: 'Комментарий удалён' });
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