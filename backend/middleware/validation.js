const fs = require('fs');
const { body, validationResult } = require('express-validator');

const ALLOWED_GENDERS = ['Male', 'Female', 'Other'];
const ALLOWED_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
const ALLOWED_SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
];
const ALLOWED_STATUSES = ['Active', 'Inactive'];
const PHONE_REGEX = /^\+?[0-9\s-]{10,16}$/;

function removeUploadedFileIfPresent(req) {
  if (req.file && req.file.path && fs.existsSync(req.file.path)) {
    fs.unlink(req.file.path, () => {});
  }
}

function calculateAge(dob) {
  const birthDate = new Date(dob);
  if (Number.isNaN(birthDate.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1;
  }
  return age;
}

/**
 * Normalizes both snake_case (MySQL/Postman) and camelCase (React UI) payloads
 * into canonical snake_case fields before express-validator runs.
 */
const normalizeStudentInput = (req, _res, next) => {
  const b = req.body || {};
  const pick = (snake, camel) => (b[snake] !== undefined ? b[snake] : b[camel]);

  req.body = {
    ...b,
    student_id: (pick('student_id', 'studentId') || '').toString().trim().toUpperCase(),
    full_name: pick('full_name', 'fullName'),
    date_of_birth: pick('date_of_birth', 'dateOfBirth'),
    gender: b.gender,
    email: b.email,
    mobile_number: pick('mobile_number', 'mobileNumber') ?? '',
    department: b.department,
    course: b.course,
    year_of_study: pick('year_of_study', 'yearOfStudy'),
    semester: pick('semester', 'academicSemester'),
    register_number: pick('register_number', 'registerNumber'),
    address: b.address,
    city: b.city,
    state: b.state,
    pincode: b.pincode,
    guardian_name: pick('guardian_name', 'parentName'),
    guardian_contact: pick('guardian_contact', 'parentContactNumber') ?? '',
    admission_date: pick('admission_date', 'admissionDate'),
    status: b.status || 'Active',
  };
  next();
};

const studentValidationRules = [
  body('student_id')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 3, max: 20 })
    .withMessage('Student ID must be between 3 and 20 characters')
    .matches(/^[A-Za-z0-9_-]+$/)
    .withMessage('Student ID can only contain letters, numbers, hyphens, and underscores'),

  body('full_name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),

  body('mobile_number')
    .optional({ values: 'falsy' })
    .trim()
    .custom((val) => {
      const digits = String(val).replace(/[^0-9]/g, '');
      if (!PHONE_REGEX.test(val) || digits.length < 10 || digits.length > 15) {
        throw new Error('Mobile number must contain 10 to 15 valid digits');
      }
      return true;
    }),

  body('guardian_contact')
    .optional({ values: 'falsy' })
    .trim()
    .custom((val) => {
      const digits = String(val).replace(/[^0-9]/g, '');
      if (!PHONE_REGEX.test(val) || digits.length < 10 || digits.length > 15) {
        throw new Error('Guardian contact number must contain 10 to 15 valid digits');
      }
      return true;
    }),

  body('date_of_birth')
    .notEmpty()
    .withMessage('Date of birth is required')
    .custom((val) => {
      const dob = new Date(val);
      if (Number.isNaN(dob.getTime())) {
        throw new Error('Invalid date of birth');
      }
      if (dob > new Date()) {
        throw new Error('Date of birth cannot be in the future');
      }
      const age = calculateAge(dob);
      if (age === null || age < 15 || age > 100) {
        throw new Error('Student age must be between 15 and 100 years');
      }
      return true;
    }),

  body('admission_date')
    .notEmpty()
    .withMessage('Admission date is required')
    .custom((val, { req }) => {
      const adm = new Date(val);
      if (Number.isNaN(adm.getTime())) {
        throw new Error('Invalid admission date');
      }
      const oneYearAhead = new Date();
      oneYearAhead.setFullYear(oneYearAhead.getFullYear() + 1);
      if (adm > oneYearAhead) {
        throw new Error('Admission date cannot be more than 1 year in the future');
      }
      if (req.body.date_of_birth) {
        const dob = new Date(req.body.date_of_birth);
        if (!Number.isNaN(dob.getTime()) && adm <= dob) {
          throw new Error('Admission date must be after the date of birth');
        }
      }
      return true;
    }),

  body('gender')
    .trim()
    .notEmpty()
    .withMessage('Gender is required')
    .isIn(ALLOWED_GENDERS)
    .withMessage('Gender must be Male, Female, or Other'),

  body('department').trim().notEmpty().withMessage('Department is required'),
  body('course').trim().notEmpty().withMessage('Course is required'),

  body('year_of_study')
    .trim()
    .notEmpty()
    .withMessage('Year of study is required')
    .isIn(ALLOWED_YEARS)
    .withMessage('Please select a valid year of study'),

  body('semester')
    .trim()
    .notEmpty()
    .withMessage('Academic semester is required')
    .isIn(ALLOWED_SEMESTERS)
    .withMessage('Please select a valid academic semester'),

  body('register_number')
    .trim()
    .notEmpty()
    .withMessage('Register number is required')
    .matches(/^[A-Za-z0-9\-_]{4,30}$/)
    .withMessage('Register number must be 4-30 alphanumeric characters'),

  body('address').trim().notEmpty().withMessage('Address is required'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('state').trim().notEmpty().withMessage('State is required'),

  body('pincode')
    .trim()
    .notEmpty()
    .withMessage('Pincode is required')
    .matches(/^[0-9]{5,6}$/)
    .withMessage('Pincode must be a valid 5 or 6 digit number'),

  body('guardian_name').trim().notEmpty().withMessage('Guardian name is required'),

  body('status')
    .optional({ values: 'falsy' })
    .isIn(ALLOWED_STATUSES)
    .withMessage('Status must be Active or Inactive'),
];

const handleValidationErrors = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  removeUploadedFileIfPresent(req);
  const errors = {};
  result.array({ onlyFirstError: true }).forEach((err) => {
    errors[err.path] = err.msg;
  });

  return res.status(400).json({
    success: false,
    message: 'Validation failed. Please check the highlighted fields.',
    errors,
  });
};

module.exports = {
  normalizeStudentInput,
  studentValidationRules,
  handleValidationErrors,
  removeUploadedFileIfPresent,
};
