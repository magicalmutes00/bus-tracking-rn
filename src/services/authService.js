/**
 * Authentication Service
 * Handles all authentication-related API calls
 */

import api from './api';

// Login user
export const login = async (email, password) => {
  const response = await api.post('/api/auth/login', { email, password });
  return response.data;
};

// Register user
export const register = async (userData) => {
  const response = await api.post('/api/auth/register', userData);
  return response.data;
};

// Get current user
export const getMe = async () => {
  const response = await api.get('/api/auth/me');
  return response.data;
};

// Change password
export const changePassword = async (currentPassword, newPassword) => {
  const response = await api.put('/api/auth/password', { currentPassword, newPassword });
  return response.data;
};

// Logout (client-side cleanup)
export const logout = async () => {
  try {
    await api.post('/api/auth/logout');
  } catch (error) {
    // Ignore logout errors
  }
};

export default {
  login,
  register,
  getMe,
  changePassword,
  logout,
};