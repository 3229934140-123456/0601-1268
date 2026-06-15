const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Bookmark = sequelize.define('Bookmark', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  bookId: { type: DataTypes.INTEGER },
  chapterId: { type: DataTypes.INTEGER },
  excerpt: { type: DataTypes.TEXT },
  note: { type: DataTypes.TEXT },
  page: { type: DataTypes.INTEGER },
});

module.exports = Bookmark;
