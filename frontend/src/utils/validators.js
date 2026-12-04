import { calculateAge } from './academicData';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9\s-]{10,16}$/;
const PINCODE_REGEX = /^[0-9]{5,6}$/;
const REGISTER_REGEX = /^[A-Za-z0-9\-_]{4,25}$/;

function digitsOnly(str = '') {
  return String(str).replace(/[^0-9]/g, '');
}

export function validateStudentForm(values) {
  const errors = {};

  const requiredMap = {
    fullName: 'Full name is required',
    dateOfBirth: 'Date of birth is required',
    gender: 'Please select gender',
    email: 'Email address is required',
    department: 'Please select a department',
    course: 'Please select a course',
    yearOfStudy: 'Please select year of study',
    academicSemester: 'Please select academic semester',
    registerNumber: 'Register number is required',
    address: 'Street address is required',
    city: 'City is required',
    state: 'State is required',
    pincode: 'Pincode is required',
    parentName: 'Parent/Guardian name is required',
    admissionDate: 'Admission date is required',
  };

  Object.entries(requiredMap).forEach(([field, msg]) => {
    if (!values[field] || String(values[field]).trim() === '') {
      errors[field] = msg;
    }
  });

  if (values.studentId && values.studentId.trim() !== '') {
    if (!/^[A-Za-z0-9_-]{3,20}$/.test(values.studentId.trim())) {
      errors.studentId = 'Student ID must be 3–20 alphanumeric characters, hyphens, or underscores';
    }
  }

  if (!errors.fullName && values.fullName.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters';
  }

  if (!errors.email && !EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address';
  }

  if (values.mobileNumber && values.mobileNumber.trim() !== '') {
    const digits = digitsOnly(values.mobileNumber);
    if (!PHONE_REGEX.test(values.mobileNumber.trim()) || digits.length < 10 || digits.length > 15) {
      errors.mobileNumber = 'Enter a valid 10–15 digit mobile number';
    }
  }

  if (values.parentContactNumber && values.parentContactNumber.trim() !== '') {
    const digits = digitsOnly(values.parentContactNumber);
    if (!PHONE_REGEX.test(values.parentContactNumber.trim()) || digits.length < 10 || digits.length > 15) {
      errors.parentContactNumber = 'Enter a valid 10–15 digit parent contact number';
    }
  }

  if (!errors.dateOfBirth) {
    const dob = new Date(values.dateOfBirth);
    const today = new Date();
    if (Number.isNaN(dob.getTime())) {
      errors.dateOfBirth = 'Invalid date of birth';
    } else if (dob > today) {
      errors.dateOfBirth = 'Date of birth cannot be in the future';
    } else {
      const age = calculateAge(dob);
      if (age < 15 || age > 100) {
        errors.dateOfBirth = 'Student age must be between 15 and 100 years';
      }
    }
  }

  if (!errors.admissionDate) {
    const adm = new Date(values.admissionDate);
    if (Number.isNaN(adm.getTime())) {
      errors.admissionDate = 'Invalid admission date';
    } else {
      const oneYearAhead = new Date();
      oneYearAhead.setFullYear(oneYearAhead.getFullYear() + 1);
      if (adm > oneYearAhead) {
        errors.admissionDate = 'Admission date cannot exceed 1 year from today';
      }
      if (!errors.dateOfBirth && adm <= new Date(values.dateOfBirth)) {
        errors.admissionDate = 'Admission date must be after date of birth';
      }
    }
  }

  if (!errors.registerNumber && !REGISTER_REGEX.test(values.registerNumber.trim())) {
    errors.registerNumber = 'Use 4–25 alphanumeric characters (hyphens/underscores allowed)';
  }

  if (!errors.pincode && !PINCODE_REGEX.test(values.pincode.trim())) {
    errors.pincode = 'Pincode must be 5 or 6 digits';
  }

  return errors;
}
