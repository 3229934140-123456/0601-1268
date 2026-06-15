const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Group = sequelize.define('Group', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT },
  bookId: { type: DataTypes.INTEGER, allowNull: false },
  creatorId: { type: DataTypes.INTEGER, allowNull: false },
  maxMembers: { type: DataTypes.INTEGER, defaultValue: 50 },
  currentChapter: { type: DataTypes.INTEGER, defaultValue: 1 },
  readingPace: { type: DataTypes.STRING, defaultValue: 'daily' },
  startDate: { type: DataTypes.DATE },
  endDate: { type: DataTypes.DATE },
  status: { type: DataTypes.STRING, defaultValue: 'active' },
  inviteCode: { type: DataTypes.STRING, unique: true },
});

module.exports = Group;
