/**
 * Driver Dashboard
 * Shows assigned bus info, trip status, and quick stats
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { getBusById } from '../../services/busService';
import { startTrip as startTripService, stopTrip as stopTripService } from '../../services/busService';
import { startTracking, stopTracking, getCurrentLocation } from '../../services/locationService';
import { sendLocationUpdate } from '../../services/socketService';
import { updateLocation } from '../../services/userService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Loading from '../../components/common/Loading';

const DriverDashboard = ({ navigation }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [bus, setBus] = useState(null);
  const [tripActive, setTripActive] = useState(false);
  const [isLocationTracking, setIsLocationTracking] = useState(false);
  const [stats, setStats] = useState({
    tripsCompleted: 0,
    hoursDriven: 0,
    distanceCovered: 0,
  });
  const [currentLocation, setCurrentLocation] = useState(null);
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
      // Get assigned bus for this driver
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

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDriverData();
    setRefreshing(false);
  };

  // Location tracking callback
  const locationCallback = useCallback((location) => {
    if (location.error) {
      console.error('Location error:', location.error);
      return;
    }

    setCurrentLocation({
      latitude: location.latitude,
      longitude: location.longitude,
      speed: location.speed,
      heading: location.heading,
      accuracy: location.accuracy,
      timestamp: location.timestamp,
    });
    setLastUpdate(new Date());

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
    setCurrentLocation(null);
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
        timestamp: location.timestamp,
      });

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

              // Update local stats
              setStats(prev => ({
                ...prev,
                tripsCompleted: prev.tripsCompleted + 1,
              }));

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

  if (loading) {
    return <Loading message="Loading dashboard..." />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Welcome */}
      <View style={styles.welcomeSection}>
        <Text style={styles.welcomeText}>Welcome, {user?.firstName}!</Text>
        <Text style={styles.dateText}>
          {new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </Text>
      </View>

      {/* Assigned Bus Info */}
      <Card style={styles.busCard}>
        <View style={styles.busHeader}>
          <Text style={styles.busLabel}>Assigned Bus</Text>
          <View style={[
            styles.statusBadge,
            tripActive ? styles.activeBadge : styles.inactiveBadge
          ]}>
            <Text style={styles.statusText}>
              {tripActive ? 'ACTIVE' : 'INACTIVE'}
            </Text>
          </View>
        </View>

        <View style={styles.busInfo}>
          <View style={styles.busDetail}>
            <Text style={styles.busDetailLabel}>Bus Number</Text>
            <Text style={styles.busDetailValue}>
              {bus?.busNumber || 'N/A'}
            </Text>
          </View>

          <View style={styles.busDetail}>
            <Text style={styles.busDetailLabel}>Route</Text>
            <Text style={styles.busDetailValue}>
              {bus?.routeName || 'No route assigned'}
            </Text>
          </View>

          <View style={styles.busDetail}>
            <Text style={styles.busDetailLabel}>Model</Text>
            <Text style={styles.busDetailValue}>
              {bus?.model || 'N/A'}
            </Text>
          </View>
        </View>
      </Card>

      {/* Trip Status Toggle */}
      <Card style={styles.tripCard}>
        <Text style={styles.sectionTitle}>Trip Control</Text>

        <View style={styles.tripToggle}>
          <View style={styles.tripStatus}>
            <View style={[
              styles.statusIndicator,
              tripActive ? styles.indicatorActive : styles.indicatorInactive
            ]} />
            <Text style={styles.tripStatusText}>
              {tripActive ? 'Trip In Progress' : 'Trip Inactive'}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.toggleButton,
              tripActive ? styles.stopButton : styles.startButton
            ]}
            onPress={tripActive ? handleStopTrip : handleStartTrip}
          >
            <Text style={styles.toggleButtonText}>
              {tripActive ? 'STOP TRIP' : 'START TRIP'}
            </Text>
          </TouchableOpacity>
        </View>

        {lastUpdate && (
          <Text style={styles.lastUpdateText}>
            Last location update: {lastUpdate.toLocaleTimeString()}
          </Text>
        )}
      </Card>

      {/* Location Tracking Status */}
      <Card style={styles.trackingCard}>
        <View style={styles.trackingHeader}>
          <Text style={styles.sectionTitle}>Location Tracking</Text>
          <View style={[
            styles.trackingBadge,
            isLocationTracking ? styles.trackingOn : styles.trackingOff
          ]}>
            <Text style={styles.trackingBadgeText}>
              {isLocationTracking ? 'ON' : 'OFF'}
            </Text>
          </View>
        </View>

        {currentLocation && (
          <View style={styles.locationInfo}>
            <View style={styles.locationRow}>
              <Text style={styles.locationLabel}>Latitude:</Text>
              <Text style={styles.locationValue}>
                {currentLocation.latitude?.toFixed(6)}
              </Text>
            </View>
            <View style={styles.locationRow}>
              <Text style={styles.locationLabel}>Longitude:</Text>
              <Text style={styles.locationValue}>
                {currentLocation.longitude?.toFixed(6)}
              </Text>
            </View>
            <View style={styles.locationRow}>
              <Text style={styles.locationLabel}>Speed:</Text>
              <Text style={styles.locationValue}>
                {currentLocation.speed ? `${(currentLocation.speed * 3.6).toFixed(1)} km/h` : '0 km/h'}
              </Text>
            </View>
          </View>
        )}

        <Text style={styles.trackingNote}>
          Location updates automatically when trip is active
        </Text>
      </Card>

      {/* Quick Stats */}
      <Text style={styles.sectionTitle}>Quick Stats</Text>
      <View style={styles.statsGrid}>
        <View style={[styles.statCard, { backgroundColor: '#0066CC' }]}>
          <Text style={styles.statNumber}>{stats.tripsCompleted}</Text>
          <Text style={styles.statLabel}>Trips Completed</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: '#28a745' }]}>
          <Text style={styles.statNumber}>{stats.hoursDriven}</Text>
          <Text style={styles.statLabel}>Hours Driven</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: '#ffc107' }]}>
          <Text style={styles.statNumber}>{stats.distanceCovered}</Text>
          <Text style={styles.statLabel}>Distance (km)</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: '#17a2b8' }]}>
          <Text style={styles.statNumber}>
            {currentLocation?.accuracy ? `${currentLocation.accuracy.toFixed(0)}m` : '--'}
          </Text>
          <Text style={styles.statLabel}>GPS Accuracy</Text>
        </View>
      </View>

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionsGrid}>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('DriverMap')}
        >
          <Text style={styles.actionIcon}>🗺️</Text>
          <Text style={styles.actionText}>Open Map</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={tripActive ? handleStopTrip : handleStartTrip}
        >
          <Text style={styles.actionIcon}>{tripActive ? '⏹️' : '▶️'}</Text>
          <Text style={styles.actionText}>
            {tripActive ? 'End Trip' : 'Start Trip'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 16,
  },
  welcomeSection: {
    marginBottom: 20,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  dateText: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  busCard: {
    marginBottom: 16,
  },
  busHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  busLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    textTransform: 'uppercase',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeBadge: {
    backgroundColor: '#d4edda',
  },
  inactiveBadge: {
    backgroundColor: '#e9ecef',
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  activeBadge: {
    color: '#155724',
  },
  inactiveBadge: {
    color: '#666',
  },
  busInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  busDetail: {
    alignItems: 'center',
  },
  busDetailLabel: {
    fontSize: 12,
    color: '#999',
  },
  busDetailValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 4,
  },
  tripCard: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  tripToggle: {
    alignItems: 'center',
  },
  tripStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  indicatorActive: {
    backgroundColor: '#28a745',
  },
  indicatorInactive: {
    backgroundColor: '#6c757d',
  },
  tripStatusText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  toggleButton: {
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 30,
    minWidth: 200,
    alignItems: 'center',
  },
  startButton: {
    backgroundColor: '#28a745',
  },
  stopButton: {
    backgroundColor: '#dc3545',
  },
  toggleButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  lastUpdateText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 12,
  },
  trackingCard: {
    marginBottom: 16,
  },
  trackingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  trackingBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  trackingOn: {
    backgroundColor: '#d4edda',
  },
  trackingOff: {
    backgroundColor: '#e9ecef',
  },
  trackingBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  trackingOn: {
    color: '#155724',
  },
  trackingOff: {
    color: '#666',
  },
  locationInfo: {
    backgroundColor: '#f5f5f5',
    padding: 12,
    borderRadius: 8,
  },
  locationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  locationLabel: {
    fontSize: 14,
    color: '#666',
  },
  locationValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  trackingNote: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    width: '48%',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
    textAlign: 'center',
  },
  actionsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  actionCard: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 4,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  actionIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  actionText: {
    fontSize: 12,
    color: '#666',
  },
});

export default DriverDashboard;
