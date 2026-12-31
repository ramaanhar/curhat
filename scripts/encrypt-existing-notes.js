// Jalankan sekali untuk database lama: npm run migrate:encrypt
// Aman dijalankan ulang; catatan yang sudah terenkripsi dilewati.
const { DataTypes } = require('sequelize');
const { sequelize, Note } = require('../src/models');
const { encryptNote, decryptField } = require('../src/utils/noteCipher');

const isEncrypted = (note) => {
  if (!note.content.startsWith('v1:')) return false;
  decryptField(note, 'content'); // gagal di sini = ENCRYPTION_KEY salah, hentikan
  return true;
};

async function run() {
  // Ciphertext lebih panjang dari VARCHAR(150). SQLite tidak membatasi panjang.
  if (sequelize.getDialect() === 'postgres') {
    await sequelize.getQueryInterface().changeColumn('notes', 'title', { type: DataTypes.TEXT, allowNull: true });
  }

  let count = 0;
  await sequelize.transaction(async (transaction) => {
    const notes = await Note.findAll({ transaction });
    for (const note of notes) {
      if (isEncrypted(note)) continue;
      // silent: jangan ubah updatedAt
      await note.update(encryptNote(note), { transaction, silent: true });
      count += 1;
    }
  });
  console.log(`${count} catatan dienkripsi`);
}

run()
  .catch((err) => { console.error(err.message); process.exitCode = 1; })
  .finally(() => sequelize.close());
