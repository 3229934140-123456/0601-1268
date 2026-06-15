const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const VoiceSession = sequelize.define('VoiceSession', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  groupId: { type: DataTypes.INTEGER, allowNull: false },
  title: { type: DataTypes.STRING, allowNull: false },
  scheduledAt: { type: DataTypes.DATE, allowNull: false },
  duration: { type: DataTypes.INTEGER, defaultValue: 60 },
  meetingLink: { type: DataTypes.STRING },
  chapterId: { type: DataTypes.INTEGER },
  status: { type: DataTypes.STRING, defaultValue: 'scheduled' },
  creatorId: { type: DataTypes.INTEGER, allowNull: false },
});

module.exports = VoiceSession;
