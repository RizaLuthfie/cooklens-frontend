import React, {createContext, useState, useContext, useEffect} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {authService} from '../services/api';

const AuthContext = createContext({});

export const AuthProvider = ({children}) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStoredAuth();
  }, []);

  const loadStoredAuth = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('token');
      const storedUser = await AsyncStorage.getItem('user');
      
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.log('Error loading auth:', error);
    } finally {
      setLoading(false);
    }
  };

  // Login dengan Email & Password
  const login = async (email, password) => {
    try {
      const response = await authService.login(email, password);
      
      if (response.success && response.data) {
        const {token: newToken, user: userData} = response.data;
        
        await AsyncStorage.setItem('token', newToken);
        await AsyncStorage.setItem('user', JSON.stringify(userData));
        
        setToken(newToken);
        setUser(userData);
        
        return {success: true};
      }
      
      return response;
    } catch (error) {
      return {success: false, message: 'Terjadi kesalahan'};
    }
  };

  // Login dengan Token (untuk verifikasi email)
  const loginWithToken = async (newToken, userData) => {
    try {
      await AsyncStorage.setItem('token', newToken);
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      
      setToken(newToken);
      setUser(userData);
      
      return {success: true};
    } catch (error) {
      return {success: false, message: 'Gagal menyimpan sesi'};
    }
  };

  // Login dengan Google Sign-In
  const loginWithGoogle = async (newToken, userData) => {
    try {
      // Jika ada token dari backend, simpan
      if (newToken) {
        await AsyncStorage.setItem('token', newToken);
      }
      
      // Simpan user data
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      
      // Tandai bahwa user login via Google
      await AsyncStorage.setItem('loginMethod', 'google');
      
      setToken(newToken);
      setUser(userData);
      
      return {success: true};
    } catch (error) {
      console.log('Error loginWithGoogle:', error);
      return {success: false, message: 'Gagal menyimpan sesi Google'};
    }
  };

  // Logout
  const logout = async () => {
    try {
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('loginMethod');
      setToken(null);
      setUser(null);
    } catch (error) {
      console.log('Error logging out:', error);
    }
  };

  // Update User Data
  const updateUser = async (updatedUser) => {
    try {
      await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
    } catch (error) {
      console.log('Error updating user:', error);
    }
  };

  // Cek apakah login via Google
  const isGoogleUser = async () => {
    try {
      const loginMethod = await AsyncStorage.getItem('loginMethod');
      return loginMethod === 'google';
    } catch (error) {
      return false;
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      login,
      loginWithToken,
      loginWithGoogle,
      logout,
      updateUser,
      isGoogleUser,
      isAuthenticated: !!user,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);