/**
 * Map Context
 * Manages map-related state and real-time location updates
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { joinBus, leaveBus, addListener, removeListener } from '../services/socketService';
import { startTracking, stopTracking } from '../services/locationService';

// Create context
const MapContext = createContext();

// Map provider component
export const MapProvider = ({ children }) => {
  // Bus locations for multiple buses (Admin view)
  const [busLocations, setBusLocations] = useState({});

  // Single bus location (Student view)
  const [myBusLocation, setMyBusLocation] = useState(null);

  // Current bus info
  const [currentBus, setCurrentBus] = useState(null);

  // Loading state
  const [loading, setLoading] = useState(false);

  // Error state
  const [error, setError] = useState(null);

  // Trip status
  const [tripActive, setTripActive] = useState(false);

  // Selected bus for focus
  const [selectedBusId, setSelectedBusId] = useState(null);

  // Store callbacks to remove them later
  const locationCallbackRef = useRef(null);
  const tripStatusCallbackRef = useRef(null);

  // Join a specific bus room (for students)
  const joinBusRoom = useCallback((busId) => {
    setLoading(true);
    setError(null);

    joinBus(busId);

    // Set up listener for location updates
    const handleLocationUpdate = (data) => {
      if (data.busId === busId) {
        setMyBusLocation({
          latitude: data.latitude,
          longitude: data.longitude,
          speed: data.speed,
          heading: data.heading,
          timestamp: data.timestamp,
        });
      }
    };

    // Set up listener for trip status
    const handleTripStatus = (data) => {
      if (data.busId === busId) {
        setTripActive(data.isTripActive);
      }
    };

    addListener('location_update', handleLocationUpdate);
    addListener('trip_status', handleTripStatus);

    locationCallbackRef.current = handleLocationUpdate;
    tripStatusCallbackRef.current = handleTripStatus;

    setLoading(false);
  }, []);

  // Leave bus room
  const leaveBusRoom = useCallback((busId) => {
    leaveBus(busId);

    // Remove listeners
    if (locationCallbackRef.current) {
      removeListener('location_update', locationCallbackRef.current);
    }
    if (tripStatusCallbackRef.current) {
      removeListener('trip_status', tripStatusCallbackRef.current);
    }

    setMyBusLocation(null);
    setCurrentBus(null);
    setTripActive(false);
  }, []);

  // Subscribe to all buses (Admin)
  const subscribeToAllBuses = useCallback((buses) => {
    // Initialize all bus locations
    const initialLocations = {};
    buses.forEach(bus => {
      initialLocations[bus.busId] = {
        latitude: null,
        longitude: null,
        speed: 0,
        heading: 0,
        timestamp: null,
        busNumber: bus.busNumber,
        routeName: bus.routeName,
        isTripActive: bus.isTripActive,
      };
    });
    setBusLocations(initialLocations);

    // Set up listener for all buses location updates
    const handleLocationUpdate = (data) => {
      setBusLocations(prev => ({
        ...prev,
        [data.busId]: {
          ...prev[data.busId],
          latitude: data.latitude,
          longitude: data.longitude,
          speed: data.speed,
          heading: data.heading,
          timestamp: data.timestamp,
        },
      }));
    };

    addListener('location_update', handleLocationUpdate);
    locationCallbackRef.current = handleLocationUpdate;
  }, []);

  // Update single bus location (for Admin map)
  const updateBusLocation = useCallback((busId, location) => {
    setBusLocations(prev => ({
      ...prev,
      [busId]: {
        ...prev[busId],
        ...location,
      },
    }));
  }, []);

  // Clear all locations
  const clearLocations = useCallback(() => {
    setBusLocations({});
    setMyBusLocation(null);
    setCurrentBus(null);
    setTripActive(false);
    setSelectedBusId(null);
  }, []);

  // Set error
  const setMapError = useCallback((errorMsg) => {
    setError(errorMsg);
    setTimeout(() => setError(null), 5000);
  }, []);

  // Set current bus info
  const setBusInfo = useCallback((bus) => {
    setCurrentBus(bus);
  }, []);

  // Start tracking location (for Driver)
  const startLocationTracking = useCallback((callback) => {
    startTracking(callback);
  }, []);

  // Stop location tracking
  const stopLocationTracking = useCallback(() => {
    stopTracking();
  }, []);

  const value = {
    // State
    busLocations,
    myBusLocation,
    currentBus,
    loading,
    error,
    tripActive,
    selectedBusId,

    // Actions
    joinBusRoom,
    leaveBusRoom,
    subscribeToAllBuses,
    updateBusLocation,
    clearLocations,
    setBusInfo,
    setSelectedBusId,
    startLocationTracking,
    stopLocationTracking,
    setMapError,
  };

  return (
    <MapContext.Provider value={value}>
      {children}
    </MapContext.Provider>
  );
};

// Custom hook to use map context
export const useMap = () => {
  const context = useContext(MapContext);

  if (!context) {
    throw new Error('useMap must be used within a MapProvider');
  }

  return context;
};

export default MapContext;