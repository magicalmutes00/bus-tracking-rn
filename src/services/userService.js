/**
 * User Service
 * API calls for user management
 */

import api from './api';

// Get all users
export const getAllUsers = async (params) => {
  const response = await api.get('/api/users', { params });
  return response.data;
};

// Get all drivers
export const getDrivers = async () => {
  const response = await api.get('/api/users/drivers');
  return response.data;
};

// Get all students
export const getStudents = async (params) => {
  const response = await api.get('/api/users/students', { params });
  return response.data;
};

// Get single user
export const getUserById = async (userId) => {
  const response = await api.get(`/api/users/${userId}`);
  return response.data;
};

// Create user
export const createUser = async (userData) => {
  const response = await api.post('/api/users', userData);
  return response.data;
};

// Update user
export const updateUser = async (userId, userData) => {
  const response = await api.put(`/api/users/${userId}`, userData);
  return response.data;
};

// Delete user (deactivate)
export const deleteUser = async (userId) => {
  const response = await api.delete(`/api/users/${userId}`);
  return response.data;
};

// Assign bus to student
export const assignBusToStudent = async (userId, busId) => {
  const response = await api.put(`/api/users/${userId}/assign-bus`, { busId });
  return response.data;
};

// Update location (Driver)
export const updateLocation = async (locationData) => {
  const response = await api.post('/api/locations/update', locationData);
  return response.data;
};

// Get student's assigned bus location
export const getMyBusLocation = async () => {
  const response = await api.get('/api/locations/student');
  return response.data;
};

export default {
  getAllUsers,
  getDrivers,
  getStudents,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  assignBusToStudent,
  updateLocation,
  getMyBusLocation,
};