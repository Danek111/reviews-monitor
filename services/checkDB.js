const Review = require('../models/Review');

async function check() {
    try {
        // Подключаемся и считаем количество
        const count = await Review.count();
        console.log(`\n📊 Всего отзывов в базе: ${count}`);

        if (count > 0) {
            // Показываем последние 3 отзыва
            const lastReviews = await Review.findAll({
                limit: 3,
                order: [['createdAt', 'DESC']]
            });

            console.log('\n📝 Последние 3 записи:');
            lastReviews.forEach(r => {
                console.log(`---`);
                console.log(`Автор: ${r.author_name}`);
                console.log(`Оценка: ${r.rating}⭐`);
                console.log(`Текст: ${r.content.substring(0, 50)}...`);
            });
        }
    } catch (e) {
        console.error('Ошибка чтения БД:', e);
    }
}

check();