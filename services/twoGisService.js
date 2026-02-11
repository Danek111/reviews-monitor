const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const fs = require('fs');
const path = require('path');

// Включаем режим невидимки
puppeteer.use(StealthPlugin());

// --- НАСТРОЙКИ ПУТЕЙ ---
// Создаем пути абсолютно, чтобы Node.js точно нашел папку
const USER_DATA_DIR = path.resolve(__dirname, '../user_data');
const PROFILE_PATH = path.join(USER_DATA_DIR, '2gis_profile');
const INFO_FILE = path.join(PROFILE_PATH, 'account_info.json');

// Вспомогательная функция: убедиться, что папка существует
function ensureDirectoryExistence(dirPath) {
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
        console.log(`📁 Создана папка: ${dirPath}`);
    }
}

/**
 * 1. ОТКРЫТИЕ ОКНА ДЛЯ ВХОДА
 * Запускает видимый браузер. Пользователь логинится сам.
 * При закрытии окна сохраняется файл статуса.
 */
async function openLoginWindow() {
    ensureDirectoryExistence(PROFILE_PATH);

    console.log('🚀 Запуск браузера для авторизации...');

    const browser = await puppeteer.launch({
        headless: false, // ВИДИМОЕ ОКНО
        userDataDir: PROFILE_PATH, // Сохраняем куки сюда
        defaultViewport: null,
        args: ['--start-maximized', '--no-sandbox']
    });

    try {
        const page = await browser.newPage();
        await page.goto('https://2gis.ru/', { waitUntil: 'networkidle2' });

        console.log('⏳ Ожидание действий пользователя (вход в аккаунт)...');

        // --- ЛОГИКА АВТО-ОПРЕДЕЛЕНИЯ ПОЧТЫ (ОПЦИОНАЛЬНО) ---
        // Каждые 2 секунды проверяем, не зашел ли юзер в профиль, чтобы украсть email для админки
        const emailCheckInterval = setInterval(async () => {
            if (!browser.isConnected()) {
                clearInterval(emailCheckInterval);
                return;
            }
            try {
                // Если URL похож на профиль
                if (page.url().includes('profile') || page.url().includes('id.2gis.ru')) {
                    const content = await page.content();
                    // Простая регулярка для поиска email на странице
                    const emails = content.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/);
                    if (emails && emails[0]) {
                        saveSessionInfo(emails[0]); // Сохраняем найденную почту
                        console.log(`✅ Обнаружен Email: ${emails[0]}`);
                        clearInterval(emailCheckInterval); // Больше не ищем
                    }
                }
            } catch (err) { /* игнорируем ошибки доступа к странице */ }
        }, 2000);

        // --- ОБРАБОТКА ЗАКРЫТИЯ БРАУЗЕРА ---
        browser.on('disconnected', () => {
            console.log('❌ Браузер закрыт пользователем.');
            // Если почту не нашли, сохраняем просто дату входа
            if (!fs.existsSync(INFO_FILE)) {
                saveSessionInfo('Подключено (Email скрыт)');
            }
        });

    } catch (e) {
        console.error('Ошибка в окне входа:', e);
    }
}

/**
 * Вспомогательная: Запись инфо-файла для фронтенда
 */
function saveSessionInfo(email) {
    const data = {
        connected: true,
        email: email,
        updatedAt: new Date().toISOString()
    };
    fs.writeFileSync(INFO_FILE, JSON.stringify(data, null, 2));
}

/**
 * 2. СКРЫТАЯ ОТПРАВКА ЖАЛОБЫ
 * Запускает headless-браузер, идет по ссылке, жалуется.
 */
async function sendStealthReport(reviewUrlOrId, reasonText, comment) {
    ensureDirectoryExistence(PROFILE_PATH);

    // Если передан просто ID, формируем ссылку (зависит от того, как парсер хранит ссылки)
    // Лучше всего, если reviewUrlOrId это полный URL на отзыв.
    // Если это ID, то ссылка может быть такой (примерная схема 2ГИС):
    const targetUrl = reviewUrlOrId.startsWith('http')
        ? reviewUrlOrId
        : `https://2gis.ru/reviews/${reviewUrlOrId}`; // Или формат .../firm/.../tab/reviews?reviewId=...

    console.log(`🤖 Робот начал работу по жалобе: ${targetUrl}`);

    const browser = await puppeteer.launch({
        headless: "new", // ПОЛНАЯ НЕВИДИМОСТЬ
        userDataDir: PROFILE_PATH, // Используем сохраненную сессию
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--window-size=1920,1080' // Эмуляция большого экрана
        ]
    });

    try {
        const page = await browser.newPage();

        // Маскируемся под обычного юзера
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36');

        await page.goto(targetUrl, { waitUntil: 'networkidle2', timeout: 60000 });

        // 1. Ищем кнопку "Пожаловаться"
        // Используем XPath, так как он надежнее ищет по тексту
        const reportBtnXPath = "//button[contains(., 'Пожаловаться')] | //div[contains(text(), 'Пожаловаться')]";
        await page.waitForXPath(reportBtnXPath, { timeout: 10000 });
        const [reportBtn] = await page.$x(reportBtnXPath);

        if (!reportBtn) throw new Error("Не нашел кнопку 'Пожаловаться'. Возможно, не залогинен?");

        // Скроллим к ней и кликаем
        await reportBtn.evaluate(b => b.click());

        // 2. Выбираем причину из списка
        // Ждем появления модалки
        const reasonXPath = `//div[contains(text(), '${reasonText}')]`;
        await page.waitForXPath(reasonXPath, { timeout: 5000 });
        const [reasonOption] = await page.$x(reasonXPath);

        if (reasonOption) {
            await reasonOption.click();
        } else {
            console.warn(`Причина '${reasonText}' не найдена, выбираем 'Нарушены другие правила'`);
            const [fallbackOption] = await page.$x("//div[contains(text(), 'Нарушены другие правила')]");
            if (fallbackOption) await fallbackOption.click();
        }

        // 3. Ввод текста комментария
        // Ищем textarea по плейсхолдеру (частичному совпадению)
        const textAreaSelector = 'textarea';
        await page.waitForSelector(textAreaSelector, { timeout: 5000 });
        await page.type(textAreaSelector, comment);

        // 4. Клик "Отправить"
        const submitBtnXPath = "//button[contains(., 'Отправить')]";
        const [submitBtn] = await page.$x(submitBtnXPath);

        if (submitBtn) {
            await submitBtn.click();
            // Ждем немного, чтобы запрос ушел
            await new Promise(r => setTimeout(r, 2000));
        } else {
            throw new Error("Не нашел кнопку отправки");
        }

        console.log('✅ Жалоба успешно отправлена!');
        return { success: true };

    } catch (e) {
        console.error('❌ Ошибка Puppeteer:', e.message);
        // Делаем скриншот ошибки для отладки (сохранится в корне проекта)
        await browser.pages().then(p => p[0].screenshot({ path: 'error_report.png' }));
        return { success: false, error: e.message };
    } finally {
        await browser.close();
    }
}

module.exports = { openLoginWindow, sendStealthReport, PROFILE_PATH, INFO_FILE };