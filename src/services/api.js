/**
 * API Configuration and Axios Instance
 * Centralizes API configuration and interceptors
 */

import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Base URL - use 10.0.2.2 for Android emulator, localhost for iOS
// Change this to your server IP in production
const BASE_URL = 'https://bus-trackapp-bk.onrender.com';

// Create axios instance with default config
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - add auth token to all requests
api.interceptors.request.use(
  async (config) => {
    // Get token from storage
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

// Response interceptor - handle common errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Handle network errors
    if (!error.response) {
      console.error('Network error - server may be down');
      return Promise.reject({
        message: 'Network error. Please check your connection.',
        network: true,
      });
    }

    // Handle 401 unauthorized
    if (error.response?.status === 401) {
      // Clear stored data
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
      // Redirect to login will be handled by the auth context
      console.log('Session expired');
    }

    // Handle 403 forbidden
    if (error.response?.status === 403) {
      console.log('Access denied');
    }

    // Handle 404 not found
    if (error.response?.status === 404) {
      console.log('Resource not found');
    }

    // Handle server errors
    if (error.response?.status >= 500) {
      console.error('Server error');
    }

    return Promise.reject(error.response?.data || error);
  }
);

export default api;