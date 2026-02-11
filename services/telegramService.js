const TelegramBot = require('node-telegram-bot-api')
require('dotenv').config();

const bot = process.env.TG_BOT_TOKEN ? new TelegramBot(process.env.TG_BOT_TOKEN, { polling: False}) : null;

const sendNotification = async (review) => {
    if (!bot) return;

    if (review.rating < 4){
        const text = `🚨 <b>Негатив (${review.source})</b>\n` +
            `Оценка: ${review.rating}⭐\n` +
            `Автор: ${review.author_name}\n` +
            `Отзыв: ${review.content}`;
        try {
            await bot.sendMessage(process.env.TG_CHAT_ID, text, {parse_mode: 'HTML'});
        } catch (e) {
            console.error('Ошибка отправки в Telegram', e.message);
        }
    }
};

module.exports = {sendNotification};