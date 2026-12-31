const crypto = require('crypto');
const { Note } = require('../models');
const { encryptNote, decryptField } = require('../utils/noteCipher');

const ATTRS = ['id', 'userId', 'date', 'title', 'content', 'createdAt', 'updatedAt'];

// Enkripsi/dekripsi hanya di sini; lapisan di atasnya bekerja dengan teks biasa.
const toPlain = (note) => ({
  id: note.id,
  date: note.date,
  title: decryptField(note, 'title'),
  content: decryptField(note, 'content'),
});

// Semua query dibatasi userId supaya catatan orang lain tidak bisa diakses.
const findModel = (userId, id) => Note.findOne({ where: { id, userId }, attributes: ATTRS });

exports.findAll = async (userId) => {
  const notes = await Note.findAll({
    where: { userId }, attributes: ATTRS, order: [['date', 'DESC'], ['createdAt', 'DESC']],
  });
  return notes.map(toPlain);
};

exports.create = async (userId, { date, title, content }) => {
  const id = crypto.randomUUID(); // id dibutuhkan sebelum enkripsi
  const encrypted = encryptNote({ id, userId, title, content });
  await Note.create({ id, userId, date, ...encrypted });
  return { id, date, title, content };
};

// Mengembalikan null jika catatan tidak ada / bukan milik user
exports.update = async (userId, id, { date, title, content }) => {
  const note = await findModel(userId, id);
  if (!note) return null;
  await note.update({ date, ...encryptNote({ id: note.id, userId, title, content }) });
  return { id: note.id, date, title, content };
};

exports.remove = (userId, id) => Note.destroy({ where: { id, userId } });
