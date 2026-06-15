const express = require('express');
const { Report, Comment, Topic, User, GroupMember } = require('../models');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

router.put('/topics/:id/spoiler', authMiddleware, async (req, res) => {
  try {
    const topic = await Topic.findByPk(req.params.id);
    if (!topic) return res.status(404).json({ error: '话题未找到' });
    const member = await GroupMember.findOne({ where: { groupId: topic.groupId, userId: req.user.id } });
    if (!member) return res.status(403).json({ error: '非小组成员' });
    await topic.update({ isSpoiler: true });
    res.json({ message: '已标记为剧透内容', isSpoiler: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/comments/:id/spoiler', authMiddleware, async (req, res) => {
  try {
    const comment = await Comment.findByPk(req.params.id);
    if (!comment) return res.status(404).json({ error: '评论未找到' });
    await comment.update({ isSpoiler: true });
    res.json({ message: '已标记为剧透内容', isSpoiler: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/report', authMiddleware, async (req, res) => {
  try {
    const { targetType, targetId, reason, description } = req.body;
    if (!['topic', 'comment'].includes(targetType)) {
      return res.status(400).json({ error: '举报目标类型无效' });
    }
    const report = await Report.create({
      reporterId: req.user.id,
      targetType,
      targetId,
      reason,
      description,
    });
    res.status(201).json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/reports', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const where = {};
    if (status) where.status = status;
    const offset = (page - 1) * limit;
    const { rows, count } = await Report.findAndCountAll({
      where, limit: parseInt(limit), offset,
      include: [{ model: User, as: 'reporter', attributes: ['id', 'username', 'nickname'] }],
      order: [['createdAt', 'DESC']],
    });
    res.json({ reports: rows, total: count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/reports/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const report = await Report.findByPk(req.params.id);
    if (!report) return res.status(404).json({ error: '举报记录未找到' });
    await report.update({ status });
    if (status === 'resolved') {
      if (report.targetType === 'topic') {
        await Topic.update({ isSpoiler: true }, { where: { id: report.targetId } });
      } else if (report.targetType === 'comment') {
        await Comment.update({ isSpoiler: true }, { where: { id: report.targetId } });
      }
    }
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
