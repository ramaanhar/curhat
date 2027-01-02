const { sequelize } = require('../models');

const DB_TIMEOUT_MS = 10000;
const CACHE_MS = 5000;

let lastCheck = { at: 0, result: null };

const pingDatabase = () => {
  let timer;
  const timeout = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), DB_TIMEOUT_MS);
  });
  return Promise.race([sequelize.query('SELECT 1'), timeout]).finally(() => clearTimeout(timer));
};

// Endpoint ini publik: hasil di-cache sebentar agar tidak bisa dipakai membanjiri database
const checkDatabase = () => {
  if (Date.now() - lastCheck.at > CACHE_MS) {
    lastCheck = {
      at: Date.now(),
      result: pingDatabase().then(() => true).catch((err) => {
        console.error('Health check database gagal:', err.message);
        return false;
      }),
    };
  }
  return lastCheck.result;
};

// Hanya server; tidak menyentuh database (untuk Health Check Path di Render)
exports.live = (req, res) => res.json({ status: 'ok' });

// Server + database (dipakai aplikasi sebelum digunakan)
exports.ready = async (req, res) => {
  const up = await checkDatabase();
  res.status(up ? 200 : 503).json({ status: up ? 'ok' : 'unavailable', database: up ? 'up' : 'down' });
};
