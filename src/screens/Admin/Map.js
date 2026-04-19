/**
 * Admin Map Screen
 * Shows all buses with real-time locations on OpenStreetMap
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import { getAllBuses, getAllBusLocations } from '../../services/busService';
import { requestAllBusesLocation, onAllBusesLocation } from '../../services/socketService';
import Card from '../../components/common/Card';
import Loading from '../../components/common/Loading';

const { width, height } = Dimensions.get('window');

// Default center (can be configured for college location)
const DEFAULT_CENTER = {
  latitude: 28.6139,  // Delhi, India - example coordinates
  longitude: 77.2090,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

// Bus colors for differentiation
const BUS_COLORS = ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'];

const AdminMap = ({ navigation }) => {
  const mapRef = useRef(null);
  const [buses, setBuses] = useState([]);
  const [busLocations, setBusLocations] = useState({});
  const [selectedBus, setSelectedBus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);

  useEffect(() => {
    loadInitialData();

    // Subscribe to socket updates
    const handleLocationUpdate = (data) => {
      if (data.busId && data.latitude && data.longitude) {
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
        setLastUpdate(new Date());
      }
    };

    // Listen for all bus location responses
    onAllBusesLocation((data) => {
      if (data.buses) {
        const locations = {};
        data.buses.forEach((bus, index) => {
          if (bus.location) {
            locations[bus.busId] = {
              ...bus.location,
              color: BUS_COLORS[index % BUS_COLORS.length],
            };
          }
        });
        setBusLocations(locations);
        setLastUpdate(new Date());
      }
    });

    // Request all bus locations
    requestAllBusesLocation();

    // Refresh every 30 seconds
    const interval = setInterval(() => {
      requestAllBusesLocation();
    }, 30000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  const loadInitialData = async () => {
    try {
      const response = await getAllBuses();
      const busList = response.data?.buses || [];
      setBuses(busList);

      // Request initial locations
      requestAllBusesLocation();
    } catch (error) {
      console.error('Error loading buses:', error);
      Alert.alert('Error', 'Failed to load bus data');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    requestAllBusesLocation();
    await loadInitialData();
    setRefreshing(false);
  };

  const focusOnBus = (busId) => {
    const location = busLocations[busId];
    if (location && location.latitude && location.longitude && mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }, 500);
    }
    setSelectedBus(busId);
  };

  const focusOnAllBuses = () => {
    if (mapRef.current && buses.length > 0) {
      const activeLocations = Object.values(busLocations).filter(
        loc => loc && loc.latitude && loc.longitude
      );

      if (activeLocations.length > 0) {
        const coordinates = activeLocations.map(loc => ({
          latitude: loc.latitude,
          longitude: loc.longitude,
        }));

        mapRef.current.fitToCoordinates(coordinates, {
          edgePadding: { top: 50, right: 50, bottom: 150, left: 50 },
          animated: true,
        });
      } else {
        mapRef.current.animateToRegion(DEFAULT_CENTER, 500);
      }
    }
    setSelectedBus(null);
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
        initialRegion={DEFAULT_CENTER}
        showsUserLocation={false}
        showsMyLocationButton={true}
      >
        {/* Bus Markers */}
        {buses.map((bus, index) => {
          const location = busLocations[bus._id];

          return (
            <Marker
              key={bus._id}
              coordinate={{
                latitude: location?.latitude || 0,
                longitude: location?.longitude || 0,
              }}
              title={`Bus ${bus.busNumber}`}
              description={bus.routeName || 'No route'}
              pinColor={BUS_COLORS[index % BUS_COLORS.length]}
            />
          );
        })}
      </MapView>

      {/* Info Panel */}
      <View style={styles.infoPanel}>
        {/* Stats Bar */}
        <View style={styles.statsBar}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {Object.values(busLocations).filter(l => l.latitude).length}
            </Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{buses.length}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text style={styles.statLabel}>
              {lastUpdate ? `Updated ${lastUpdate.toLocaleTimeString()}` : 'Updating...'}
            </Text>
          </View>
        </View>

        {/* Bus List */}
        <View style={styles.busListContainer}>
          <Text style={styles.busListTitle}>Active Buses</Text>
          <View style={styles.busScroll}>
            {buses.map((bus, index) => {
              const location = busLocations[bus._id];
              const isActive = location && location.latitude;

              return (
                <TouchableOpacity
                  key={bus._id}
                  style={[
                    styles.busCard,
                    selectedBus === bus._id && styles.busCardSelected,
                  ]}
                  onPress={() => focusOnBus(bus._id)}
                >
                  <View style={[styles.busColorDot, { backgroundColor: BUS_COLORS[index % BUS_COLORS.length] }]} />
                  <View style={styles.busCardInfo}>
                    <Text style={styles.busCardName}>Bus {bus.busNumber}</Text>
                    <Text style={styles.busCardRoute}>{bus.routeName || 'No route'}</Text>
                  </View>
                  <View style={[styles.busCardStatus, isActive ? styles.statusActive : styles.statusInactive]}>
                    <Text style={styles.busCardStatusText}>
                      {isActive ? 'Live' : 'Offline'}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionBtn} onPress={onRefresh}>
            <Text style={styles.actionBtnText}>🔄 Refresh</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={focusOnAllBuses}>
            <Text style={styles.actionBtnText}>🎯 Show All</Text>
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
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  busMarkerText: {
    fontSize: 20,
  },
  busLabel: {
    position: 'absolute',
    top: -25,
    backgroundColor: '#333',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  busLabelText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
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
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#eee',
  },
  busListContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  busListTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  busScroll: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  busCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  busCardSelected: {
    backgroundColor: '#e3f2fd',
    borderWidth: 1,
    borderColor: '#0066CC',
  },
  busColorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  busCardInfo: {
    marginRight: 8,
  },
  busCardName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  busCardRoute: {
    fontSize: 10,
    color: '#666',
  },
  busCardStatus: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusActive: {
    backgroundColor: '#d4edda',
  },
  statusInactive: {
    backgroundColor: '#e9ecef',
  },
  busCardStatusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#666',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: '#0066CC',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default AdminMap;