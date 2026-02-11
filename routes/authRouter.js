const Router = require('express');
const router = new Router();
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const SECRET_KEY = process.env.JWT_SECRET || 'secret_key_123';

const generateAccessToken = (id, role) => {
    const payload = { id, role };
    return jwt.sign(payload, SECRET_KEY, { expiresIn: "24h" });
}

router.post('/registration', async (req, res) => {
    try {
        const { username, password, role } = req.body;
        const candidate = await User.findOne({ where: { username } });
        if (candidate) {
            return res.status(400).json({ message: "Пользователь уже существует" });
        }
        // Хешируем пароль
        const hashPassword = bcrypt.hashSync(password, 7);
        const user = await User.create({ username, role, password: hashPassword });
        return res.json({ message: "Пользователь создан" });
    } catch (e) {
        res.status(400).json({ message: "Ошибка регистрации" });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ where: { username } });
        if (!user) {
            return res.status(400).json({ message: "Пользователь не найден" });
        }
        const validPassword = bcrypt.compareSync(password, user.password);
        if (!validPassword) {
            return res.status(400).json({ message: "Введен неверный пароль" });
        }
        const token = generateAccessToken(user.id, user.role);
        return res.json({ token });
    } catch (e) {
        res.status(400).json({ message: "Ошибка входа" });
    }
});

module.exports = router;