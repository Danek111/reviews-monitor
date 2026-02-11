const jwt = require('jsonwebtoken');
require('dotenv').config();

const SECRET_KEY = process.env.JWT_SECRET || 'secret_key_123';

module.exports = function (roles = []) {
    return function (req, res, next) {
        if (req.method === "OPTIONS") {
            next();
        }

        try {
            const token = req.headers.authorization.split(' ')[1];
            if (!token) {
                return res.status(403).json({message: "Пользователь не авторизован"});
            }

            const decodedData = jwt.verify(token, SECRET_KEY);
            req.user = decodedData;

            if (roles.length > 0 && !roles.includes(decodedData.role)) {
                return res.status(403).json({message: "Нет доступа (недостаточно прав)"});
            }

            next();
        } catch (e) {
            console.log(e);
            return res.status(403).json({message: "Пользователь не авторизован"});
        }
    }
};