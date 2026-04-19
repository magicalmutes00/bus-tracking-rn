/**
 * Bus Service
 * API calls for bus management
 */

import api from './api';

// Get all buses
export const getAllBuses = async () => {
  const response = await api.get('/api/buses');
  return response.data;
};

// Get single bus
export const getBusById = async (busId) => {
  const response = await api.get(`/api/buses/${busId}`);
  return response.data;
};

// Get bus location
export const getBusLocation = async (busId) => {
  const response = await api.get(`/api/buses/${busId}/location`);
  return response.data;
};

// Get all bus locations (Admin)
export const getAllBusLocations = async () => {
  const response = await api.get('/api/buses/locations');
  return response.data;
};

// Create bus (Admin)
export const createBus = async (busData) => {
  const response = await api.post('/api/buses', busData);
  return response.data;
};

// Update bus (Admin)
export const updateBus = async (busId, busData) => {
  const response = await api.put(`/api/buses/${busId}`, busData);
  return response.data;
};

// Delete bus (Admin)
export const deleteBus = async (busId) => {
  const response = await api.delete(`/api/buses/${busId}`);
  return response.data;
};

// Assign driver to bus (Admin)
export const assignDriver = async (busId, driverId) => {
  const response = await api.put(`/api/buses/${busId}/assign-driver`, { driverId });
  return response.data;
};

// Start trip (Driver)
export const startTrip = async (busId) => {
  const response = await api.put(`/api/buses/${busId}/trip`, { action: 'start' });
  return response.data;
};

// Stop trip (Driver)
export const stopTrip = async (busId) => {
  const response = await api.put(`/api/buses/${busId}/trip`, { action: 'stop' });
  return response.data;
};

export default {
  getAllBuses,
  getBusById,
  getBusLocation,
  getAllBusLocations,
  createBus,
  updateBus,
  deleteBus,
  assignDriver,
  startTrip,
  stopTrip,
};