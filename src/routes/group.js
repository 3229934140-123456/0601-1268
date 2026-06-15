const express = require('express');
const { Op } = require('sequelize');
const { Group, GroupMember, Book, User } = require('../models');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

router.post('/', authMiddleware, async (req, res) => {
  try {
    const { name, description, bookId, maxMembers, readingPace, startDate, endDate } = req.body;
    const inviteCode = Math.random().toString(36).substring(2, 10).toUpperCase();
    const group = await Group.create({ name, description, bookId, creatorId: req.user.id, maxMembers, readingPace, startDate, endDate, inviteCode });
    await GroupMember.create({ groupId: group.id, userId: req.user.id, role: 'owner' });
    res.status(201).json(group);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const where = {};
    if (status) where.status = status;
    const offset = (page - 1) * limit;
    const { rows, count } = await Group.findAndCountAll({
      where, limit: parseInt(limit), offset, include: [{ model: Book, as: 'book', attributes: ['id', 'title', 'author'] }],
      order: [['createdAt', 'DESC']],
    });
    res.json({ groups: rows, total: count, page: parseInt(page) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const group = await Group.findByPk(req.params.id, {
      include: [
        { model: Book, as: 'book' },
        { model: GroupMember, as: 'members', include: [{ model: User, as: 'user', attributes: ['id', 'username', 'nickname', 'avatar'] }] },
      ],
    });
    if (!group) return res.status(404).json({ error: '小组未找到' });
    res.json(group);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/join', authMiddleware, async (req, res) => {
  try {
    const group = await Group.findByPk(req.params.id);
    if (!group) return res.status(404).json({ error: '小组未找到' });
    if (group.status !== 'active') return res.status(400).json({ error: '小组已关闭' });
    const existing = await GroupMember.findOne({ where: { groupId: group.id, userId: req.user.id } });
    if (existing) return res.status(409).json({ error: '已是小组成员' });
    const memberCount = await GroupMember.count({ where: { groupId: group.id } });
    if (memberCount >= group.maxMembers) return res.status(400).json({ error: '小组已满' });
    await GroupMember.create({ groupId: group.id, userId: req.user.id, role: 'member' });
    res.status(201).json({ message: '加入成功' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/join-by-code', authMiddleware, async (req, res) => {
  try {
    const { inviteCode } = req.body;
    const group = await Group.findOne({ where: { inviteCode } });
    if (!group) return res.status(404).json({ error: '邀请码无效' });
    if (group.status !== 'active') return res.status(400).json({ error: '小组已关闭' });
    const existing = await GroupMember.findOne({ where: { groupId: group.id, userId: req.user.id } });
    if (existing) return res.status(409).json({ error: '已是小组成员' });
    const memberCount = await GroupMember.count({ where: { groupId: group.id } });
    if (memberCount >= group.maxMembers) return res.status(400).json({ error: '小组已满' });
    await GroupMember.create({ groupId: group.id, userId: req.user.id, role: 'member' });
    res.status(201).json({ message: '加入成功', groupId: group.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/progress', authMiddleware, async (req, res) => {
  try {
    const { currentChapter } = req.body;
    const member = await GroupMember.findOne({ where: { groupId: req.params.id, userId: req.user.id } });
    if (!member || (member.role !== 'owner' && member.role !== 'admin')) {
      return res.status(403).json({ error: '无权设置进度' });
    }
    const group = await Group.findByPk(req.params.id);
    await group.update({ currentChapter });
    res.json(group);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/close', authMiddleware, async (req, res) => {
  try {
    const group = await Group.findByPk(req.params.id);
    if (!group) return res.status(404).json({ error: '小组未找到' });
    if (group.creatorId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: '无权关闭小组' });
    }
    await group.update({ status: 'closed' });
    res.json({ message: '小组已关闭' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/expired/list', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const expired = await Group.findAll({ where: { status: 'active', endDate: { [Op.lt]: new Date() } } });
    res.json(expired);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/close-expired', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const [count] = await Group.update(
      { status: 'closed' },
      { where: { status: 'active', endDate: { [Op.lt]: new Date() } } }
    );
    res.json({ message: `已关闭 ${count} 个过期小组` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
