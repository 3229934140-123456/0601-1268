const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Chapter = sequelize.define('Chapter', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  bookId: { type: DataTypes.INTEGER, allowNull: false },
  title: { type: DataTypes.STRING, allowNull: false },
  chapterNumber: { type: DataTypes.INTEGER, allowNull: false },
  content: { type: DataTypes.TEXT },
  startPage: { type: DataTypes.INTEGER },
  endPage: { type: DataTypes.INTEGER },
});

module.exports = Chapter;
