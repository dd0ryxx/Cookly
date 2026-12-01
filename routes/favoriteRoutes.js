const express = require('express');
const router = express.Router();
const db = require('../config/db');

router.get('/:email', async (req, res) => {
    try {
        const { email } = req.params;

        const result = await db.query(`
            SELECT r.id, r.title, r.image, r.cooking_time, r.servings, c.name AS category
            FROM favorites f
            JOIN users u ON f.user_id = u.id
            JOIN recipes r ON f.recipe_id = r.id
            LEFT JOIN categories c ON r.category_id = c.id
            WHERE u.email = $1
        `, [email]);

        res.json(result.rows);
    } catch (error) {
        console.error('Ошибка при получении избранного:', error);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

router.post('/', async (req, res) => {
    try {
        const { email, recipeId } = req.body;

        if (!email) {
            return res.status(400).json({ message: 'Не передан email' });
        }

        const userResult = await db.query('SELECT id FROM users WHERE email = $1', [email]);
        
        if (userResult.rows.length === 0) {
            return res.status(404).json({ message: 'Пользователь с таким email не найден в БД' });
        }

        const userId = userResult.rows[0].id;

        const check = await db.query('SELECT * FROM favorites WHERE user_id = $1 AND recipe_id = $2', [userId, recipeId]);
        
        if (check.rows.length > 0) {
            await db.query('DELETE FROM favorites WHERE user_id = $1 AND recipe_id = $2', [userId, recipeId]);
            return res.json({ message: 'Удалено из избранного', status: 'removed' });
        } else {
            await db.query('INSERT INTO favorites (user_id, recipe_id) VALUES ($1, $2)', [userId, recipeId]);
            return res.json({ message: 'Добавлено в избранное', status: 'added' });
        }
    } catch (error) {
        console.error('Ошибка при изменении избранного:', error);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

module.exports = router;