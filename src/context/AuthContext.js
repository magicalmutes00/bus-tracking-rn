/**
 * Auth Context
 * Manages authentication state across the app
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { login, logout, getMe } from '../services/authService';
import { initializeSocket, disconnectSocket } from '../services/socketService';

// Create context
const AuthContext = createContext();

// Auth provider component
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState(null);

  // Initialize auth state on app start
  useEffect(() => {
    initializeAuth();
  }, []);

  // Initialize authentication
  const initializeAuth = async () => {
    try {
      // Check for stored token
      const token = await AsyncStorage.getItem('token');

      if (token) {
        // Validate token by fetching user data
        const response = await getMe();
        setUser(response.data.user);
        setIsAuthenticated(true);

        // Initialize socket connection
        initializeSocket(token, response.data.user._id, response.data.user.role);
      }
    } catch (error) {
      // Token invalid or expired
      console.log('Auth initialization failed:', error);
      await clearAuth();
    } finally {
      setLoading(false);
    }
  };

  // Login function
  const loginUser = async (email, password) => {
    setError(null);
    setLoading(true);

    try {
      const response = await login(email, password);

      // Store token and user
      await AsyncStorage.setItem('token', response.data.token);
      await AsyncStorage.setItem('user', JSON.stringify(response.data.user));

      // Update state
      setUser(response.data.user);
      setIsAuthenticated(true);

      // Initialize socket with new token
      initializeSocket(
        response.data.token,
        response.data.user._id,
        response.data.user.role
      );

      return { success: true };
    } catch (error) {
      const errorMessage = error.data?.message || error.message || 'Login failed';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Logout function
  const logoutUser = async () => {
    try {
      await logout();
    } catch (error) {
      // Ignore logout errors
    }

    // Disconnect socket
    disconnectSocket();

    // Clear storage and state
    await clearAuth();
  };

  // Clear authentication
  const clearAuth = async () => {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    setUser(null);
    setIsAuthenticated(false);
    setError(null);
  };

  // Update user data
  const updateUserData = (userData) => {
    setUser(userData);
    AsyncStorage.setItem('user', JSON.stringify(userData));
  };

  // Clear error
  const clearError = () => {
    setError(null);
  };

  const value = {
    user,
    loading,
    isAuthenticated,
    error,
    loginUser,
    logoutUser,
    updateUserData,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};

export default AuthContext;