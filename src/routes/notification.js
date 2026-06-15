const express = require('express');
const { Notification, VoiceSession, GroupMember, Group, User } = require('../models');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.get('/', authMiddleware, async (req, res) => {
  try {
    const { isRead, type, page = 1, limit = 20 } = req.query;
    const where = { userId: req.user.id };
    if (isRead !== undefined) where.isRead = isRead === 'true';
    if (type) where.type = type;
    const offset = (page - 1) * limit;
    const { rows, count } = await Notification.findAndCountAll({
      where, limit: parseInt(limit), offset, order: [['createdAt', 'DESC']],
    });
    res.json({ notifications: rows, total: count, unread: await Notification.count({ where: { userId: req.user.id, isRead: false } }) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/read', authMiddleware, async (req, res) => {
  try {
    const notification = await Notification.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!notification) return res.status(404).json({ error: '通知未找到' });
    await notification.update({ isRead: true });
    res.json(notification);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/read-all', authMiddleware, async (req, res) => {
  try {
    await Notification.update({ isRead: true }, { where: { userId: req.user.id, isRead: false } });
    res.json({ message: '已全部标记为已读' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', authMiddleware, async (req, res) => {
  try {
    const { userId, type, title, content, relatedId, relatedType } = req.body;
    const notification = await Notification.create({ userId, type, title, content, relatedId, relatedType });
    res.status(201).json(notification);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/voice-sessions', authMiddleware, async (req, res) => {
  try {
    const { groupId, title, scheduledAt, duration, meetingLink, chapterId } = req.body;
    const member = await GroupMember.findOne({ where: { groupId, userId: req.user.id } });
    if (!member || (member.role !== 'owner' && member.role !== 'admin')) {
      return res.status(403).json({ error: '无权安排语音讨论' });
    }
    const session = await VoiceSession.create({ groupId, title, scheduledAt, duration, meetingLink, chapterId, creatorId: req.user.id });
    const members = await GroupMember.findAll({ where: { groupId } });
    const notifications = members.map(m => ({
      userId: m.userId,
      type: 'voice_session',
      title: '语音讨论安排',
      content: `${title} 已安排在 ${new Date(scheduledAt).toLocaleString('zh-CN')}`,
      relatedId: session.id,
      relatedType: 'voice_session',
    }));
    await Notification.bulkCreate(notifications);
    res.status(201).json(session);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:groupId/voice-sessions', async (req, res) => {
  try {
    const sessions = await VoiceSession.findAll({
      where: { groupId: req.params.groupId },
      order: [['scheduledAt', 'ASC']],
    });
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/send-reminders', authMiddleware, async (req, res) => {
  try {
    const { groupId, type, title, content } = req.body;
    const member = await GroupMember.findOne({ where: { groupId, userId: req.user.id } });
    if (!member || (member.role !== 'owner' && member.role !== 'admin')) {
      return res.status(403).json({ error: '无权发送提醒' });
    }
    const members = await GroupMember.findAll({ where: { groupId } });
    const notifications = members.map(m => ({
      userId: m.userId,
      type: type || 'reminder',
      title: title || '读书提醒',
      content: content || '别忘了今日打卡哦！',
      relatedId: parseInt(groupId),
      relatedType: 'group',
    }));
    await Notification.bulkCreate(notifications);
    res.json({ message: `已向 ${members.length} 位成员发送提醒` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
