const { Pool } = require('pg');

const db = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'cookly',
    password: '123456',
    port: 5432
});

db.connect((err, client, release) => {
    if (err) {
        return console.log('Ошибка подключения к базе данных:', err.message);
    }

    console.log('База данных Cookly подключена!');
    release();
});

module.exports = db;
