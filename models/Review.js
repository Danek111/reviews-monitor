const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Review = sequelize.define('Review', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    external_id: { type: DataTypes.STRING, allowNull: false },
    source: { type: DataTypes.ENUM('yandex_maps', '2gis', 'dreamjob', 'google_maps'), allowNull: false },

    // --- НОВОЕ ПОЛЕ ---
    company_name: {
        type: DataTypes.STRING,
        defaultValue: 'General' // Значение по умолчанию
    },
    // ------------------

    rating: { type: DataTypes.INTEGER, validate: { min: 1, max: 5 } },
    content: { type: DataTypes.TEXT },
    author_name: { type: DataTypes.STRING },
    status: { type: DataTypes.ENUM('new', 'replied', 'reported', 'deleted'), defaultValue: 'new' },
    created_at_source: { type: DataTypes.DATE },
    archived: { type: DataTypes.BOOLEAN, defaultValue: false }
}, {
    timestamps: true,
    tableName: 'reviews'
});

module.exports = Review;