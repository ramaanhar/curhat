const isString = (v) => typeof v === 'string';

const isDate = (v) => isString(v) && /^\d{4}-\d{2}-\d{2}$/.test(v)
  && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

const validate = (check) => (req, res, next) => {
  const message = check(req.body || {});
  if (message) return res.status(400).json({ message });
  return next();
};

exports.login = validate(({ username, password }) => {
  if (!isString(username) || !isString(password) || !username || !password) return 'Username dan password wajib diisi';
  return null;
});

exports.note = validate(({ date, title, content }) => {
  if (!isDate(date)) return 'Tanggal tidak valid';
  if (title != null && (!isString(title) || title.length > 150)) return 'Judul maksimal 150 karakter';
  if (!isString(content) || !content.trim()) return 'Isi catatan tidak boleh kosong';
  if (content.length > 50000) return 'Isi catatan terlalu panjang';
  return null;
});

exports.changePassword = validate(({ currentPassword, newPassword, confirmPassword }) => {
  if (!isString(currentPassword) || !currentPassword) return 'Password lama wajib diisi';
  if (!isString(newPassword) || newPassword.length < 8) return 'Password baru minimal 8 karakter';
  if (Buffer.byteLength(newPassword) > 72) return 'Password terlalu panjang';
  if (newPassword === currentPassword) return 'Password baru harus berbeda dari password lama';
  if (newPassword !== confirmPassword) return 'Ulangi password tidak sama';
  return null;
});
