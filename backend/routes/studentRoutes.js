const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const { upload } = require('../middleware/upload');
const {
  normalizeStudentInput,
  studentValidationRules,
  handleValidationErrors,
} = require('../middleware/validation');

// Utility & search routes must precede /:id
router.get('/next-id', studentController.getNextStudentId);
router.get('/stats', studentController.getStudentStats);
router.get('/search', studentController.searchStudents);

// CRUD routes
router.post(
  '/',
  upload.single('profilePhoto'),
  normalizeStudentInput,
  studentValidationRules,
  handleValidationErrors,
  studentController.createStudent
);

router.get('/', studentController.getAllStudents);
router.get('/:id', studentController.getStudentById);

router.put(
  '/:id',
  upload.single('profilePhoto'),
  normalizeStudentInput,
  studentValidationRules,
  handleValidationErrors,
  studentController.updateStudent
);

router.patch('/:id/status', studentController.updateStudentStatus);
router.delete('/:id', studentController.deleteStudent);

module.exports = router;
