const express = require('express');
const authController = require('../controllers/authController');
const validate = require('../middleware/validate');
const { optionalAuth, protect } = require('../middleware/auth');
const { registerRules, loginRules } = require('../validators/authValidators');

const router = express.Router();

router.post('/register', optionalAuth, registerRules, validate, authController.register);
router.post('/login', loginRules, validate, authController.login);
router.get('/me', protect, authController.me);

module.exports = router;
