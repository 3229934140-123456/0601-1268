require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { sequelize } = require('./models');

const userRoutes = require('./routes/user');
const bookRoutes = require('./routes/book');
const groupRoutes = require('./routes/group');
const checkinRoutes = require('./routes/checkin');
const topicRoutes = require('./routes/topic');
const notificationRoutes = require('./routes/notification');
const moderationRoutes = require('./routes/moderation');
const adminRoutes = require('./routes/admin');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/users', userRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/checkins', checkinRoutes);
app.use('/api/topics', topicRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/moderation', moderationRoutes);
app.use('/api/admin', adminRoutes);

app.use((err, req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ error: '服务器内部错误' });
});

const PORT = process.env.PORT || 3000;

async function start() {
  await sequelize.sync({ alter: true });
  app.listen(PORT, () => {
    console.log(`读书会社交平台后端服务已启动: http://localhost:${PORT}`);
  });
}

start();
