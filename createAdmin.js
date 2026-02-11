const User = require('./models/User');
const sequelize = require('./config/database');

async function fix() {
    try {
        await sequelize.authenticate();
        await sequelize.sync();

        // Удаляем старого админа, если он кривой
        await User.destroy({ where: { username: 'admin' } });

        // Создаем свежего
        await User.create({
            username: 'admin',
            password: 'admin123', // Точно этот пароль
            role: 'admin'
        });

        console.log("✅ Админ пересоздан: Логин 'admin', Пароль 'admin123'");
    } catch (e) {
        console.error(e);
    }
}

fix();