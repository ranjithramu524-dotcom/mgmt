const multer = require('multer');
const { removeUploadedFileIfPresent } = require('./validation');

const errorHandler = (err, req, res, _next) => {
  removeUploadedFileIfPresent(req);

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: `Profile photo exceeds maximum size of ${process.env.MAX_FILE_SIZE_MB || 5}MB.`,
        errors: { profile_photo: 'File size is too large' },
      });
    }
    return res.status(400).json({
      success: false,
      message: err.message || 'File upload failed.',
    });
  }

  // MySQL Duplicate Entry error (ER_DUP_ENTRY)
  if (err.code === 'ER_DUP_ENTRY' || err.errno === 1062) {
    const msg = err.sqlMessage || err.message || '';
    let field = 'record';
    if (msg.includes('email')) field = 'email';
    else if (msg.includes('register_number')) field = 'register_number';
    else if (msg.includes('student_id')) field = 'student_id';

    const label =
      field === 'email'
        ? 'Email address'
        : field === 'register_number'
        ? 'Register number'
        : field;

    return res.status(409).json({
      success: false,
      message: `${label} is already registered to another student.`,
      errors: {
        [field]: `This ${label.toLowerCase()} is already in use`,
      },
    });
  }

  if (err.code === 'ECONNREFUSED' || err.code === 'ER_ACCESS_DENIED_ERROR') {
    return res.status(503).json({
      success: false,
      message: 'MySQL database is unavailable. Please check DB configuration and service status.',
    });
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error',
  });
};

module.exports = errorHandler;
