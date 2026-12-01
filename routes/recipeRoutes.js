const express = require('express');
const router = express.Router();
const db = require('../config/db');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/images/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

router.get('/', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT r.id, r.title, r.description, r.image, r.cooking_time, r.servings, 
                   c.name AS category
            FROM recipes r
            LEFT JOIN categories c ON r.category_id = c.id
            ORDER BY r.id
        `);

        const recipes = result.rows;

        for (let recipe of recipes) {
            const ingResult = await db.query(`
                SELECT i.name
                FROM recipe_ingredients ri
                JOIN ingredients i ON ri.ingredient_id = i.id
                WHERE ri.recipe_id = $1
            `, [recipe.id]);
            
            recipe.ingredients_list = ingResult.rows.map(row => row.name.toLowerCase());
        }

        res.json(recipes);
    } catch (error) {
        console.error('Ошибка при получении рецептов:', error);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

router.get('/my/:email', async (req, res) => {
    try {
        const { email } = req.params;

        const userResult = await db.query('SELECT id FROM users WHERE email = $1', [email]);
        if (userResult.rows.length === 0) {
            return res.status(404).json({ message: 'Пользователь не найден' });
        }

        const userId = userResult.rows[0].id;

        const result = await db.query(`
            SELECT r.id, r.title, r.description, r.image, r.cooking_time, r.servings, 
                   r.instructions, r.category_id, c.name AS category
            FROM recipes r
            LEFT JOIN categories c ON r.category_id = c.id
            WHERE r.user_id = $1
            ORDER BY r.id DESC
        `, [userId]);

        const recipes = result.rows;

        for (let recipe of recipes) {
            const ingResult = await db.query(`
                SELECT i.name, ri.amount
                FROM recipe_ingredients ri
                JOIN ingredients i ON ri.ingredient_id = i.id
                WHERE ri.recipe_id = $1
            `, [recipe.id]);
            
            recipe.ingredients = ingResult.rows.map(row => `${row.name} — ${row.amount}`);
            recipe.steps = recipe.instructions ? recipe.instructions.split('.').filter(s => s.trim()) : [];
        }

        res.json(recipes);
    } catch (error) {
        console.error('Ошибка при получении моих рецептов:', error);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const recipeResult = await db.query(`
            SELECT r.id, r.title, r.description, r.image, r.cooking_time, r.servings, 
                   r.instructions, r.category_id, c.name AS category
            FROM recipes r
            LEFT JOIN categories c ON r.category_id = c.id
            WHERE r.id = $1
        `, [id]);

        if (recipeResult.rows.length === 0) {
            return res.status(404).json({ message: 'Рецепт не найден' });
        }

        const recipe = recipeResult.rows[0];

        const ingredientsResult = await db.query(`
            SELECT i.name, ri.amount
            FROM recipe_ingredients ri
            JOIN ingredients i ON ri.ingredient_id = i.id
            WHERE ri.recipe_id = $1
        `, [id]);

        recipe.ingredients = ingredientsResult.rows.map(row => `${row.name} — ${row.amount}`);
        recipe.steps = recipe.instructions ? recipe.instructions.split('.').filter(s => s.trim()) : [];

        res.json(recipe);
    } catch (error) {
        console.error('Ошибка при получении рецепта:', error);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

router.post('/', upload.single('image'), async (req, res) => {
    try {
        const { 
            title, description, cooking_time, servings, 
            instructions, ingredients, email, category_id
        } = req.body;

        const image = req.file ? req.file.filename : 'recipe-default.png';

        const userResult = await db.query('SELECT id FROM users WHERE email = $1', [email]);
        let userId = userResult.rows.length > 0 ? userResult.rows[0].id : 1; 

        const categoryId = category_id || 2; 

        const newRecipe = await db.query(
            `INSERT INTO recipes 
            (user_id, category_id, title, description, image, cooking_time, servings, instructions) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
            RETURNING id`,
            [userId, categoryId, title, description, image, cooking_time, servings, instructions]
        );

        const recipeId = newRecipe.rows[0].id;

        let parsedIngredients = [];
        try {
            parsedIngredients = JSON.parse(ingredients);
        } catch (e) {
            console.error("Ошибка парсинга ингредиентов:", e);
        }

        if (Array.isArray(parsedIngredients)) {
            for (let ing of parsedIngredients) {
                const ingResult = await db.query(
                    'INSERT INTO ingredients (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id',
                    [ing.name]
                );
                const ingredientId = ingResult.rows[0].id;

                await db.query(
                    'INSERT INTO recipe_ingredients (recipe_id, ingredient_id, amount) VALUES ($1, $2, $3)',
                    [recipeId, ingredientId, ing.amount]
                );
            }
        }

        res.status(201).json({ message: 'Рецепт успешно добавлен', id: recipeId });
    } catch (error) {
        console.error('Ошибка при создании рецепта:', error);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

router.put('/:id', upload.single('image'), async (req, res) => {
    try {
        const { id } = req.params;
        const { 
            title, description, cooking_time, servings, 
            instructions, ingredients, category_id
        } = req.body;

        let image = null;
        if (req.file) {
            image = req.file.filename;
        }

        const categoryId = category_id || 2;

        const updateQuery = image 
            ? `UPDATE recipes SET title = $1, description = $2, cooking_time = $3, servings = $4, instructions = $5, category_id = $6, image = $7 WHERE id = $8`
            : `UPDATE recipes SET title = $1, description = $2, cooking_time = $3, servings = $4, instructions = $5, category_id = $6 WHERE id = $7`;
        
        const queryParams = image 
            ? [title, description, cooking_time, servings, instructions, categoryId, image, id]
            : [title, description, cooking_time, servings, instructions, categoryId, id];

        await db.query(updateQuery, queryParams);

        await db.query('DELETE FROM recipe_ingredients WHERE recipe_id = $1', [id]);

        let parsedIngredients = [];
        try {
            parsedIngredients = JSON.parse(ingredients);
        } catch (e) {
            console.error("Ошибка парсинга ингредиентов:", e);
        }

        if (Array.isArray(parsedIngredients)) {
            for (let ing of parsedIngredients) {
                const ingResult = await db.query(
                    'INSERT INTO ingredients (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id',
                    [ing.name]
                );
                const ingredientId = ingResult.rows[0].id;

                await db.query(
                    'INSERT INTO recipe_ingredients (recipe_id, ingredient_id, amount) VALUES ($1, $2, $3)',
                    [id, ingredientId, ing.amount]
                );
            }
        }

        res.json({ message: 'Рецепт обновлен' });
    } catch (error) {
        console.error('Ошибка обновления рецепта:', error);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query('DELETE FROM recipes WHERE id = $1 RETURNING id', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Рецепт не найден' });
        }

        res.json({ message: 'Рецепт удален' });
    } catch (error) {
        console.error('Ошибка при удалении рецепта:', error);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

module.exports = router;