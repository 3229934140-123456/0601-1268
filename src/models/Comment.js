const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Comment = sequelize.define('Comment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  topicId: { type: DataTypes.INTEGER, allowNull: false },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  parentId: { type: DataTypes.INTEGER },
  quoteId: { type: DataTypes.INTEGER },
  content: { type: DataTypes.TEXT, allowNull: false },
  isSpoiler: { type: DataTypes.BOOLEAN, defaultValue: false },
  likeCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  isHighlighted: { type: DataTypes.BOOLEAN, defaultValue: false },
});

module.exports = Comment;
