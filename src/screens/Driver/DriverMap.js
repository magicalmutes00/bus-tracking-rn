/**
 * Driver Map Screen
 * Shows driver's current location with trip tracking controls
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Alert,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useAuth } from '../../context/AuthContext';
import { getBusById } from '../../services/busService';
import { startTrip as startTripService, stopTrip as stopTripService } from '../../services/busService';
import { startTracking, stopTracking, getCurrentLocation } from '../../services/locationService';
import { sendLocationUpdate } from '../../services/socketService';
import { updateLocation } from '../../services/userService';
import Card from '../../components/common/Card';
import Loading from '../../components/common/Loading';

const { width, height } = Dimensions.get('window');

// Default center (India)
const DEFAULT_CENTER = {
  latitude: 28.6139,
  longitude: 77.2090,
  latitudeDelta: 0.01,
  longitudeDelta: 0.01,
};

const DriverMap = ({ navigation }) => {
  const mapRef = useRef(null);
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [bus, setBus] = useState(null);
  const [tripActive, setTripActive] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [isLocationTracking, setIsLocationTracking] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);

  // Load initial data
  useEffect(() => {
    loadDriverData();

    return () => {
      // Cleanup: stop tracking on unmount
      if (isLocationTracking) {
        stopTracking();
      }
    };
  }, []);

  // Start/stop location tracking based on trip status
  useEffect(() => {
    if (tripActive && !isLocationTracking) {
      startLocationTracking();
    } else if (!tripActive && isLocationTracking) {
      stopLocationTracking();
    }
  }, [tripActive, isLocationTracking]);

  const loadDriverData = async () => {
    try {
      const response = await getBusById(user.assignedBus?._id || user.assignedBus);
      if (response.data?.bus) {
        setBus(response.data.bus);
        setTripActive(response.data.bus.isTripActive || false);
      }
    } catch (error) {
      console.error('Error loading driver data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Location tracking callback
  const locationCallback = useCallback((location) => {
    if (location.error) {
      console.error('Location error:', location.error);
      return;
    }

    const newLocation = {
      latitude: location.latitude,
      longitude: location.longitude,
      speed: location.speed || 0,
      heading: location.heading || 0,
      accuracy: location.accuracy,
      timestamp: location.timestamp,
    };

    setCurrentLocation(newLocation);
    setGpsAccuracy(location.accuracy);
    setLastUpdate(new Date());

    // Center map on new location
    if (mapRef.current && location.latitude && location.longitude) {
      mapRef.current.animateToRegion({
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      }, 500);
    }

    // Send location update via socket
    if (bus && tripActive) {
      sendLocationUpdate({
        busId: bus._id,
        latitude: location.latitude,
        longitude: location.longitude,
        speed: location.speed || 0,
        heading: location.heading || 0,
      });

      // Also update via API for persistence
      updateLocation({
        busId: bus._id,
        latitude: location.latitude,
        longitude: location.longitude,
        speed: location.speed || 0,
        heading: location.heading || 0,
      });
    }
  }, [bus, tripActive]);

  const startLocationTracking = async () => {
    try {
      await startTracking(locationCallback);
      setIsLocationTracking(true);
    } catch (error) {
      console.error('Error starting location tracking:', error);
      Alert.alert('Error', 'Failed to start location tracking');
    }
  };

  const stopLocationTracking = () => {
    stopTracking();
    setIsLocationTracking(false);
  };

  const handleStartTrip = async () => {
    if (!bus) {
      Alert.alert('Error', 'No bus assigned');
      return;
    }

    try {
      // Get initial location before starting trip
      const location = await getCurrentLocation();
      setCurrentLocation({
        latitude: location.latitude,
        longitude: location.longitude,
        speed: location.speed,
        heading: location.heading,
        accuracy: location.accuracy,
        timestamp: location.timestamp,
      });
      setGpsAccuracy(location.accuracy);
      setLastUpdate(new Date());

      // Start the trip via API
      await startTripService(bus._id);
      setTripActive(true);

      Alert.alert('Trip Started', 'Your trip has been started successfully');
    } catch (error) {
      console.error('Error starting trip:', error);
      Alert.alert('Error', 'Failed to start trip');
    }
  };

  const handleStopTrip = async () => {
    if (!bus) {
      return;
    }

    Alert.alert(
      'Stop Trip',
      'Are you sure you want to stop the current trip?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Stop',
          style: 'destructive',
          onPress: async () => {
            try {
              // Stop the trip via API
              await stopTripService(bus._id);
              setTripActive(false);

              Alert.alert('Trip Stopped', 'Your trip has been ended');
            } catch (error) {
              console.error('Error stopping trip:', error);
              Alert.alert('Error', 'Failed to stop trip');
            }
          },
        },
      ]
    );
  };

  const centerOnLocation = () => {
    if (mapRef.current && currentLocation) {
      mapRef.current.animateToRegion({
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      }, 500);
    }
  };

  if (loading) {
    return <Loading message="Loading map..." />;
  }

  return (
    <View style={styles.container}>
      {/* Map */}
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={currentLocation ? {
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        } : DEFAULT_CENTER}
        showsUserLocation={false}
        showsMyLocationButton={false}
      >
        {/* Driver Location Marker */}
        {currentLocation && currentLocation.latitude && (
          <Marker
            coordinate={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude,
            }}
            title="Your Location"
            description={bus ? `Bus ${bus.busNumber}` : 'Driver'}
            rotation={currentLocation.heading || 0}
            pinColor="#28a745"
          />
        )}
      </MapView>

      {/* GPS Status Indicator */}
      <View style={styles.gpsStatus}>
        <View style={[
          styles.gpsIndicator,
          isLocationTracking ? styles.gpsOn : styles.gpsOff
        ]} />
        <Text style={styles.gpsStatusText}>
          {isLocationTracking ? 'GPS Tracking ON' : 'GPS Tracking OFF'}
        </Text>
      </View>

      {/* Speed Display */}
      {currentLocation && (
        <View style={styles.speedDisplay}>
          <Text style={styles.speedValue}>
            {currentLocation.speed ? `${(currentLocation.speed * 3.6).toFixed(1)}` : '0'}
          </Text>
          <Text style={styles.speedUnit}>km/h</Text>
        </View>
      )}

      {/* Trip Toggle Button */}
      <View style={styles.tripToggleContainer}>
        <TouchableOpacity
          style={[
            styles.tripToggleButton,
            tripActive ? styles.tripStopButton : styles.tripStartButton
          ]}
          onPress={tripActive ? handleStopTrip : handleStartTrip}
        >
          <Text style={styles.tripToggleText}>
            {tripActive ? 'STOP TRIP' : 'START TRIP'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Info Panel */}
      <View style={styles.infoPanel}>
        {/* Stats Bar */}
        <View style={styles.statsBar}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Bus</Text>
            <Text style={styles.statValue}>
              {bus?.busNumber || 'N/A'}
            </Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Route</Text>
            <Text style={styles.statValue} numberOfLines={1}>
              {bus?.routeName || 'N/A'}
            </Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text style={styles.statLabel}>GPS</Text>
            <Text style={styles.statValue}>
              {gpsAccuracy ? `${gpsAccuracy.toFixed(0)}m` : '--'}
            </Text>
          </View>
        </View>

        {/* Location Info */}
        {currentLocation && (
          <View style={styles.locationInfo}>
            <Text style={styles.locationCoords}>
              {currentLocation.latitude?.toFixed(6)}, {currentLocation.longitude?.toFixed(6)}
            </Text>
            {lastUpdate && (
              <Text style={styles.lastUpdate}>
                Updated {lastUpdate.toLocaleTimeString()}
              </Text>
            )}
          </View>
        )}

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionBtn} onPress={centerOnLocation}>
            <Text style={styles.actionBtnText}>📍 Center</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => navigation.navigate('DriverDashboard')}
          >
            <Text style={styles.actionBtnText}>📊 Dashboard</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  driverMarker: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0066CC',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  driverMarkerText: {
    fontSize: 24,
  },
  gpsStatus: {
    position: 'absolute',
    top: 16,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  gpsIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  gpsOn: {
    backgroundColor: '#28a745',
  },
  gpsOff: {
    backgroundColor: '#dc3545',
  },
  gpsStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
  },
  speedDisplay: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  speedValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#0066CC',
  },
  speedUnit: {
    fontSize: 12,
    color: '#666',
  },
  tripToggleContainer: {
    position: 'absolute',
    top: 80,
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  tripToggleButton: {
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 25,
    minWidth: 160,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  tripStartButton: {
    backgroundColor: '#28a745',
  },
  tripStopButton: {
    backgroundColor: '#dc3545',
  },
  tripToggleText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  infoPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
    paddingBottom: 20,
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    color: '#999',
  },
  statValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#eee',
  },
  locationInfo: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  locationCoords: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  lastUpdate: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 16,
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionBtnText: {
    color: '#333',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default DriverMap;
