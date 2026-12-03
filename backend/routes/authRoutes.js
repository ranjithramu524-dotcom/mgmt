const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const {
  normalizeStudentInput,
  studentValidationRules,
  handleValidationErrors,
} = require('../middleware/validation');

router.post(
  '/register',
  normalizeStudentInput,
  studentValidationRules,
  handleValidationErrors,
  authController.registerAccount
);
router.post('/login', authController.login);
router.get('/me', authController.getMe);

module.exports = router;
