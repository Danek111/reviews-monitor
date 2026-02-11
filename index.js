require('dotenv').config();
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');

// === КОНФИГУРАЦИЯ И МОДЕЛИ ===
const sequelize = require('./config/database');
const Review = require('./models/Review');
const User = require('./models/User'); // Модель пользователей

// === СЕРВИСЫ ===
const { loginInteractive } = require('./services/auth2gis');
const { sendReport } = require('./services/twoGisReporter');
const { testParse } = require('./services/universalParser');

const app = express();
const PORT = 3000;
const SECRET_KEY = 'super_secret_key_123';

app.use(cors());
app.use(express.json());

const authMiddleware = (roles = []) => {
    return (req, res, next) => {
        try {
            const token = req.headers.authorization?.split(' ')[1];
            if (!token) return res.status(401).json({ message: 'Нет токена' });

            const decoded = jwt.verify(token, SECRET_KEY);
            req.user = decoded;

            if (roles.length > 0 && !roles.includes(decoded.role)) {
                return res.status(403).json({ message: 'Нет доступа' });
            }

            next();
        } catch (e) {
            res.status(401).json({ message: 'Неверный токен' });
        }
    };
};

async function initDB() {
    try {
        await sequelize.authenticate();
        console.log('✅ Подключение к БД успешно.');

        await sequelize.sync({ alter: true });
        console.log('✅ Таблицы синхронизированы.');

        const admin = await User.findOne({ where: { username: 'admin' } });
        if (!admin) {
            await User.create({
                username: 'NewUser',
                password: 'admin123_f1',
                role: 'admin'
            });
            console.log('👑 Админ по умолчанию создан: NewUser / admin123_f1');
        }
    } catch (e) {
        console.error('❌ Ошибка инициализации БД:', e);
    }
}
initDB();

app.post('/auth/login', async (req, res) => {
    const { username, password } = req.body;

    const user = await User.findOne({ where: { username, password } });

    if (user) {
        const token = jwt.sign({
            id: user.id,
            username: user.username,
            role: user.role
        }, SECRET_KEY, { expiresIn: '24h' });
        return res.json({ token });
    }

    res.status(401).json({ message: 'Неверный логин или пароль' });
});

app.get('/api/reviews', authMiddleware(['admin', 'manager', 'user']), async (req, res) => {
    const reviews = await Review.findAll({ order: [['created_at_source', 'DESC']] });
    res.json(reviews);
});

app.get('/api/analytics', authMiddleware(['admin', 'manager', 'user']), async (req, res) => {
    try {
        const reviews = await Review.findAll();

        const total = reviews.length;
        const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
        const avgRating = total > 0 ? (totalRating / total).toFixed(1) : 0;

        const oneDayAgo = new Date();
        oneDayAgo.setDate(oneDayAgo.getDate() - 1);
        const negative24h = reviews.filter(r =>
            r.rating <= 3 && r.status === 'new' && new Date(r.created_at_source) > oneDayAgo
        ).length;

        const repliedCount = reviews.filter(r => r.status === 'replied').length;
        const responseRate = total > 0 ? Math.round((repliedCount / total) * 100) : 0;

        const sentimentMap = {};
        reviews.forEach(r => {
            const date = new Date(r.created_at_source).toLocaleDateString('ru-RU');
            if (!sentimentMap[date]) sentimentMap[date] = { positive: 0, neutral: 0, negative: 0 };

            if (r.rating >= 4) sentimentMap[date].positive++;
            else if (r.rating === 3) sentimentMap[date].neutral++;
            else sentimentMap[date].negative++;
        });

        const sources = {};
        reviews.forEach(r => {
            if (!sources[r.source]) sources[r.source] = { sum: 0, count: 0 };
            sources[r.source].sum += r.rating;
            sources[r.source].count += 1;
        });
        const sourceRatings = Object.keys(sources).map(key => ({
            source: key,
            avg: (sources[key].sum / sources[key].count).toFixed(1)
        }));

        res.json({
            widgets: { avgRating, responseRate, negative24h, total },
            sourceRatings,
            sentimentDynamics: sentimentMap,
            rawReviews: reviews
        });

    } catch (e) {
        console.error(e);
        res.status(500).json(e);
    }
});

app.post('/api/reviews/:id/report', authMiddleware(['admin', 'manager']), async (req, res) => {
    try {
        const { reason } = req.body; // Получаем причину (spam, insult...)
        const review = await Review.findByPk(req.params.id);

        if (!review) return res.status(404).json({ message: 'Отзыв не найден' });
        if (review.status === 'reported') return res.status(400).json({ message: 'Жалоба уже отправлена' });

        await sendReport(review, reason);

        await review.update({ status: 'reported' });

        res.json({ message: 'Жалоба успешно отправлена в 2GIS!' });
    } catch (e) {
        console.error(e);
        res.status(500).json({ message: 'Ошибка отправки: ' + e.message });
    }
});

app.post('/api/admin/login-2gis', authMiddleware(['admin']), async (req, res) => {
    try {
        // Запускает браузер на сервере, чтобы админ вошел руками
        const result = await loginInteractive();
        if (result.success) {
            res.json(result);
        } else {
            res.status(400).json(result);
        }
    } catch (e) {
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

app.get('/api/users', authMiddleware(['admin']), async (req, res) => {
    const users = await User.findAll({ attributes: ['id', 'username', 'role', 'createdAt'] });
    res.json(users);
});

app.post('/api/users', authMiddleware(['admin']), async (req, res) => {
    try {
        const { username, password, role } = req.body;
        const newUser = await User.create({ username, password, role });
        res.json(newUser);
    } catch (e) {
        res.status(400).json({ message: 'Ошибка создания (возможно, имя занято)' });
    }
});

app.delete('/api/users/:id', authMiddleware(['admin']), async (req, res) => {
    await User.destroy({ where: { id: req.params.id } });
    res.json({ message: 'Пользователь удален' });
});

app.post('/api/parser/test', authMiddleware(['admin', 'manager']), async (req, res) => {
    try {
        const { url } = req.body;
        if (!url) return res.status(400).json({ message: 'Нужна ссылка' });

        const result = await testParse(url);
        res.json(result);
    } catch (e) {
        res.status(500).json({ message: e.message });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на порту ${PORT}`);
    console.log(`🔗 http://localhost:${PORT}`);
});