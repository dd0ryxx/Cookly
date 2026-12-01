const express = require('express');
const router = express.Router();
const db = require('../config/db');
const bcrypt = require('bcrypt');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/images/');
    },
    filename: (req, file, cb) => {
        cb(null, 'avatar_' + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

router.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Заполните все поля.' });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (cleanName.length < 2 || cleanEmail.length < 5 || password.length < 8) {
            return res.status(400).json({ message: 'Проверьте правильность введённых данных.' });
        }

        const userExists = await db.query('SELECT id FROM users WHERE LOWER(email) = $1', [cleanEmail]);
        if (userExists.rows.length > 0) {
            return res.status(400).json({ message: 'Пользователь с такой почтой уже существует.' });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const newUser = await db.query(
            `INSERT INTO users (username, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, username, email, avatar`,
            [cleanName, cleanEmail, passwordHash]
        );

        res.status(201).json(newUser.rows[0]);
    } catch (error) {
        console.error('Ошибка регистрации:', error);
        res.status(500).json({ message: 'Ошибка сервера при регистрации.' });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Введите почту и пароль.' });
        }

        const cleanEmail = email.trim().toLowerCase();

        const result = await db.query(
            `SELECT id, username, email, password_hash, avatar
             FROM users
             WHERE LOWER(email) = $1`,
            [cleanEmail]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ message: 'Неверная почта или пароль.' });
        }

        const user = result.rows[0];
        let passwordMatches = false;

        if (typeof user.password_hash === 'string' && user.password_hash.startsWith('$2')) {
            passwordMatches = await bcrypt.compare(password, user.password_hash);
        } else {
            passwordMatches = password === user.password_hash;
            if (passwordMatches) {
                const newHash = await bcrypt.hash(password, 10);
                await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, user.id]);
            }
        }

        if (!passwordMatches) {
            return res.status(401).json({ message: 'Неверная почта или пароль.' });
        }

        let avatarPath = user.avatar || null;
        if (avatarPath && !avatarPath.startsWith('images/')) {
            avatarPath = 'images/' + avatarPath;
        }

        res.json({
            id: user.id,
            username: user.username,
            email: user.email,
            avatar: avatarPath
        });
    } catch (error) {
        console.error('Ошибка входа:', error);
        res.status(500).json({ message: 'Ошибка сервера при входе.' });
    }
});

router.put('/profile', upload.single('avatar'), async (req, res) => {
    try {
        const { email, name, password } = req.body;
        if (!email) return res.status(400).json({ message: 'Не передан email' });

        let avatar = null;
        if (req.file) avatar = req.file.filename;

        const updateFields = [];
        const values = [];
        let counter = 1;

        if (name) {
            updateFields.push(`username = $${counter}`);
            values.push(name);
            counter++;
        }
        if (avatar) {
            updateFields.push(`avatar = $${counter}`);
            values.push(avatar);
            counter++;
        }
        if (password) {
            const passwordHash = await bcrypt.hash(password, 10);
            updateFields.push(`password_hash = $${counter}`);
            values.push(passwordHash);
            counter++;
        }

        if (updateFields.length === 0) return res.status(400).json({ message: 'Нет данных для обновления' });

        values.push(email);

        const result = await db.query(
            `UPDATE users SET ${updateFields.join(', ')} WHERE email = $${counter} RETURNING id, username, email, avatar`,
            values
        );

        if (result.rows.length === 0) return res.status(404).json({ message: 'Пользователь не найден' });

        let updatedUser = result.rows[0];
        if (updatedUser.avatar && !updatedUser.avatar.startsWith('images/')) {
            updatedUser.avatar = 'images/' + updatedUser.avatar;
        }

        res.json(updatedUser);
    } catch (error) {
        console.error('Ошибка обновления профиля:', error);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

module.exports = router;