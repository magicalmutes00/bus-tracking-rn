/**
 * Student Map Screen
 * Shows real-time location of assigned bus on OpenStreetMap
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
import { useMap } from '../../context/MapContext';
import { getMyBusLocation } from '../../services/userService';
import { getCurrentLocation } from '../../services/locationService';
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

const StudentMap = ({ navigation }) => {
  const mapRef = useRef(null);
  const { user } = useAuth();
  const { myBusLocation, tripActive, joinBusRoom, leaveBusRoom } = useMap();

  const [loading, setLoading] = useState(true);
  const [busInfo, setBusInfo] = useState(null);
  const [driverInfo, setDriverInfo] = useState(null);
  const [busLocation, setBusLocation] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [isFollowingBus, setIsFollowingBus] = useState(true);

  // Load initial data and join bus room
  useEffect(() => {
    loadStudentBusData();

    return () => {
      // Cleanup: leave bus room on unmount
      if (busInfo?.busId) {
        leaveBusRoom(busInfo.busId);
      }
    };
  }, []);

  // Update bus location from MapContext
  useEffect(() => {
    if (myBusLocation) {
      setBusLocation({
        latitude: myBusLocation.latitude,
        longitude: myBusLocation.longitude,
        speed: myBusLocation.speed,
        heading: myBusLocation.heading,
      });
      setLastUpdate(myBusLocation.timestamp ? new Date(myBusLocation.timestamp) : new Date());

      // Auto-center on bus if following
      if (isFollowingBus && mapRef.current && myBusLocation.latitude && myBusLocation.longitude) {
        mapRef.current.animateToRegion({
          latitude: myBusLocation.latitude,
          longitude: myBusLocation.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        }, 500);
      }
    }
  }, [myBusLocation, isFollowingBus]);

  const loadStudentBusData = async () => {
    try {
      const response = await getMyBusLocation();

      if (response.data?.bus) {
        const bus = response.data.bus;
        const driver = response.data.driver;

        setBusInfo({
          busId: bus._id,
          busNumber: bus.busNumber,
          routeName: bus.routeName || 'N/A',
          isTripActive: bus.isTripActive || false,
        });

        setDriverInfo({
          name: driver ? `${driver.firstName} ${driver.lastName}` : 'N/A',
          phone: driver?.phone || null,
        });

        // Join bus room to receive real-time location updates
        joinBusRoom(bus._id);

        // Set initial location if available
        if (response.data.location) {
          setBusLocation({
            latitude: response.data.location.latitude,
            longitude: response.data.location.longitude,
            speed: response.data.location.speed,
            heading: response.data.location.heading,
          });
          setLastUpdate(response.data.location.updatedAt
            ? new Date(response.data.location.updatedAt)
            : new Date());
        }
      }
    } catch (error) {
      console.error('Error loading student bus data:', error);
      Alert.alert('Error', 'Failed to load bus information');
    } finally {
      setLoading(false);
    }
  };

  const handleCenterOnBus = () => {
    setIsFollowingBus(true);
    if (mapRef.current && busLocation) {
      mapRef.current.animateToRegion({
        latitude: busLocation.latitude,
        longitude: busLocation.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      }, 500);
    }
  };

  const handleGoToDashboard = () => {
    navigation.navigate('StudentDashboard');
  };

  const formatTime = (date) => {
    if (!date) return '--:--:--';
    return date.toLocaleTimeString();
  };

  if (loading) {
    return <Loading message="Loading map..." />;
  }

  if (!busInfo) {
    return (
      <View style={styles.noBusContainer}>
        <Text style={styles.noBusIcon}>🚍</Text>
        <Text style={styles.noBusTitle}>No Bus Assigned</Text>
        <Text style={styles.noBusText}>
          You do not have an assigned bus yet.{'\n'}
          Contact your administrator to assign a bus.
        </Text>
        <TouchableOpacity style={styles.backButton} onPress={handleGoToDashboard}>
          <Text style={styles.backButtonText}>Go to Dashboard</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isBusTripActive = busInfo.isTripActive;

  return (
    <View style={styles.container}>
      {/* Map */}
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={busLocation ? {
          latitude: busLocation.latitude,
          longitude: busLocation.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        } : DEFAULT_CENTER}
        showsUserLocation={true}
        showsMyLocationButton={false}
        followsUserLocation={isFollowingBus}
      >
        {/* Bus Location Marker */}
        {busLocation && busLocation.latitude && (
          <Marker
            coordinate={{
              latitude: busLocation.latitude,
              longitude: busLocation.longitude,
            }}
            title={`Bus ${busInfo.busNumber}`}
            description={tripActive ? 'Trip Active' : 'Trip Inactive'}
            rotation={busLocation.heading || 0}
            pinColor="#0066CC"
          />
        )}
      </MapView>

      {/* Trip Status Indicator */}
      <View style={styles.tripStatus}>
        <View style={[
          styles.statusIndicator,
          tripActive ? styles.activeIndicator : styles.inactiveIndicator
        ]} />
        <Text style={styles.tripStatusText}>
          {tripActive ? 'Trip Active' : 'Trip Inactive'}
        </Text>
      </View>

      {/* Last Update Timestamp */}
      {lastUpdate && (
        <View style={styles.lastUpdate}>
          <Text style={styles.lastUpdateText}>
            Updated: {formatTime(lastUpdate)}
          </Text>
        </View>
      )}

      {/* Center on Bus Button */}
      <View style={styles.centerButtonContainer}>
        <TouchableOpacity
          style={[styles.centerButton, isFollowingBus && styles.centerButtonActive]}
          onPress={handleCenterOnBus}
        >
          <Text style={styles.centerButtonText}>Center on Bus</Text>
        </TouchableOpacity>
      </View>

      {/* Info Panel */}
      <View style={styles.infoPanel}>
        {/* Stats Bar */}
        <View style={styles.statsBar}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Bus</Text>
            <Text style={styles.statValue}>
              {busInfo.busNumber || 'N/A'}
            </Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Route</Text>
            <Text style={styles.statValue} numberOfLines={1}>
              {busInfo.routeName || 'N/A'}
            </Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Driver</Text>
            <Text style={styles.statValue} numberOfLines={1}>
              {driverInfo?.name || 'N/A'}
            </Text>
          </View>
        </View>

        {/* Location Info */}
        {busLocation && (
          <View style={styles.locationInfo}>
            <Text style={styles.locationCoords}>
              {busLocation.latitude?.toFixed(6)}, {busLocation.longitude?.toFixed(6)}
            </Text>
            {busLocation.speed !== undefined && busLocation.speed !== null && (
              <Text style={styles.speedInfo}>
                Speed: {busLocation.speed > 0 ? `${(busLocation.speed * 3.6).toFixed(1)} km/h` : 'Stopped'}
              </Text>
            )}
          </View>
        )}

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionBtn} onPress={handleCenterOnBus}>
            <Text style={styles.actionBtnText}>Center</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={handleGoToDashboard}
          >
            <Text style={styles.actionBtnText}>Dashboard</Text>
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
  busMarker: {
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
  busMarkerText: {
    fontSize: 24,
  },
  tripStatus: {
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
  statusIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  activeIndicator: {
    backgroundColor: '#28a745',
  },
  inactiveIndicator: {
    backgroundColor: '#dc3545',
  },
  tripStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
  },
  lastUpdate: {
    position: 'absolute',
    top: 60,
    left: 16,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  lastUpdateText: {
    fontSize: 11,
    color: '#666',
  },
  centerButtonContainer: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
  centerButton: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  centerButtonActive: {
    backgroundColor: '#0066CC',
  },
  centerButtonText: {
    color: '#333',
    fontSize: 14,
    fontWeight: '600',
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
  speedInfo: {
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
  noBusContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 32,
  },
  noBusIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  noBusTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  noBusText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  backButton: {
    backgroundColor: '#0066CC',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default StudentMap;
