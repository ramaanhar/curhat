const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const User = sequelize.define('User', {
  username: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING, allowNull: false },
  // dinaikkan saat ganti password agar token lama tidak berlaku
  tokenVersion: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
}, { tableName: 'users', underscored: true });

const Note = sequelize.define('Note', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  date: { type: DataTypes.DATEONLY, allowNull: false },
  // title & content berisi ciphertext
  title: { type: DataTypes.TEXT, allowNull: true },
  content: { type: DataTypes.TEXT, allowNull: false },
}, { tableName: 'notes', underscored: true, indexes: [{ fields: ['user_id', 'date'] }] });

User.hasMany(Note, { foreignKey: 'userId', onDelete: 'CASCADE' });
Note.belongsTo(User, { foreignKey: 'userId' });

module.exports = { sequelize, User, Note };
