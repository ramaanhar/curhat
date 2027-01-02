const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const auth = require('../controllers/authController');
const health = require('../controllers/healthController');
const notes = require('../controllers/noteController');
const validations = require('../validations');
const { requireAuth } = require('../middlewares/auth');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { message: 'Terlalu banyak percobaan login, coba lagi 15 menit lagi' },
});

const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { message: 'Terlalu banyak percobaan, coba lagi 15 menit lagi' },
});

// Express 4 tidak menangkap error dari async handler
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const guard = wrap(requireAuth);

router.get('/health/live', health.live);
router.get('/health', wrap(health.ready));

router.post('/auth/login', loginLimiter, validations.login, wrap(auth.login));
router.post('/auth/logout', auth.logout);
router.get('/auth/me', guard, auth.me);
router.put('/auth/password', guard, passwordLimiter, validations.changePassword, wrap(auth.changePassword));

router.get('/notes', guard, wrap(notes.list));
router.post('/notes', guard, validations.note, wrap(notes.create));
router.put('/notes/:id', guard, validations.note, wrap(notes.update));
router.delete('/notes/:id', guard, wrap(notes.remove));

module.exports = router;
