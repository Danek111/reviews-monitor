const { chromium } = require('playwright');
const crypto = require('crypto');
const Review = require('../models/Review');

const URLS = [
    {
        url: "https://2gis.ru/elabuga/firm/70000001051032213/tab/reviews",
        company_name: "Алабуга Политех"
    },
    {
        url: "https://2gis.ru/elabuga/firm/70000001006805254/tab/reviews?m=52.067809%2C55.835517%2F16",
        company_name: "ОЭЗ Алабуга"
    }
];

function parseRussianDate(dateStr) {
    if (!dateStr || dateStr === 'Нет даты') return new Date();
    let cleanStr = dateStr.replace('отредактирован', '').replace(',', '').trim().toLowerCase();
    const now = new Date();
    if (cleanStr.includes('сегодня')) return now;
    if (cleanStr.includes('вчера')) return new Date(now.setDate(now.getDate() - 1));

    const months = {
        'января': '01', 'февраля': '02', 'марта': '03', 'апреля': '04',
        'мая': '05', 'июня': '06', 'июля': '07', 'августа': '08',
        'сентября': '09', 'октября': '10', 'ноября': '11', 'декабря': '12'
    };
    const parts = cleanStr.split(' ');
    if (parts.length >= 3) {
        const day = parts[0].padStart(2, '0');
        const month = months[parts[1]] || '01';
        const year = parts[2];
        return new Date(`${year}-${month}-${day}`);
    }
    return new Date();
}

function generateReviewHash(author, dateRaw, text) {
    const rawString = `${author}|${dateRaw}|${text ? text.substring(0, 100) : ''}`.toLowerCase().trim();
    return crypto.createHash('md5').update(rawString).digest('hex');
}

async function scrape2Gis() {
    console.log('🚀 [2GIS] Запуск (Режим колеса мыши)...');

    await Review.sync();

    const browser = await chromium.launch({
        headless: false, // Видно глазами
        args: ['--disable-blink-features=AutomationControlled', '--start-maximized']
    });

    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();

    for (const site of URLS) {
        console.log(`\n${'='.repeat(40)}`);
        console.log(`🏢 Компания: ${site.company_name}`);

        try {
            // 1. ИСПРАВЛЕНИЕ ТАЙМАУТА: Ждем только загрузки DOM, а не всей сети
            await page.goto(site.url, { waitUntil: 'domcontentloaded', timeout: 60000 });

            console.log("⏳ Жду прогрузки элементов...");
            // Ждем конкретно появления карточек отзывов (до 15 сек)
            try {
                await page.waitForSelector('div._1k5soqfl', { timeout: 15000 });
            } catch (e) {
                console.log("⚠️ Карточки не появились сразу, жду еще...");
                await page.waitForTimeout(5000);
            }

            // Закрываем куки, если мешают
            try {
                const cookieBtn = page.getByText('Принять', { exact: true });
                if (await cookieBtn.isVisible()) await cookieBtn.click();
            } catch (e) {}

            console.log("🖱️ Навожу мышь на список отзывов...");

            // Наводим мышь на левую часть экрана (где обычно список в 2GIS)
            // Координаты: X=400 (левая панель), Y=500 (середина высоты)
            await page.mouse.move(400, 500);

            console.log("📜 Начинаю крутить колесо...");

            let previousCount = 0;
            let noChangeCount = 0;
            const maxNoChange = 20; // Ждем дольше, так как подгрузка может тупить
            let loop = 0;

            while (true) {
                loop++;

                // Эмулируем прокрутку колесом мыши (DeltaY)
                // Крутим сильно (5000 пикселей вниз)
                await page.mouse.wheel(0, 5000);

                // Даем сайту время на подгрузку (важно!)
                await page.waitForTimeout(500);

                // Каждые 10 прокруток проверяем количество
                if (loop % 5 === 0) {
                    const currentCount = await page.locator('div._1k5soqfl').count();

                    if (currentCount === previousCount) {
                        noChangeCount++;
                        process.stdout.write(`.`); // Ждем
                    } else {
                        noChangeCount = 0; // Сброс, если нашли новые
                        process.stdout.write(`\r   🔄 Загружено: ${currentCount} `);
                    }
                    previousCount = currentCount;

                    // Если долго нет новых — пробуем нажать кнопку "Показать еще" (иногда бывает)
                    if (noChangeCount > 5) {
                        const showMore = page.locator("div").filter({ hasText: /^Показать ещ|^Ещё отзывы/ }).first();
                        if (await showMore.isVisible()) {
                            await showMore.click();
                            noChangeCount = 0; // Сброс
                        }
                    }

                    // Выход, если совсем ничего не меняется
                    if (noChangeCount >= maxNoChange) {
                        console.log(`\n🏁 Список загружен полностью (${currentCount} шт).`);
                        break;
                    }
                }
            }

            console.log("\n🛠️  Сбор данных...");

            const reviews = await page.evaluate(() => {
                const cards = document.querySelectorAll('div._1k5soqfl');
                const data = [];
                cards.forEach(card => {
                    const author = card.querySelector('span._16s5yj36')?.innerText.trim() || 'Аноним';
                    // Ищем текст (класс может меняться, берем по контексту)
                    const textDiv = card.querySelector('div._49x36f') || card.querySelector('div._1n8h0 gk');
                    const text = textDiv?.innerText.trim() || '';

                    const dateRaw = card.querySelector('div._a5f6uz')?.innerText.trim() || 'Нет даты';
                    let rating = 0;
                    card.querySelectorAll('div._92aljh svg').forEach(star => {
                        if (star.getAttribute('fill') === '#ffb81c') rating++;
                    });
                    data.push({ author, text, dateRaw, rating });
                });
                return data;
            });

            console.log(`📦 Извлечено ${reviews.length} отзывов. Сохраняю...`);

            let newCount = 0;
            for (const item of reviews) {
                const externalId = generateReviewHash(item.author, item.dateRaw, item.text);
                const existingReview = await Review.findOne({ where: { external_id: externalId, source: '2gis' } });

                if (!existingReview) {
                    await Review.create({
                        external_id: externalId,
                        source: '2gis',
                        company_name: site.company_name,
                        rating: item.rating,
                        content: item.text,
                        author_name: item.author,
                        created_at_source: parseRussianDate(item.dateRaw),
                        status: 'new',
                        archived: false
                    });
                    newCount++;
                } else {
                    if (!existingReview.company_name || existingReview.company_name === 'General') {
                        await existingReview.update({ company_name: site.company_name });
                    }
                }
            }
            console.log(`✅ [${site.company_name}] +${newCount} новых.`);

        } catch (e) {
            console.error(`❌ Ошибка [${site.company_name}]:`, e.message);
        }
    }

    await browser.close();
    console.log("🤖 Готово.");
}

module.exports = { scrape2Gis };

scrape2Gis();