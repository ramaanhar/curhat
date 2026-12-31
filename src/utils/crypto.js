// AES-256-GCM bawaan Node.js (OpenSSL, dipercepat hardware AES-NI).
// Format tersimpan: v1:<iv>:<authTag>:<ciphertext> (base64)
const crypto = require('crypto');
const { encryptionKey } = require('../config/env');

const PREFIX = 'v1';

// aad mengikat ciphertext ke baris & kolomnya, sehingga tidak bisa dipindah ke catatan lain
exports.encrypt = (plain, aad) => {
  const iv = crypto.randomBytes(12); // wajib unik setiap enkripsi
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey, iv, { authTagLength: 16 });
  cipher.setAAD(Buffer.from(aad));
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return [PREFIX, iv.toString('base64'), cipher.getAuthTag().toString('base64'), data.toString('base64')].join(':');
};

// Melempar error jika data diubah, kunci salah, atau aad tidak cocok
exports.decrypt = (payload, aad) => {
  const [prefix, iv, tag, data] = String(payload).split(':');
  if (prefix !== PREFIX || data === undefined) throw new Error('Format data terenkripsi tidak dikenal');
  const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey, Buffer.from(iv, 'base64'), { authTagLength: 16 });
  decipher.setAAD(Buffer.from(aad));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString('utf8');
};
