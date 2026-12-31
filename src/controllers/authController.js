const bcrypt = require('bcryptjs');
const userRepository = require('../repositories/userRepository');
const { issueToken, clearToken } = require('../middlewares/auth');

exports.login = async (req, res) => {
  const { username, password } = req.body;
  const user = await userRepository.findByUsername(username.trim());
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: 'Username atau password salah' });
  }
  issueToken(res, user);
  return res.json({ username: user.username });
};

exports.me = (req, res) => res.json({ username: req.user.username });

exports.logout = (req, res) => {
  clearToken(res);
  res.status(204).end();
};

exports.changePassword = async (req, res) => {
  // 400, bukan 401: salah ketik password lama tidak boleh dianggap sesi habis
  if (!(await bcrypt.compare(req.body.currentPassword, req.user.passwordHash))) {
    return res.status(400).json({ message: 'Password lama salah' });
  }
  req.user.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
  req.user.tokenVersion += 1; // keluarkan sesi di perangkat lain
  await userRepository.save(req.user);
  issueToken(res, req.user);
  return res.json({ message: 'Password berhasil diganti' });
};
