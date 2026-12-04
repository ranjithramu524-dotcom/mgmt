import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

export const AUTH_TOKEN_KEY = 'courseflow_auth_token';

api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore storage errors
  }
  return config;
});

function mapErrorKeysToCamel(errors = {}) {
  const keyMap = {
    student_id: 'studentId',
    full_name: 'fullName',
    date_of_birth: 'dateOfBirth',
    mobile_number: 'mobileNumber',
    year_of_study: 'yearOfStudy',
    semester: 'academicSemester',
    register_number: 'registerNumber',
    guardian_name: 'parentName',
    guardian_contact: 'parentContactNumber',
    admission_date: 'admissionDate',
    profile_photo: 'profilePhoto',
  };
  const mapped = {};
  Object.entries(errors).forEach(([k, v]) => {
    mapped[keyMap[k] || k] = v;
  });
  return mapped;
}

export function normalizeStudent(row) {
  if (!row) return null;
  return {
    ...row,
    _id: String(row.id ?? row._id),
    id: row.id ?? row._id,
    studentId: row.student_id ?? row.studentId,
    fullName: row.full_name ?? row.fullName,
    profilePhoto: row.profile_photo ?? row.profilePhoto ?? '',
    dateOfBirth: row.date_of_birth ?? row.dateOfBirth,
    mobileNumber: row.mobile_number ?? row.mobileNumber ?? '',
    yearOfStudy: row.year_of_study ?? row.yearOfStudy,
    academicSemester: row.semester ?? row.academicSemester,
    registerNumber: row.register_number ?? row.registerNumber,
    parentName: row.guardian_name ?? row.parentName,
    parentContactNumber: row.guardian_contact ?? row.parentContactNumber ?? '',
    admissionDate: row.admission_date ?? row.admissionDate,
    createdAt: row.created_at ?? row.createdAt,
    updatedAt: row.updated_at ?? row.updatedAt,
  };
}

function normalizeUser(user) {
  if (!user) return null;
  return {
    ...user,
    _id: String(user.id ?? user._id),
    fullName: user.full_name ?? user.fullName,
    student: user.student ? normalizeStudent(user.student) : null,
  };
}

export const authApi = {
  login: async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    return {
      ...data,
      data: {
        ...data.data,
        user: normalizeUser(data.data?.user),
      },
    };
  },
  registerAccount: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return {
      ...data,
      data: {
        ...data.data,
        user: normalizeUser(data.data?.user),
      },
    };
  },
  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return normalizeUser(data.data);
  },
};

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data) {
    return {
      message: error.response.data.message || fallback,
      errors: mapErrorKeysToCamel(error.response.data.errors || {}),
      status: error.response.status,
    };
  }
  return {
    message: error?.message || fallback,
    errors: {},
    status: 0,
  };
}

export const studentApi = {
  getHealth: async () => {
    const { data } = await api.get('/health');
    return data;
  },

  getNextStudentId: async () => {
    const { data } = await api.get('/students/next-id');
    return data.data.next_student_id ?? data.data.nextStudentId;
  },

  getStats: async () => {
    const { data } = await api.get('/analytics');
    const raw = data.data;
    return {
      ...raw,
      recentStudents: (raw.recentStudents || []).map(normalizeStudent),
      activityTimeline: (raw.activityTimeline || []).map((item) => ({
        ...item,
        _id: String(item.id ?? item._id),
        studentId: item.student_id ?? item.studentId,
        fullName: item.full_name ?? item.fullName,
        profilePhoto: item.profile_photo ?? item.profilePhoto ?? '',
      })),
    };
  },

  getStudents: async (params = {}) => {
    const { data } = await api.get('/students', { params });
    return {
      ...data,
      data: (data.data || []).map(normalizeStudent),
    };
  },

  searchStudents: async (query, params = {}) => {
    const { data } = await api.get('/students/search', {
      params: { query, ...params },
    });
    return {
      ...data,
      data: (data.data || []).map(normalizeStudent),
    };
  },

  getStudentById: async (id) => {
    const { data } = await api.get(`/students/${encodeURIComponent(id)}`);
    return normalizeStudent(data.data);
  },

  createStudent: async (formData) => {
    const { data } = await api.post('/students', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return {
      ...data,
      data: normalizeStudent(data.data),
    };
  },

  updateStudent: async (id, formData) => {
    const { data } = await api.put(`/students/${encodeURIComponent(id)}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return {
      ...data,
      data: normalizeStudent(data.data),
    };
  },

  updateStudentStatus: async (id, status) => {
    const { data } = await api.patch(`/students/${encodeURIComponent(id)}/status`, { status });
    return {
      ...data,
      data: normalizeStudent(data.data),
    };
  },

  deleteStudent: async (id) => {
    const { data } = await api.delete(`/students/${encodeURIComponent(id)}`);
    return data;
  },
};

export const settingsApi = {
  getSettings: async () => {
    const { data } = await api.get('/settings');
    return data.data;
  },
  updateSettings: async (payload) => {
    const { data } = await api.put('/settings', payload);
    return data;
  },
};

export default api;
