require('dotenv').config({ quiet: true });
const crypto = require('crypto');

const isProd = process.env.NODE_ENV === 'production';
let jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  if (isProd) throw new Error('JWT_SECRET wajib diisi di production');
  jwtSecret = crypto.randomBytes(48).toString('hex'); // sesi hilang saat restart
}

// Tidak dibuat otomatis: kunci yang hilang/berubah membuat catatan tidak bisa dibaca lagi
const keyHex = process.env.ENCRYPTION_KEY || '';
if (!/^[0-9a-f]{64}$/i.test(keyHex)) {
  throw new Error('ENCRYPTION_KEY wajib diisi (64 karakter hex), lihat .env.example');
}

module.exports = {
  encryptionKey: Buffer.from(keyHex, 'hex'),
  isProd,
  jwtSecret,
  port: Number(process.env.PORT) || 3000,
  databaseUrl: process.env.DATABASE_URL,
};
