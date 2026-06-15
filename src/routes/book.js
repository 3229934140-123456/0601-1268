const express = require('express');
const { Book, Chapter } = require('../models');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { category, page = 1, limit = 20 } = req.query;
    const where = {};
    if (category) where.category = category;
    const offset = (page - 1) * limit;
    const { rows, count } = await Book.findAndCountAll({ where, limit: parseInt(limit), offset, order: [['createdAt', 'DESC']] });
    res.json({ books: rows, total: count, page: parseInt(page), totalPages: Math.ceil(count / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const book = await Book.findByPk(req.params.id, { include: [{ model: Chapter, as: 'chapters', order: [['chapterNumber', 'ASC']] }] });
    if (!book) return res.status(404).json({ error: '书籍未找到' });
    res.json(book);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const book = await Book.create(req.body);
    res.status(201).json(book);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const book = await Book.findByPk(req.params.id);
    if (!book) return res.status(404).json({ error: '书籍未找到' });
    await book.update(req.body);
    res.json(book);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const book = await Book.findByPk(req.params.id);
    if (!book) return res.status(404).json({ error: '书籍未找到' });
    await book.destroy();
    res.json({ message: '删除成功' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:bookId/chapters', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { title, chapterNumber, content, startPage, endPage } = req.body;
    const chapter = await Chapter.create({ bookId: req.params.bookId, title, chapterNumber, content, startPage, endPage });
    await Book.update({ totalChapters: await Chapter.count({ where: { bookId: req.params.bookId } }) }, { where: { id: req.params.bookId } });
    res.status(201).json(chapter);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:bookId/chapters', async (req, res) => {
  try {
    const chapters = await Chapter.findAll({ where: { bookId: req.params.bookId }, order: [['chapterNumber', 'ASC']] });
    res.json(chapters);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/chapters/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const chapter = await Chapter.findByPk(req.params.id);
    if (!chapter) return res.status(404).json({ error: '章节未找到' });
    await chapter.update(req.body);
    res.json(chapter);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
