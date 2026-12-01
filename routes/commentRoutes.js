const express = require('express');
const router = express.Router();
const db = require('../config/db');

router.get('/:recipeId', async (req, res) => {
    try {
        const { recipeId } = req.params;
        const result = await db.query(`
            SELECT c.id, c.text, c.rating, c.created_at, 
                   u.username AS name, u.email AS user_email, u.id AS user_id
            FROM comments c
            JOIN users u ON c.user_id = u.id
            WHERE c.recipe_id = $1
            ORDER BY c.created_at DESC
        `, [recipeId]);

        const comments = result.rows.map(c => ({ ...c, id: String(c.id) }));
        res.json(comments);
    } catch (error) {
        console.error('Ошибка при получении комментариев:', error);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

router.post('/', async (req, res) => {
    try {
        const { email, recipeId, text, rating } = req.body;

        if (!email || !text) {
            return res.status(400).json({ message: 'Не хватает данных' });
        }

        const userResult = await db.query('SELECT id FROM users WHERE email = $1', [email]);
        if (userResult.rows.length === 0) {
            return res.status(404).json({ message: 'Пользователь не найден' });
        }
        const userId = userResult.rows[0].id;

        const newComment = await db.query(
            'INSERT INTO comments (user_id, recipe_id, text, rating) VALUES ($1, $2, $3, $4) RETURNING id',
            [userId, recipeId, text, rating]
        );

        res.status(201).json({ message: 'Комментарий добавлен', id: newComment.rows[0].id });
    } catch (error) {
        console.error('Ошибка при добавлении комментария:', error);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM comments WHERE id = $1', [id]);
        res.json({ message: 'Комментарий удален' });
    } catch (error) {
        console.error('Ошибка при удалении комментария:', error);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

module.exports = router;