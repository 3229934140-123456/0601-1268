const express = require('express');
const { Topic, Comment, Like, GroupMember, User, Chapter, sequelize } = require('../models');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

router.post('/:groupId/topics', authMiddleware, async (req, res) => {
  try {
    const { title, content, chapterId, isSpoiler } = req.body;
    const groupId = req.params.groupId;
    const member = await GroupMember.findOne({ where: { groupId, userId: req.user.id } });
    if (!member) return res.status(403).json({ error: '非小组成员' });
    const topic = await Topic.create({ groupId, userId: req.user.id, chapterId, title, content, isSpoiler: isSpoiler || false });
    res.status(201).json(topic);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:groupId/topics', async (req, res) => {
  try {
    const { chapterId, pinned, page = 1, limit = 20 } = req.query;
    const where = { groupId: req.params.groupId, isClosed: false };
    if (chapterId) where.chapterId = chapterId;
    if (pinned !== undefined) where.isPinned = pinned === 'true';
    const offset = (page - 1) * limit;
    const { rows, count } = await Topic.findAndCountAll({
      where, limit: parseInt(limit), offset,
      include: [
        { model: User, as: 'author', attributes: ['id', 'username', 'nickname', 'avatar'] },
        { model: Chapter, as: 'chapter', attributes: ['id', 'title', 'chapterNumber'] },
      ],
      order: [['isPinned', 'DESC'], ['createdAt', 'DESC']],
    });
    res.json({ topics: rows, total: count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/topics/:id', async (req, res) => {
  try {
    const topic = await Topic.findByPk(req.params.id, {
      include: [
        { model: User, as: 'author', attributes: ['id', 'username', 'nickname', 'avatar'] },
        { model: Chapter, as: 'chapter', attributes: ['id', 'title'] },
      ],
    });
    if (!topic) return res.status(404).json({ error: '话题未找到' });
    await topic.increment('viewCount');
    res.json(topic);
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

router.put('/topics/:id/close', authMiddleware, async (req, res) => {
  try {
    const topic = await Topic.findByPk(req.params.id);
    if (!topic) return res.status(404).json({ error: '话题未找到' });
    const member = await GroupMember.findOne({ where: { groupId: topic.groupId, userId: req.user.id } });
    if (!member || (member.role !== 'owner' && member.role !== 'admin' && req.user.role !== 'admin')) {
      return res.status(403).json({ error: '无权关闭话题' });
    }
    await topic.update({ isClosed: true });
    res.json({ message: '话题已关闭' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/topics/:topicId/comments', authMiddleware, async (req, res) => {
  try {
    const { content, parentId, quoteId, isSpoiler } = req.body;
    const topicId = req.params.topicId;
    const topic = await Topic.findByPk(topicId);
    if (!topic) return res.status(404).json({ error: '话题未找到' });
    if (topic.isClosed) return res.status(400).json({ error: '话题已关闭' });
    const member = await GroupMember.findOne({ where: { groupId: topic.groupId, userId: req.user.id } });
    if (!member) return res.status(403).json({ error: '非小组成员' });
    const comment = await Comment.create({ topicId, userId: req.user.id, parentId, quoteId, content, isSpoiler: isSpoiler || false });
    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/topics/:topicId/comments', async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;
    const comments = await Comment.findAll({
      where: { topicId: req.params.topicId },
      include: [
        { model: User, as: 'author', attributes: ['id', 'username', 'nickname', 'avatar'] },
      ],
      limit: parseInt(limit), offset,
      order: [['createdAt', 'ASC']],
    });
    const enriched = comments.map(c => {
      const plain = c.get({ plain: true });
      if (c.quoteId) {
        plain.quotedComment = comments.find(q => q.id === c.quoteId)?.get({ plain: true }) || null;
      }
      return plain;
    });
    res.json({ comments: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/comments/:id/like', authMiddleware, async (req, res) => {
  try {
    const commentId = req.params.id;
    const existing = await Like.findOne({ where: { userId: req.user.id, targetType: 'comment', targetId: commentId } });
    if (existing) {
      await existing.destroy();
      await Comment.decrement('likeCount', { where: { id: commentId } });
      res.json({ liked: false });
    } else {
      await Like.create({ userId: req.user.id, targetType: 'comment', targetId: commentId });
      await Comment.increment('likeCount', { where: { id: commentId } });
      res.json({ liked: true });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/topics/:id/like', authMiddleware, async (req, res) => {
  try {
    const topicId = req.params.id;
    const existing = await Like.findOne({ where: { userId: req.user.id, targetType: 'topic', targetId: topicId } });
    if (existing) {
      await existing.destroy();
      res.json({ liked: false });
    } else {
      await Like.create({ userId: req.user.id, targetType: 'topic', targetId: topicId });
      res.json({ liked: true });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/comments/:id/highlight', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const comment = await Comment.findByPk(req.params.id);
    if (!comment) return res.status(404).json({ error: '评论未找到' });
    await comment.update({ isHighlighted: !comment.isHighlighted });
    res.json({ isHighlighted: comment.isHighlighted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
