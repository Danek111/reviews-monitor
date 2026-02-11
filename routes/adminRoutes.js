const express = require('express');
const router = express.Router();
const fs = require('fs');
const { openLoginWindow, sendStealthReport, INFO_FILE } = require('../services/twoGisService');

router.get('/admin/integration-status', (req, res) => {
    try {
        if (fs.existsSync(INFO_FILE)) {
            const data = fs.readFileSync(INFO_FILE, 'utf8');
            res.json(JSON.parse(data));
        } else {
            res.json({ connected: false, email: null });
        }
    } catch (e) {
        console.error(e);
        res.status(500).json({ connected: false, error: "Ошибка чтения файла статуса" });
    }
});

router.post('/admin/login-2gis', async (req, res) => {
    try {
        openLoginWindow(); // Запускает браузер (не ждем await, чтобы не блочить ответ)
        res.json({ message: "Браузер запущен. Войдите и закройте окно." });
    } catch (e) {
        res.status(500).json({ message: "Не удалось запустить Puppeteer" });
    }
});

router.post('/reviews/:id/report', async (req, res) => {
    const { id } = req.params;
    const { reason, comment } = req.body;

    console.log(`Получена жалоба на отзыв ID: ${id}. Причина: ${reason}`);

    if (!fs.existsSync(INFO_FILE)) {
        return res.status(401).json({ message: "Ошибка: Аккаунт 2ГИС не подключен. Зайдите в настройки." });
    }

    const result = await sendStealthReport(id, reason, comment);

    if (result.success) {
        res.json({ message: "Жалоба успешно отправлена в 2ГИС" });
    } else {
        res.status(500).json({ message: "Ошибка отправки: " + result.error });
    }
});

module.exports = router;