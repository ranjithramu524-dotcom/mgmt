const fs = require('fs');
const path = require('path');
const studentModel = require('../models/studentModel');
const { uploadsDir } = require('../middleware/upload');
const { removeUploadedFileIfPresent } = require('../middleware/validation');

function deletePhotoFile(photoUrl) {
  if (!photoUrl || !photoUrl.startsWith('/uploads/')) return;
  const fullPath = path.join(uploadsDir, path.basename(photoUrl));
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
}

exports.getNextStudentId = async (_req, res, next) => {
  try {
    const nextStudentId = await studentModel.peekNextStudentId();
    res.status(200).json({
      success: true,
      data: { next_student_id: nextStudentId },
    });
  } catch (err) {
    next(err);
  }
};

exports.createStudent = async (req, res, next) => {
  try {
    const duplicates = await studentModel.findDuplicateFields(
      req.body.email,
      req.body.register_number,
      null,
      req.body.student_id
    );

    if (Object.keys(duplicates).length > 0) {
      removeUploadedFileIfPresent(req);
      return res.status(409).json({
        success: false,
        message: 'A student with the provided Student ID, email, or register number already exists.',
        errors: duplicates,
      });
    }

    const photoPath = req.file ? `/uploads/${req.file.filename}` : '';
    const created = await studentModel.createStudent({
      ...req.body,
      profile_photo: photoPath,
    });

    return res.status(201).json({
      success: true,
      message: `Student ${created.full_name} (${created.student_id}) registered successfully.`,
      data: created,
    });
  } catch (err) {
    next(err);
  }
};

exports.getAllStudents = async (req, res, next) => {
  try {
    const result = await studentModel.findStudents({
      page: req.query.page,
      limit: req.query.limit,
      search: req.query.search || req.query.query || req.query.q,
      department: req.query.department,
      course: req.query.course,
      year_of_study: req.query.year_of_study || req.query.yearOfStudy || req.query.year,
      gender: req.query.gender,
      status: req.query.status,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
    });

    return res.status(200).json({
      success: true,
      data: result.students,
      pagination: result.pagination,
    });
  } catch (err) {
    next(err);
  }
};

exports.searchStudents = async (req, res, next) => {
  try {
    const queryText = req.query.query || req.query.q || req.query.search || '';
    const students = await studentModel.searchStudents(queryText, req.query.limit);
    return res.status(200).json({
      success: true,
      count: students.length,
      data: students,
    });
  } catch (err) {
    next(err);
  }
};

exports.getStudentStats = async (_req, res, next) => {
  try {
    const stats = await studentModel.getDashboardStats();
    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (err) {
    next(err);
  }
};

exports.getStudentById = async (req, res, next) => {
  try {
    const student = await studentModel.findStudentById(req.params.id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student record not found.',
      });
    }
    return res.status(200).json({
      success: true,
      data: student,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateStudent = async (req, res, next) => {
  try {
    const existing = await studentModel.findStudentById(req.params.id);
    if (!existing) {
      removeUploadedFileIfPresent(req);
      return res.status(404).json({
        success: false,
        message: 'Student record not found.',
      });
    }

    const duplicates = await studentModel.findDuplicateFields(
      req.body.email,
      req.body.register_number,
      existing.id,
      req.body.student_id || existing.student_id
    );
    if (Object.keys(duplicates).length > 0) {
      removeUploadedFileIfPresent(req);
      return res.status(409).json({
        success: false,
        message: 'Another student already uses this Student ID, email, or register number.',
        errors: duplicates,
      });
    }

    let nextPhoto = existing.profile_photo;
    if (req.file) {
      if (existing.profile_photo) deletePhotoFile(existing.profile_photo);
      nextPhoto = `/uploads/${req.file.filename}`;
    } else if (req.body.removePhoto === 'true') {
      if (existing.profile_photo) deletePhotoFile(existing.profile_photo);
      nextPhoto = '';
    }

    const updated = await studentModel.updateStudent(existing.id, {
      ...req.body,
      student_id: req.body.student_id || existing.student_id,
      profile_photo: nextPhoto,
    });

    return res.status(200).json({
      success: true,
      message: `Student ${updated.full_name} updated successfully.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateStudentStatus = async (req, res, next) => {
  try {
    const existing = await studentModel.findStudentById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Student record not found.',
      });
    }

    const requested = req.body.status;
    if (requested && !['Active', 'Inactive'].includes(requested)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be Active or Inactive.',
      });
    }

    const nextStatus = requested || (existing.status === 'Active' ? 'Inactive' : 'Active');
    const updated = await studentModel.updateStudentStatus(existing.id, nextStatus);

    return res.status(200).json({
      success: true,
      message: `${updated.full_name} is now ${updated.status}.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteStudent = async (req, res, next) => {
  try {
    const existing = await studentModel.findStudentById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Student record not found.',
      });
    }

    await studentModel.deleteStudent(existing.id);
    if (existing.profile_photo) {
      deletePhotoFile(existing.profile_photo);
    }

    return res.status(200).json({
      success: true,
      message: `Student ${existing.full_name} (${existing.student_id}) deleted permanently.`,
      data: { id: existing.id, student_id: existing.student_id },
    });
  } catch (err) {
    next(err);
  }
};
