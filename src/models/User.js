const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  username: { type: DataTypes.STRING, unique: true, allowNull: false },
  password: { type: DataTypes.STRING, allowNull: false },
  nickname: { type: DataTypes.STRING },
  avatar: { type: DataTypes.STRING },
  role: { type: DataTypes.STRING, defaultValue: 'member' },
  bio: { type: DataTypes.TEXT },
});

module.exports = User;
