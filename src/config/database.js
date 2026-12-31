const path = require('path');
const { Sequelize } = require('sequelize');
const { databaseUrl } = require('./env');

module.exports = databaseUrl
  ? new Sequelize(databaseUrl, { logging: false })
  : new Sequelize({ dialect: 'sqlite', storage: path.join(__dirname, '../../curhat.sqlite'), logging: false });
