const jwt = require('jsonwebtoken');
const { jwtSecret, isProd } = require('../config/env');
const userRepository = require('../repositories/userRepository');

const COOKIE = 'curhat_token';
const cookieOptions = { httpOnly: true, sameSite: 'strict', secure: isProd, path: '/' };
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

exports.issueToken = (res, user) => {
  const token = jwt.sign({ sub: String(user.id), v: user.tokenVersion }, jwtSecret, { expiresIn: '7d' });
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: MAX_AGE });
};

exports.clearToken = (res) => res.clearCookie(COOKIE, cookieOptions);

exports.requireAuth = async (req, res, next) => {
  let payload;
  try {
    payload = jwt.verify(req.cookies[COOKIE] || '', jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Silakan login' });
  }
  const user = await userRepository.findById(payload.sub);
  if (!user || user.tokenVersion !== payload.v) return res.status(401).json({ message: 'Silakan login' });
  req.user = user;
  return next();
};
