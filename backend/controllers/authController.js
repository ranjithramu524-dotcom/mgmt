const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const studentModel = require('../models/studentModel');

const JWT_SECRET = process.env.JWT_SECRET || 'courseflow_mysql_dev_secret_2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      student_ref_id: user.student_ref_id,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

exports.registerAccount = async (req, res, next) => {
  try {
    const body = req.body || {};
    const password = String(body.password || '');
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed. Please check the highlighted fields.',
        errors: { password: 'Password must be at least 6 characters' },
      });
    }

    const normalizedEmail = String(body.email).trim().toLowerCase();
    const existingUser = await userModel.findUserByEmail(normalizedEmail);
    const duplicates = await studentModel.findDuplicateFields(
      normalizedEmail,
      body.register_number
    );

    if (existingUser) {
      duplicates.email = 'An account with this email already exists';
    }
    if (Object.keys(duplicates).length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email or register number is already registered.',
        errors: duplicates,
      });
    }

    const student = await studentModel.createStudent({
      ...body,
      mobile_number: '',
      guardian_contact: '',
      profile_photo: '',
      status: 'Active',
    });

    const password_hash = await bcrypt.hash(password, 10);
    const user = await userModel.createUser({
      full_name: student.full_name,
      email: normalizedEmail,
      password_hash,
      role: 'Student',
      student_ref_id: student.id,
    });

    const token = signAuthToken(user);

    return res.status(201).json({
      success: true,
      message: `Account created and student ${student.full_name} (${student.student_id}) registered.`,
      data: {
        token,
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          role: user.role,
          student,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email = '', password = '' } = req.body || {};
    if (!String(email).trim() || !String(password)) {
      return res.status(400).json({
        success: false,
        message: 'Email address and password are required.',
      });
    }

    const user = await userModel.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email address or password.',
      });
    }

    const valid = await bcrypt.compare(String(password), user.password_hash);
    if (!valid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email address or password.',
      });
    }

    const student = user.student_ref_id
      ? await studentModel.findStudentById(user.student_ref_id)
      : null;

    const token = signAuthToken(user);

    return res.status(200).json({
      success: true,
      message: `Welcome back, ${user.full_name}!`,
      data: {
        token,
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          role: user.role,
          student,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ success: false, message: 'Authorization token missing.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({ success: false, message: 'Session expired or invalid token.' });
    }

    const user = await userModel.findUserById(decoded.sub);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Account not found.' });
    }

    const student = user.student_ref_id
      ? await studentModel.findStudentById(user.student_ref_id)
      : null;

    return res.status(200).json({
      success: true,
      data: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        student,
      },
    });
  } catch (err) {
    next(err);
  }
};
