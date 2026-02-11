const { chromium } = require('playwright');

async function testParse(url) {
    console.log(`🕵️ Универсальный парсер: Иду на ${url}`);

    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
        const title = await page.title();

        let result = {
            title,
            url,
            detectedType: 'Unknown',
            contentSnippet: ''
        };

        // Простая логика определения сайта
        if (url.includes('2gis.ru')) {
            result.detectedType = '2GIS (Карточка)';
            // Попытка найти название компании
            const name = await page.locator('h1').first().innerText().catch(() => 'Не найдено');
            result.contentSnippet = `Компания: ${name}`;
        } else if (url.includes('yandex.ru/maps')) {
            result.detectedType = 'Яндекс.Карты';
            const name = await page.locator('h1').first().innerText().catch(() => 'Не найдено');
            result.contentSnippet = `Компания: ${name}`;
        } else {
            // Просто берем H1
            const h1 = await page.locator('h1').first().innerText().catch(() => 'Нет H1');
            result.contentSnippet = `Заголовок: ${h1}`;
        }

        return result;

    } catch (e) {
        throw new Error(`Ошибка парсинга: ${e.message}`);
    } finally {
        await browser.close();
    }
}

module.exports = { testParse };