const { User } = require('../models');

exports.findById = (id) => User.findByPk(id);
exports.findByUsername = (username) => User.findOne({ where: { username } });
exports.create = (data) => User.create(data);
exports.save = (user) => user.save();
