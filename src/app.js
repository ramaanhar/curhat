const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const { isProd } = require('./config/env');
const routes = require('./routes');

const app = express();

// Aktifkan bila di belakang reverse proxy (Nginx dll.) agar rate limit memakai IP asli
if (isProd) app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: { directives: { upgradeInsecureRequests: isProd ? [] : null } },
}));
app.use(express.json({ limit: '300kb' }));
app.use(cookieParser());
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, routes);
app.use('/api', (req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan' }));
app.use(express.static(path.join(__dirname, '../public')));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  return res.status(status).json({ message: status >= 500 ? 'Terjadi kesalahan server' : 'Permintaan tidak valid' });
});

module.exports = app;
