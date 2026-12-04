import { useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  Mail,
  Phone,
  BookOpen,
  MapPin,
  ShieldCheck,
  UploadCloud,
  Trash2,
  RotateCcw,
  Save,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import {
  ACADEMIC_SEMESTERS,
  COURSES_BY_DEPARTMENT,
  DEPARTMENTS,
  GENDERS,
  STATUS_OPTIONS,
  YEARS_OF_STUDY,
  calculateAge,
  getPhotoUrl,
  toInputDate,
} from '../../utils/academicData';
import { validateStudentForm } from '../../utils/validators';

const INITIAL_VALUES = {
  studentId: '',
  fullName: '',
  dateOfBirth: '',
  gender: '',
  email: '',
  mobileNumber: '',
  department: '',
  course: '',
  yearOfStudy: '',
  academicSemester: '',
  registerNumber: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  parentName: '',
  parentContactNumber: '',
  admissionDate: new Date().toISOString().split('T')[0],
  status: 'Active',
};

function FieldError({ error }) {
  if (!error) return null;
  return (
    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-500">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{error}</span>
    </p>
  );
}

export default function StudentForm({
  mode = 'create',
  initialStudent = null,
  generatedStudentId = 'STU-2026-0001',
  onSubmit,
  onCancel,
  submitting = false,
  serverErrors = {},
  serverMessage = '',
}) {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [removePhoto, setRemovePhoto] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (mode === 'edit' && initialStudent) {
      setValues({
        studentId: initialStudent.studentId || '',
        fullName: initialStudent.fullName || '',
        dateOfBirth: toInputDate(initialStudent.dateOfBirth),
        gender: initialStudent.gender || '',
        email: initialStudent.email || '',
        mobileNumber: initialStudent.mobileNumber || '',
        department: initialStudent.department || '',
        course: initialStudent.course || '',
        yearOfStudy: initialStudent.yearOfStudy || '',
        academicSemester: initialStudent.academicSemester || '',
        registerNumber: initialStudent.registerNumber || '',
        address: initialStudent.address || '',
        city: initialStudent.city || '',
        state: initialStudent.state || '',
        pincode: initialStudent.pincode || '',
        parentName: initialStudent.parentName || '',
        parentContactNumber: initialStudent.parentContactNumber || '',
        admissionDate: toInputDate(initialStudent.admissionDate),
        status: initialStudent.status || 'Active',
      });
      setPhotoPreview(getPhotoUrl(initialStudent.profilePhoto));
      setPhotoFile(null);
      setRemovePhoto(false);
      setErrors({});
    }
  }, [mode, initialStudent]);

  useEffect(() => {
    if (mode === 'create' && generatedStudentId) {
      setValues((prev) =>
        prev.studentId ? prev : { ...prev, studentId: generatedStudentId }
      );
    }
  }, [mode, generatedStudentId]);

  useEffect(() => {
    if (serverErrors && Object.keys(serverErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...serverErrors }));
    }
  }, [serverErrors]);

  const availableCourses = useMemo(() => {
    if (values.department && COURSES_BY_DEPARTMENT[values.department]) {
      return COURSES_BY_DEPARTMENT[values.department];
    }
    return [];
  }, [values.department]);

  const computedAge = useMemo(() => calculateAge(values.dateOfBirth), [values.dateOfBirth]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'department') {
        const deptCourses = COURSES_BY_DEPARTMENT[value] || [];
        if (!deptCourses.includes(prev.course)) {
          next.course = deptCourses[0] || '';
        }
      }
      return next;
    });
    if (errors[name]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const handlePhotoSelect = (file) => {
    if (!file) return;
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        profilePhoto: 'Only JPG, PNG, WEBP, or GIF images are allowed.',
      }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        profilePhoto: 'Profile photo must be smaller than 5MB.',
      }));
      return;
    }
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.profilePhoto;
      return copy;
    });
    setPhotoFile(file);
    setRemovePhoto(false);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleRemovePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview('');
    setRemovePhoto(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleReset = () => {
    if (mode === 'edit' && initialStudent) {
      setValues({
        studentId: initialStudent.studentId || '',
        fullName: initialStudent.fullName || '',
        dateOfBirth: toInputDate(initialStudent.dateOfBirth),
        gender: initialStudent.gender || '',
        email: initialStudent.email || '',
        mobileNumber: initialStudent.mobileNumber || '',
        department: initialStudent.department || '',
        course: initialStudent.course || '',
        yearOfStudy: initialStudent.yearOfStudy || '',
        academicSemester: initialStudent.academicSemester || '',
        registerNumber: initialStudent.registerNumber || '',
        address: initialStudent.address || '',
        city: initialStudent.city || '',
        state: initialStudent.state || '',
        pincode: initialStudent.pincode || '',
        parentName: initialStudent.parentName || '',
        parentContactNumber: initialStudent.parentContactNumber || '',
        admissionDate: toInputDate(initialStudent.admissionDate),
        status: initialStudent.status || 'Active',
      });
      setPhotoPreview(getPhotoUrl(initialStudent.profilePhoto));
    } else {
      setValues({
        ...INITIAL_VALUES,
        studentId: generatedStudentId || '',
        admissionDate: new Date().toISOString().split('T')[0],
      });
      setPhotoPreview('');
    }
    setPhotoFile(null);
    setRemovePhoto(false);
    setErrors({});
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateStudentForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstErrorField = Object.keys(validationErrors)[0];
      const el = document.querySelector(`[name="${firstErrorField}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const formData = new FormData();
    Object.entries(values).forEach(([key, val]) => {
      formData.append(key, String(val).trim());
    });
    if (photoFile) {
      formData.append('profilePhoto', photoFile);
    }
    if (mode === 'edit' && removePhoto) {
      formData.append('removePhoto', 'true');
    }

    await onSubmit(formData, handleReset);
  };

  const displayedStudentId =
    values.studentId || (mode === 'edit' ? initialStudent?.studentId : generatedStudentId);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Top Banner with Auto-Generated Student ID */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-obsidian-950 via-obsidian-900 to-crimson-800 p-5 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-crimson-500/25 ring-1 ring-crimson-400/40">
            <Sparkles className="h-5 w-5 text-crimson-200" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-crimson-200">
              {mode === 'edit' ? 'Editing Student Record' : 'Auto-Generated Student ID'}
            </p>
            <p className="font-mono text-lg font-bold tracking-wide text-white">
              {displayedStudentId || 'Auto-assigned on save'}
            </p>
          </div>
        </div>
        <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-crimson-100 ring-1 ring-white/15">
          All fields marked * are required
        </span>
      </div>

      {serverMessage && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
          <div>
            <p className="font-bold">Submission Error</p>
            <p className="mt-0.5 text-xs">{serverMessage}</p>
          </div>
        </div>
      )}

      {/* Section 1: Personal Info & Photo Upload */}
      <div className="glass-card p-6">
        <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-3 dark:border-rose-900/40">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-crimson-500/15 text-crimson-600 dark:text-crimson-300">
            <User className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Personal Information & Profile Photo
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Identity details and portrait upload
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Photo Dropzone */}
          <div className="lg:col-span-4">
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Profile Photo
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const dropped = e.dataTransfer.files?.[0];
                handlePhotoSelect(dropped);
              }}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition-all ${
                dragActive
                  ? 'border-crimson-500 bg-crimson-50/70 dark:bg-crimson-900/30'
                  : 'border-slate-200 bg-rose-50/30 hover:border-crimson-400 dark:border-rose-900/40 dark:bg-obsidian-900/50'
              }`}
            >
              {photoPreview ? (
                <div className="relative">
                  <img
                    src={photoPreview}
                    alt="Student preview"
                    className="h-32 w-32 rounded-2xl object-cover shadow-md ring-4 ring-crimson-500/20"
                  />
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-crimson-600 text-white shadow-md hover:bg-crimson-700"
                    title="Remove photo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-crimson-500/10 text-crimson-600 dark:text-crimson-300">
                  <UploadCloud className="h-8 w-8" />
                </div>
              )}

              <p className="mt-3 text-xs font-semibold text-slate-700 dark:text-slate-200">
                Drag & drop photo here, or
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 rounded-xl bg-crimson-600/10 px-3.5 py-1.5 text-xs font-semibold text-crimson-700 transition-colors hover:bg-crimson-600/20 dark:text-crimson-300"
              >
                Browse Image
              </button>
              <p className="mt-2 text-[11px] text-slate-400">JPG, PNG, WEBP up to 5MB</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => handlePhotoSelect(e.target.files?.[0])}
                className="hidden"
              />
            </div>
            <FieldError error={errors.profilePhoto} />
          </div>

          {/* Identity Fields */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Student ID
              </label>
              <input
                type="text"
                name="studentId"
                value={values.studentId}
                onChange={handleChange}
                placeholder={generatedStudentId || 'Auto-assigned (e.g., STU-2026-0001)'}
                className={`input-field font-mono uppercase ${errors.studentId ? 'input-error' : ''}`}
              />
              <FieldError error={errors.studentId} />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Full Name *
              </label>
              <input
                type="text"
                name="fullName"
                value={values.fullName}
                onChange={handleChange}
                placeholder="e.g., Priya Nair"
                className={`input-field ${errors.fullName ? 'input-error' : ''}`}
              />
              <FieldError error={errors.fullName} />
            </div>

            <div>
              <label className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                <span>Date of Birth *</span>
                {computedAge !== null && computedAge >= 0 && (
                  <span className="rounded-md bg-crimson-500/10 px-2 py-0.5 text-[11px] font-bold text-crimson-600 dark:text-crimson-300">
                    Age: {computedAge} yrs
                  </span>
                )}
              </label>
              <input
                type="date"
                name="dateOfBirth"
                value={values.dateOfBirth}
                onChange={handleChange}
                className={`input-field ${errors.dateOfBirth ? 'input-error' : ''}`}
              />
              <FieldError error={errors.dateOfBirth} />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Gender *
              </label>
              <select
                name="gender"
                value={values.gender}
                onChange={handleChange}
                className={`input-field ${errors.gender ? 'input-error' : ''}`}
              >
                <option value="">Select gender</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <FieldError error={errors.gender} />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  name="email"
                  value={values.email}
                  onChange={handleChange}
                  placeholder="student@university.edu"
                  className={`input-field pl-9 ${errors.email ? 'input-error' : ''}`}
                />
              </div>
              <FieldError error={errors.email} />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Mobile Number (Optional)
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="tel"
                  name="mobileNumber"
                  value={values.mobileNumber}
                  onChange={handleChange}
                  placeholder="+91 9876543210"
                  className={`input-field pl-9 ${errors.mobileNumber ? 'input-error' : ''}`}
                />
              </div>
              <FieldError error={errors.mobileNumber} />
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Academic Information */}
      <div className="glass-card p-6">
        <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-3 dark:border-slate-700/60">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-crimson-500/15 text-crimson-600 dark:text-crimson-300">
            <BookOpen className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Academic Enrollment Details
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Program, semester, register number, and admission status
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Department *
            </label>
            <select
              name="department"
              value={values.department}
              onChange={handleChange}
              className={`input-field ${errors.department ? 'input-error' : ''}`}
            >
              <option value="">Select department</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
            <FieldError error={errors.department} />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Course *
            </label>
            <select
              name="course"
              value={values.course}
              onChange={handleChange}
              disabled={!values.department}
              className={`input-field disabled:cursor-not-allowed disabled:opacity-60 ${
                errors.course ? 'input-error' : ''
              }`}
            >
              <option value="">
                {values.department ? 'Select course' : 'Select department first'}
              </option>
              {availableCourses.map((course) => (
                <option key={course} value={course}>
                  {course}
                </option>
              ))}
            </select>
            <FieldError error={errors.course} />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Register Number *
            </label>
            <input
              type="text"
              name="registerNumber"
              value={values.registerNumber}
              onChange={handleChange}
              placeholder="e.g., REG2026CS001"
              className={`input-field font-mono uppercase ${
                errors.registerNumber ? 'input-error' : ''
              }`}
            />
            <FieldError error={errors.registerNumber} />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Year of Study *
            </label>
            <select
              name="yearOfStudy"
              value={values.yearOfStudy}
              onChange={handleChange}
              className={`input-field ${errors.yearOfStudy ? 'input-error' : ''}`}
            >
              <option value="">Select year</option>
              {YEARS_OF_STUDY.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
            <FieldError error={errors.yearOfStudy} />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Academic Semester *
            </label>
            <select
              name="academicSemester"
              value={values.academicSemester}
              onChange={handleChange}
              className={`input-field ${errors.academicSemester ? 'input-error' : ''}`}
            >
              <option value="">Select semester</option>
              {ACADEMIC_SEMESTERS.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
            <FieldError error={errors.academicSemester} />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Admission Date *
            </label>
            <input
              type="date"
              name="admissionDate"
              value={values.admissionDate}
              onChange={handleChange}
              className={`input-field ${errors.admissionDate ? 'input-error' : ''}`}
            />
            <FieldError error={errors.admissionDate} />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Enrollment Status
            </label>
            <select
              name="status"
              value={values.status}
              onChange={handleChange}
              className="input-field"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Section 3: Address & Guardian Information */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="glass-card p-6">
          <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-3 dark:border-slate-700/60">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
              <MapPin className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Residential Address
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Permanent mailing location
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Street Address *
              </label>
              <textarea
                name="address"
                rows={2}
                value={values.address}
                onChange={handleChange}
                placeholder="House no., street, landmark"
                className={`input-field resize-none ${errors.address ? 'input-error' : ''}`}
              />
              <FieldError error={errors.address} />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                City *
              </label>
              <input
                type="text"
                name="city"
                value={values.city}
                onChange={handleChange}
                placeholder="e.g., Bengaluru"
                className={`input-field ${errors.city ? 'input-error' : ''}`}
              />
              <FieldError error={errors.city} />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                State *
              </label>
              <input
                type="text"
                name="state"
                value={values.state}
                onChange={handleChange}
                placeholder="e.g., Karnataka"
                className={`input-field ${errors.state ? 'input-error' : ''}`}
              />
              <FieldError error={errors.state} />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Pincode *
              </label>
              <input
                type="text"
                name="pincode"
                value={values.pincode}
                onChange={handleChange}
                placeholder="e.g., 560001"
                className={`input-field font-mono ${errors.pincode ? 'input-error' : ''}`}
              />
              <FieldError error={errors.pincode} />
            </div>
          </div>
        </div>

        <div className="glass-card flex flex-col justify-between p-6">
          <div>
            <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-3 dark:border-slate-700/60">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Parent / Guardian Contact
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Emergency and academic guardian information
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Parent / Guardian Name *
                </label>
                <input
                  type="text"
                  name="parentName"
                  value={values.parentName}
                  onChange={handleChange}
                  placeholder="e.g., Suresh Nair"
                  className={`input-field ${errors.parentName ? 'input-error' : ''}`}
                />
                <FieldError error={errors.parentName} />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Parent Contact Number (Optional)
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="tel"
                    name="parentContactNumber"
                    value={values.parentContactNumber}
                    onChange={handleChange}
                    placeholder="+91 9845012345"
                    className={`input-field pl-9 ${
                      errors.parentContactNumber ? 'input-error' : ''
                    }`}
                  />
                </div>
                <FieldError error={errors.parentContactNumber} />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5 dark:border-slate-700/60">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                disabled={submitting}
                className="btn-secondary"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              disabled={submitting}
              className="btn-secondary"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
            <button type="submit" disabled={submitting} className="btn-primary min-w-[165px]">
              <Save className="h-4 w-4" />
              {submitting
                ? mode === 'edit'
                  ? 'Saving Changes...'
                  : 'Registering...'
                : mode === 'edit'
                ? 'Save Profile Changes'
                : 'Submit Registration'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
