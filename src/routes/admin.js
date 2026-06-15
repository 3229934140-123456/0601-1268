const express = require('express');
const { User, Group, GroupMember, Checkin, Topic, Comment, Like, sequelize } = require('../models');
const { Op } = require('sequelize');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

router.get('/leaderboard/:groupId', authMiddleware, async (req, res) => {
  try {
    const groupId = req.params.groupId;
    const { period = 'all' } = req.query;
    const dateFilter = {};
    const now = new Date();
    if (period === 'week') {
      dateFilter.checkinDate = { [Op.gte]: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] };
    } else if (period === 'month') {
      dateFilter.checkinDate = { [Op.gte]: new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0] };
    }
    const members = await GroupMember.findAll({
      where: { groupId },
      include: [{ model: User, as: 'user', attributes: ['id', 'username', 'nickname', 'avatar'] }],
    });
    const memberIds = members.map(m => m.userId);
    const checkinCounts = await Checkin.findAll({
      where: { groupId, userId: { [Op.in]: memberIds }, ...dateFilter },
      attributes: ['userId', [sequelize.fn('COUNT', sequelize.col('Checkin.id')), 'checkinCount']],
      group: ['userId'],
      raw: true,
    });
    const topicCounts = await Topic.findAll({
      where: { groupId, userId: { [Op.in]: memberIds } },
      attributes: ['userId', [sequelize.fn('COUNT', sequelize.col('Topic.id')), 'topicCount']],
      group: ['userId'],
      raw: true,
    });
    const topicIds = (await Topic.findAll({ where: { groupId }, attributes: ['id'], raw: true })).map(t => t.id);
    let commentCounts = [];
    if (topicIds.length > 0) {
      commentCounts = await Comment.findAll({
        where: { topicId: { [Op.in]: topicIds }, userId: { [Op.in]: memberIds } },
        attributes: ['userId', [sequelize.fn('COUNT', sequelize.col('Comment.id')), 'commentCount']],
        group: ['userId'],
        raw: true,
      });
    }
    const checkinMap = Object.fromEntries(checkinCounts.map(c => [c.userId, parseInt(c.checkinCount)]));
    const topicMap = Object.fromEntries(topicCounts.map(t => [t.userId, parseInt(t.topicCount)]));
    const commentMap = Object.fromEntries(commentCounts.map(c => [c.userId, parseInt(c.commentCount)]));
    const leaderboard = members.map(m => {
      const uid = m.userId;
      const checkinCount = checkinMap[uid] || 0;
      const topicCount = topicMap[uid] || 0;
      const commentCount = commentMap[uid] || 0;
      const activityScore = checkinCount * 2 + topicCount * 3 + commentCount;
      return {
        userId: uid,
        user: m.user,
        checkinCount,
        topicCount,
        commentCount,
        activityScore,
      };
    });
    leaderboard.sort((a, b) => b.activityScore - a.activityScore);
    res.json({ leaderboard, period });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/topics/:id/pin', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const topic = await Topic.findByPk(req.params.id);
    if (!topic) return res.status(404).json({ error: '话题未找到' });
    await topic.update({ isPinned: !topic.isPinned });
    res.json({ isPinned: topic.isPinned });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/stats', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const totalUsers = await User.count();
    const totalGroups = await Group.count();
    const activeGroups = await Group.count({ where: { status: 'active' } });
    const totalCheckins = await Checkin.count();
    const totalTopics = await Topic.count();
    const totalComments = await Comment.count();
    res.json({ totalUsers, totalGroups, activeGroups, totalCheckins, totalTopics, totalComments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
