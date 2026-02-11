const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const SESSION_PATH = path.join(__dirname, '../2gis_session.json');

const COMPANY_URLS = {
    "Алабуга Политех": "https://2gis.ru/elabuga/firm/70000001051032213/tab/reviews",
    "ОЭЗ Алабуга": "https://2gis.ru/elabuga/firm/70000001006805254/tab/reviews?m=52.067809%2C55.835517%2F16"
};

const REASON_MAPPING = {
    'spam': /спам|реклам/i,
    'offtopic': /не был клиентом|опыт/i,
    'insult': /оскорблен|мат/i,
    'conflict': /конфликт|конкурент/i
};

async function sendReport(review, reasonKey) {
    if (!fs.existsSync(SESSION_PATH)) {
        throw new Error("Аккаунт не подключен. Зайдите в Настройки -> Интеграции.");
    }

    console.log(`🤖 Отправка жалобы на ${review.author_name}...`);

    const browser = await chromium.launch({
        headless: true, // Скрытый режим
        args: ['--disable-blink-features=AutomationControlled']
    });

    const context = await browser.newContext({
        storageState: SESSION_PATH,
        viewport: { width: 1920, height: 1080 }
    });

    const page = await context.newPage();

    try {
        const targetUrl = COMPANY_URLS[review.company_name] || COMPANY_URLS["Алабуга Политех"];
        await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });

        const searchText = review.content ? review.content.substring(0, 30) : review.author_name;
        const reviewCard = page.locator('div._1k5soqfl').filter({ hasText: searchText }).first();

        if (await reviewCard.count() === 0) throw new Error("Отзыв не найден на странице");

        // Клик по меню
        const menuBtn = reviewCard.locator('div[class*="_16431r3"], button').last();
        await menuBtn.click();

        // Клик "Пожаловаться"
        await page.getByText('Пожаловаться', { exact: false }).click();

        // Выбор причины
        const reasonRegex = REASON_MAPPING[reasonKey] || REASON_MAPPING['spam'];
        const reasonOption = page.locator('div').filter({ hasText: reasonRegex }).last();

        if (await reasonOption.count() > 0) {
            await reasonOption.click();
        } else {
            await page.locator('label').first().click();
        }

        // ОТПРАВИТЬ (Раскомментируй для боевого режима)
        // await page.getByRole('button', { name: 'Отправить' }).click();
        console.log("✅ Жалоба оформлена (тест).");

        return { success: true };

    } catch (e) {
        throw e;
    } finally {
        await browser.close();
    }
}

module.exports = { sendReport };