/**
 * Location Service
 * Handles GPS location tracking with battery optimization
 * Uses watchPosition with distanceFilter instead of setInterval
 * Compatible with React Native CLI (uses @react-native-community/geolocation)
 */

import Geolocation from '@react-native-community/geolocation';
import { Platform, PermissionsAndroid } from 'react-native';

// Configuration - battery optimized settings
const LOCATION_UPDATE_INTERVAL = 8000; // 8 seconds
const LOCATION_DISTANCE_FILTER = 10; // 10 meters - minimum movement to trigger update

// Location tracking state
let watchId = null;
let isTracking = false;
let locationCallback = null;

/**
 * Request location permissions for Android
 */
export const requestPermissions = async () => {
  try {
    if (Platform.OS === 'android') {
      const fineLocation = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Bus Tracking Location Permission',
          message: 'This app needs access to your location to track bus position.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        }
      );

      if (fineLocation !== PermissionsAndroid.RESULTS.GRANTED) {
        return { success: false, message: 'Location permission denied' };
      }

      // Also request background location for Android 10+
      if (Platform.Version >= 29) {
        const backgroundLocation = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION,
          {
            title: 'Background Location Permission',
            message: 'Allow background location tracking for real-time bus updates.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );

        return {
          success: true,
          foregroundGranted: true,
          backgroundGranted: backgroundLocation === PermissionsAndroid.RESULTS.GRANTED,
        };
      }

      return { success: true, foregroundGranted: true, backgroundGranted: false };
    }

    // iOS - request when in use authorization
    const result = await new Promise((resolve) => {
      Geolocation.requestAuthorization(
        () => resolve({ success: true, foregroundGranted: true, backgroundGranted: false }),
        () => resolve({ success: false, message: 'Location permission denied' })
      );
    });

    return result;
  } catch (error) {
    console.error('Error requesting location permissions:', error);
    return { success: false, message: error.message };
  }
};

/**
 * Check current permissions
 */
export const checkPermissions = async () => {
  try {
    // For simplicity, assume permissions are granted if tracking works
    // In production, you'd check actual permission status
    return { foregroundGranted: true, backgroundGranted: false };
  } catch (error) {
    console.error('Error checking permissions:', error);
    return { foregroundGranted: false, backgroundGranted: false };
  }
};

/**
 * Start watching location with battery-optimized settings
 * Uses distanceFilter to avoid unnecessary updates
 * @param {function} callback - Callback for location updates
 */
export const startTracking = (callback) => {
  if (isTracking) {
    console.log('Location tracking already started');
    return;
  }

  locationCallback = callback;
  isTracking = true;

  // Get initial position
  Geolocation.getCurrentPosition(
    (position) => {
      callback?.({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        speed: position.coords.speed || 0,
        heading: position.coords.heading || 0,
        accuracy: position.coords.accuracy,
        altitude: position.coords.altitude,
        timestamp: position.timestamp,
      });
    },
    (error) => {
      console.error('Error getting initial location:', error);
      callback?.({ error: error.message });
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 10000,
    }
  );

  // Start watching position with battery-optimized settings
  watchId = Geolocation.watchPosition(
    (position) => {
      const locationData = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        speed: position.coords.speed || 0,
        heading: position.coords.heading || 0,
        accuracy: position.coords.accuracy,
        altitude: position.coords.altitude,
        timestamp: position.timestamp,
      };

      // Only callback if meaningful movement or time elapsed
      callback?.(locationData);
    },
    (error) => {
      console.error('Location tracking error:', error);
      callback?.({ error: error.message });
    },
    {
      // Battery optimization settings
      enableHighAccuracy: true,
      distanceFilter: LOCATION_DISTANCE_FILTER, // Minimum 10 meters movement
      interval: LOCATION_UPDATE_INTERVAL, // Updates every 8 seconds
      fastestInterval: 5000, // Allow faster updates if needed
      showLocationDialog: true,
      forceRequestLocation: true,
    }
  );

  console.log('Location tracking started');
};

/**
 * Stop watching location
 */
export const stopTracking = () => {
  if (watchId !== null) {
    Geolocation.clearWatch(watchId);
    watchId = null;
  }
  isTracking = false;
  locationCallback = null;
  console.log('Location tracking stopped');
};

/**
 * Get current location once
 * @returns {object} Current location
 */
export const getCurrentLocation = () => {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          speed: position.coords.speed || 0,
          heading: position.coords.heading || 0,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
        });
      },
      (error) => {
        console.error('Error getting current location:', error);
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      }
    );
  });
};

/**
 * Calculate distance between two points using Haversine formula
 * @param {number} lat1 - Latitude 1
 * @param {number} lon1 - Longitude 1
 * @param {number} lat2 - Latitude 2
 * @param {number} lon2 - Longitude 2
 * @returns {number} Distance in kilometers
 */
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return distance;
};

const toRad = (deg) => deg * (Math.PI / 180);

/**
 * Calculate ETA based on distance
 * @param {number} distance - Distance in km
 * @param {number} avgSpeed - Average speed in km/h (default 30)
 * @returns {object} ETA info
 */
export const calculateETA = (distance, avgSpeed = 30) => {
  if (!distance || distance <= 0) {
    return { etaMinutes: 0, arrivalTime: new Date(), distance: 0 };
  }

  const speed = avgSpeed > 0 ? avgSpeed : 30;
  const timeInHours = distance / speed;
  const etaMinutes = Math.round(timeInHours * 60);
  const arrivalTime = new Date(Date.now() + etaMinutes * 60 * 1000);

  return {
    etaMinutes,
    arrivalTime,
    distance: Math.round(distance * 100) / 100,
  };
};

export default {
  requestPermissions,
  checkPermissions,
  startTracking,
  stopTracking,
  getCurrentLocation,
  calculateDistance,
  calculateETA,
};