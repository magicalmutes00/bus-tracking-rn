/**
 * Socket Service
 * Manages real-time communication with Socket.IO
 */

import { io } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Socket instance
let socket = null;

// Event listeners
const listeners = {};

// Socket server URL - use 10.0.2.2 for Android emulator, localhost for iOS
const SOCKET_URL = 'https://bus-trackapp-bk.onrender.com';

/**
 * Initialize socket connection
 * @param {string} token - JWT token for authentication
 * @param {string} userId - User ID
 * @param {string} role - User role
 */
export const initializeSocket = async (token, userId, role) => {
  // Disconnect existing socket if any
  if (socket) {
    socket.disconnect();
  }

  // Create new socket connection
  socket = io(SOCKET_URL, {
    auth: {
      token,
      userId,
      role,
    },
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });

  // Connection event handlers
  socket.on('connect', () => {
    console.log('Socket connected:', socket.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', reason);
  });

  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error.message);
  });

  // Location update handler
  socket.on('location_update', (data) => {
    console.log('Location update received:', data);
    notifyListeners('location_update', data);
  });

  // Trip status handler
  socket.on('trip_status', (data) => {
    console.log('Trip status update:', data);
    notifyListeners('trip_status', data);
  });

  // Error handler
  socket.on('error', (error) => {
    console.error('Socket error:', error);
    notifyListeners('error', error);
  });

  // Bus joined confirmation
  socket.on('bus_joined', (data) => {
    console.log('Joined bus:', data);
    notifyListeners('bus_joined', data);
  });

  return socket;
};

/**
 * Join a bus room to receive updates for that specific bus
 * @param {string} busId - Bus ID to join
 */
export const joinBus = (busId) => {
  if (socket) {
    socket.emit('join-bus', busId);
  }
};

/**
 * Leave a bus room
 * @param {string} busId - Bus ID to leave
 */
export const leaveBus = (busId) => {
  if (socket) {
    socket.emit('leave-bus', busId);
  }
};

/**
 * Send location update (Driver only)
 * @param {object} locationData - { busId, latitude, longitude, speed, heading }
 */
export const sendLocationUpdate = (locationData) => {
  if (socket) {
    socket.emit('location_update', locationData);
  }
};

/**
 * Subscribe to all bus updates (Admin only)
 */
export const subscribeAllBuses = () => {
  if (socket) {
    socket.emit('subscribe-all-buses');
  }
};

/**
 * Unsubscribe from all bus updates
 */
export const unsubscribeAllBuses = () => {
  if (socket) {
    socket.emit('unsubscribe-all-buses');
  }
};

/**
 * Notify trip started (Driver)
 * @param {string} busId - Bus ID
 */
export const notifyTripStarted = (busId) => {
  if (socket) {
    socket.emit('trip-started', { busId });
  }
};

/**
 * Notify trip stopped (Driver)
 * @param {string} busId - Bus ID
 */
export const notifyTripStopped = (busId) => {
  if (socket) {
    socket.emit('trip-stopped', { busId });
  }
};

/**
 * Request all buses location (Admin)
 */
export const requestAllBusesLocation = () => {
  if (socket) {
    socket.emit('get-all-buses-location');
  }
};

// Listen for all buses location response
export const onAllBusesLocation = (callback) => {
  if (socket) {
    socket.on('all-buses-location', callback);
  }
};

/**
 * Add event listener
 * @param {string} event - Event name
 * @param {function} callback - Callback function
 */
export const addListener = (event, callback) => {
  if (!listeners[event]) {
    listeners[event] = [];
  }
  listeners[event].push(callback);
};

/**
 * Remove event listener
 * @param {string} event - Event name
 * @param {function} callback - Callback function
 */
export const removeListener = (event, callback) => {
  if (listeners[event]) {
    listeners[event] = listeners[event].filter(cb => cb !== callback);
  }
};

/**
 * Notify all listeners of an event
 * @param {string} event - Event name
 * @param {any} data - Event data
 */
const notifyListeners = (event, data) => {
  if (listeners[event]) {
    listeners[event].forEach(callback => callback(data));
  }
};

/**
 * Disconnect socket
 */
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

/**
 * Get current socket instance
 */
export const getSocket = () => socket;

export default {
  initializeSocket,
  joinBus,
  leaveBus,
  sendLocationUpdate,
  subscribeAllBuses,
  unsubscribeAllBuses,
  notifyTripStarted,
  notifyTripStopped,
  requestAllBusesLocation,
  onAllBusesLocation,
  addListener,
  removeListener,
  disconnectSocket,
  getSocket,
};