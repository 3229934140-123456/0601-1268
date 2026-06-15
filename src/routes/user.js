const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Checkin, Bookmark, GroupMember, Group, Book, Chapter } = require('../models');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { username, password, nickname } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: '用户名和密码不能为空' });
    }
    const existing = await User.findOne({ where: { username } });
    if (existing) {
      return res.status(409).json({ error: '用户名已存在' });
    }
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ username, password: hashed, nickname: nickname || username, role: req.body.role || 'member' });
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: user.id, username: user.username, nickname: user.nickname, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ where: { username } });
    if (!user) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, username: user.username, nickname: user.nickname, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, { attributes: { exclude: ['password'] } });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { nickname, avatar, bio } = req.body;
    const user = await User.findByPk(req.user.id);
    if (nickname) user.nickname = nickname;
    if (avatar) user.avatar = avatar;
    if (bio) user.bio = bio;
    await user.save();
    res.json({ id: user.id, username: user.username, nickname: user.nickname, avatar: user.avatar, bio: user.bio });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/trajectory', authMiddleware, async (req, res) => {
  try {
    const userId = req.params.id;
    const checkins = await Checkin.findAll({
      where: { userId },
      include: [
        { model: Group, as: 'group', attributes: ['id', 'name'] },
        { model: Chapter, as: 'chapter', attributes: ['id', 'title', 'chapterNumber'] },
      ],
      order: [['checkinDate', 'DESC']],
    });
    const bookmarks = await Bookmark.findAll({
      where: { userId },
      include: [
        { model: Book, as: 'book', attributes: ['id', 'title', 'author'] },
        { model: Chapter, as: 'chapter', attributes: ['id', 'title'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    const memberships = await GroupMember.findAll({
      where: { userId },
      include: [{ model: Group, as: 'group', attributes: ['id', 'name', 'status'] }],
    });
    const totalCheckins = checkins.length;
    const streakDays = calcStreak(checkins);
    res.json({ totalCheckins, streakDays, checkins, bookmarks, groups: memberships.map(m => m.group) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function calcStreak(checkins) {
  if (!checkins.length) return 0;
  let streak = 1;
  const dates = checkins.map(c => new Date(c.checkinDate).getTime());
  for (let i = 1; i < dates.length; i++) {
    const diff = (dates[i - 1] - dates[i]) / (1000 * 60 * 60 * 24);
    if (Math.abs(diff - 1) < 0.5) streak++;
    else break;
  }
  return streak;
}

module.exports = router;
