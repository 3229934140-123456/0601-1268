const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Checkin = sequelize.define('Checkin', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  groupId: { type: DataTypes.INTEGER, allowNull: false },
  chapterId: { type: DataTypes.INTEGER },
  excerpt: { type: DataTypes.TEXT },
  reflection: { type: DataTypes.TEXT },
  checkinDate: { type: DataTypes.DATEONLY, allowNull: false },
});

module.exports = Checkin;
