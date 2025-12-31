import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Base URL untuk API
const API_URL = 'https://cooklens-backend-production.up.railway.app/api'; 

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - tambah token ke setiap request
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle error global
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.log('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// ============================================
// AUTH SERVICE
// ============================================
export const authService = {
  // Register
  register: async (name, email, password) => {
    try {
      const response = await api.post('/auth/register', {name, email, password});
      return response.data;
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Gagal mendaftar',
        requireVerification: error.response?.data?.requireVerification,
        email: error.response?.data?.email,
      };
    }
  },

  // Login
  login: async (email, password) => {
    try {
      const response = await api.post('/auth/login', {email, password});
      return response.data;
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Gagal masuk',
        requireVerification: error.response?.data?.requireVerification,
        email: error.response?.data?.email,
      };
    }
  },

  // Verify Email
  verifyEmail: async (email, code) => {
    try {
      const response = await api.post('/auth/verify-email', {email, code});
      return response.data;
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Gagal verifikasi email',
      };
    }
  },

  // Resend Verification
  resendVerification: async (email) => {
    try {
      const response = await api.post('/auth/resend-verification', {email});
      return response.data;
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Gagal mengirim ulang kode',
      };
    }
  },

  // Forgot Password
  forgotPassword: async (email) => {
    try {
      const response = await api.post('/auth/forgot-password', {email});
      return response.data;
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Gagal mengirim kode reset',
      };
    }
  },

  // Reset Password
  resetPassword: async (email, code, newPassword) => {
    try {
      const response = await api.post('/auth/reset-password', {email, resetCode: code, newPassword});
      return response.data;
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Gagal reset password',
      };
    }
  },

  // ============================================
  // GOOGLE SIGN-IN - BARU!
  // ============================================
  googleSignIn: async (idToken) => {
    try {
      const response = await api.post('/auth/google', {idToken});
      return response.data;
    } catch (error) {
      console.log('Google Sign-In API Error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Gagal login dengan Google',
      };
    }
  },
};

// ============================================
// UPLOAD SERVICE
// ============================================
export const uploadService = {
  analyzeImage: async (imageUri) => {
    try {
      const formData = new FormData();
      formData.append('image', {
        uri: imageUri,
        type: 'image/jpeg',
        name: 'photo.jpg',
      });

      const token = await AsyncStorage.getItem('token');
      const response = await axios.post(`${API_URL}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
        timeout: 60000,
      });

      return response.data;
    } catch (error) {
      console.log('Upload Error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Gagal menganalisis gambar',
      };
    }
  },
};

// ============================================
// HISTORY SERVICE
// ============================================
export const historyService = {
  getHistory: async () => {
    try {
      const response = await api.get('/history');
      return response.data;
    } catch (error) {
      return {success: false, message: 'Gagal memuat riwayat', data: []};
    }
  },

  deleteHistory: async (id) => {
    try {
      const response = await api.delete(`/history/${id}`);
      return response.data;
    } catch (error) {
      return {success: false, message: 'Gagal menghapus riwayat'};
    }
  },

  clearAllHistory: async () => {
    try {
      const response = await api.delete('/history/clear/all');
      return response.data;
    } catch (error) {
      return {success: false, message: 'Gagal menghapus semua riwayat'};
    }
  },
};

// ============================================
// FAVORITES SERVICE
// ============================================
export const favoritesService = {
  getFavorites: async () => {
    try {
      const response = await api.get('/favorites');
      return response.data;
    } catch (error) {
      return {success: false, message: 'Gagal memuat favorit', data: []};
    }
  },

  addFavorite: async (recipe) => {
    try {
      const response = await api.post('/favorites', recipe);
      return response.data;
    } catch (error) {
      return {success: false, message: 'Gagal menambah favorit'};
    }
  },

  removeFavorite: async (id) => {
    try {
      const response = await api.delete(`/favorites/${id}`);
      return response.data;
    } catch (error) {
      return {success: false, message: 'Gagal menghapus favorit'};
    }
  },

  checkFavorite: async (recipeName) => {
    try {
      const response = await api.get(`/favorites/check/${encodeURIComponent(recipeName)}`);
      return response.data;
    } catch (error) {
      return {success: false, isFavorite: false};
    }
  },
};

// ============================================
// USER SERVICE - FIXED!
// ============================================
export const userService = {
  getProfile: async () => {
    try {
      const response = await api.get('/auth/profile');
      return response.data;
    } catch (error) {
      return {success: false, message: 'Gagal memuat profil'};
    }
  },

  updateProfile: async (data) => {
    try {
      const response = await api.put('/auth/update-profile', data);
      return response.data;
    } catch (error) {
      return {success: false, message: error.response?.data?.message || 'Gagal update profil'};
    }
  },

  changePassword: async (currentPassword, newPassword) => {
    try {
      const response = await api.put('/auth/change-password', {currentPassword, newPassword});
      return response.data;
    } catch (error) {
      return {success: false, message: error.response?.data?.message || 'Gagal ubah password'};
    }
  },

  uploadProfilePicture: async (imageUri) => {
    try {
      const formData = new FormData();
      formData.append('profilePicture', {
        uri: imageUri,
        type: 'image/jpeg',
        name: 'profile.jpg',
      });

      const token = await AsyncStorage.getItem('token');
      const response = await axios.post(`${API_URL}/auth/upload-profile-picture`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      });

      return response.data;
    } catch (error) {
      return {success: false, message: 'Gagal upload foto profil'};
    }
  },

  deleteAccount: async (password) => {
    try {
      const response = await api.delete('/auth/delete-account', {data: {password}});
      return response.data;
    } catch (error) {
      return {success: false, message: error.response?.data?.message || 'Gagal hapus akun'};
    }
  },
};

export default api;