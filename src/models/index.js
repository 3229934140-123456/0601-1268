const User = require('./User');
const Book = require('./Book');
const Chapter = require('./Chapter');
const Group = require('./Group');
const GroupMember = require('./GroupMember');
const Checkin = require('./Checkin');
const Topic = require('./Topic');
const Comment = require('./Comment');
const Like = require('./Like');
const Bookmark = require('./Bookmark');
const Notification = require('./Notification');
const VoiceSession = require('./VoiceSession');
const Report = require('./Report');
const sequelize = require('../config/database');

Book.hasMany(Chapter, { foreignKey: 'bookId', as: 'chapters' });
Chapter.belongsTo(Book, { foreignKey: 'bookId', as: 'book' });

Book.hasMany(Group, { foreignKey: 'bookId', as: 'groups' });
Group.belongsTo(Book, { foreignKey: 'bookId', as: 'book' });

Group.hasMany(GroupMember, { foreignKey: 'groupId', as: 'members' });
GroupMember.belongsTo(Group, { foreignKey: 'groupId', as: 'group' });
GroupMember.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(GroupMember, { foreignKey: 'userId', as: 'memberships' });

Group.hasMany(Checkin, { foreignKey: 'groupId', as: 'checkins' });
Checkin.belongsTo(Group, { foreignKey: 'groupId', as: 'group' });
Checkin.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Checkin.belongsTo(Chapter, { foreignKey: 'chapterId', as: 'chapter' });

Group.hasMany(Topic, { foreignKey: 'groupId', as: 'topics' });
Topic.belongsTo(Group, { foreignKey: 'groupId', as: 'group' });
Topic.belongsTo(User, { foreignKey: 'userId', as: 'author' });
Topic.belongsTo(Chapter, { foreignKey: 'chapterId', as: 'chapter' });

Topic.hasMany(Comment, { foreignKey: 'topicId', as: 'comments' });
Comment.belongsTo(Topic, { foreignKey: 'topicId', as: 'topic' });
Comment.belongsTo(User, { foreignKey: 'userId', as: 'author' });
Comment.belongsTo(Comment, { foreignKey: 'parentId', as: 'replies' });
Comment.belongsTo(Comment, { foreignKey: 'quoteId', as: 'quotedComment' });

User.hasMany(Like, { foreignKey: 'userId', as: 'likes' });

User.hasMany(Bookmark, { foreignKey: 'userId', as: 'bookmarks' });
Bookmark.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Bookmark.belongsTo(Book, { foreignKey: 'bookId', as: 'book' });
Bookmark.belongsTo(Chapter, { foreignKey: 'chapterId', as: 'chapter' });

User.hasMany(Notification, { foreignKey: 'userId', as: 'notifications' });
Notification.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Group.hasMany(VoiceSession, { foreignKey: 'groupId', as: 'voiceSessions' });
VoiceSession.belongsTo(Group, { foreignKey: 'groupId', as: 'group' });

User.hasMany(Report, { foreignKey: 'reporterId', as: 'reports' });
Report.belongsTo(User, { foreignKey: 'reporterId', as: 'reporter' });

module.exports = {
  User, Book, Chapter, Group, GroupMember, Checkin,
  Topic, Comment, Like, Bookmark, Notification, VoiceSession, Report, sequelize,
};
