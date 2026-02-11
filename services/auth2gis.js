const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const SESSION_PATH = path.join(__dirname, '../2gis_session.json');

async function loginInteractive() {
    console.log('🔓 Открываю браузер для входа...');

    const browser = await chromium.launch({
        headless: false,
        args: ['--disable-blink-features=AutomationControlled', '--start-maximized']
    });

    const context = await browser.newContext({
        viewport: null,
        locale: 'ru-RU'
    });

    const page = await context.newPage();

    try {
        await page.goto('https://account.2gis.com/', { waitUntil: 'domcontentloaded' });
        console.log('⏳ Жду входа пользователя...');

        await page.waitForURL(url => url.toString().includes('2gis.ru'), { timeout: 180000 });

        console.log('✅ Вход выполнен! Сохраняю сессию...');
        await context.storageState({ path: SESSION_PATH });

        return { success: true, message: 'Аккаунт 2GIS успешно подключен!' };

    } catch (e) {
        console.error('Ошибка входа:', e);
        return { success: false, message: 'Время вышло или произошла ошибка.' };
    } finally {
        await browser.close();
    }
}

module.exports = { loginInteractive };