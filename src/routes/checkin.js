const express = require('express');
const { Checkin, Bookmark, Group, GroupMember, Chapter, Book, User, sequelize, Op } = require('../models');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.post('/:groupId/checkin', authMiddleware, async (req, res) => {
  try {
    const { chapterId, excerpt, reflection } = req.body;
    const groupId = req.params.groupId;
    const member = await GroupMember.findOne({ where: { groupId, userId: req.user.id } });
    if (!member) return res.status(403).json({ error: '非小组成员' });
    const today = new Date().toISOString().split('T')[0];
    const existing = await Checkin.findOne({ where: { userId: req.user.id, groupId, checkinDate: today } });
    if (existing) return res.status(409).json({ error: '今日已打卡' });
    const checkin = await Checkin.create({ userId: req.user.id, groupId, chapterId, excerpt, reflection, checkinDate: today });
    res.status(201).json(checkin);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:groupId/checkins', authMiddleware, async (req, res) => {
  try {
    const { date, userId, page = 1, limit = 20 } = req.query;
    const where = { groupId: req.params.groupId };
    if (date) where.checkinDate = date;
    if (userId) where.userId = userId;
    const offset = (page - 1) * limit;
    const { rows, count } = await Checkin.findAndCountAll({
      where, limit: parseInt(limit), offset,
      include: [
        { model: User, as: 'user', attributes: ['id', 'username', 'nickname', 'avatar'] },
        { model: Chapter, as: 'chapter', attributes: ['id', 'title', 'chapterNumber'] },
      ],
      order: [['checkinDate', 'DESC']],
    });
    res.json({ checkins: rows, total: count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/bookmarks', authMiddleware, async (req, res) => {
  try {
    const { bookId, chapterId, excerpt, note, page } = req.body;
    const bookmark = await Bookmark.create({ userId: req.user.id, bookId, chapterId, excerpt, note, page });
    res.status(201).json(bookmark);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/bookmarks', authMiddleware, async (req, res) => {
  try {
    const { bookId, page = 1, limit = 20 } = req.query;
    const where = { userId: req.user.id };
    if (bookId) where.bookId = bookId;
    const offset = (page - 1) * limit;
    const { rows, count } = await Bookmark.findAndCountAll({
      where, limit: parseInt(limit), offset,
      include: [
        { model: Book, as: 'book', attributes: ['id', 'title', 'author'] },
        { model: Chapter, as: 'chapter', attributes: ['id', 'title'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json({ bookmarks: rows, total: count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/bookmarks/:id', authMiddleware, async (req, res) => {
  try {
    const bookmark = await Bookmark.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!bookmark) return res.status(404).json({ error: '收藏未找到' });
    await bookmark.destroy();
    res.json({ message: '取消收藏成功' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:groupId/export', authMiddleware, async (req, res) => {
  try {
    const groupId = req.params.groupId;
    const member = await GroupMember.findOne({ where: { groupId, userId: req.user.id } });
    if (!member) return res.status(403).json({ error: '非小组成员' });
    const checkins = await Checkin.findAll({
      where: { groupId, userId: req.user.id },
      include: [{ model: Chapter, as: 'chapter', attributes: ['id', 'title', 'chapterNumber'] }],
      order: [['checkinDate', 'ASC']],
    });
    const bookmarks = await Bookmark.findAll({
      where: { userId: req.user.id },
      include: [
        { model: Book, as: 'book', attributes: ['id', 'title', 'author'] },
        { model: Chapter, as: 'chapter', attributes: ['id', 'title'] },
      ],
      order: [['createdAt', 'ASC']],
    });
    const group = await Group.findByPk(groupId);
    const exportData = {
      groupName: group.name,
      exportDate: new Date().toISOString(),
      totalCheckins: checkins.length,
      checkins: checkins.map(c => ({
        date: c.checkinDate,
        chapter: c.chapter ? c.chapter.title : null,
        excerpt: c.excerpt,
        reflection: c.reflection,
      })),
      bookmarks: bookmarks.map(b => ({
        book: b.book ? b.book.title : null,
        chapter: b.chapter ? b.chapter.title : null,
        excerpt: b.excerpt,
        note: b.note,
        page: b.page,
        createdAt: b.createdAt,
      })),
    };
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=reading-records-${groupId}.json`);
    res.json(exportData);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
