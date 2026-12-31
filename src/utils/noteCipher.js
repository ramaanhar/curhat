const { encrypt, decrypt } = require('./crypto');

const aad = (note, field) => `note:${note.userId}:${note.id}:${field}`;

// note: { id, userId, title, content }
exports.encryptNote = (note) => ({
  title: note.title ? encrypt(note.title, aad(note, 'title')) : null,
  content: encrypt(note.content, aad(note, 'content')),
});

exports.decryptField = (note, field) => (note[field] == null ? null : decrypt(note[field], aad(note, field)));
