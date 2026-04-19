/**
 * Student Dashboard
 * Shows assigned bus info, trip status, and quick actions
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
  Linking,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useMap } from '../../context/MapContext';
import { getMyBusLocation } from '../../services/userService';
import { calculateDistance, calculateETA } from '../../services/locationService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Loading from '../../components/common/Loading';

const StudentDashboard = ({ navigation }) => {
  const { user } = useAuth();
  const { myBusLocation, tripActive, joinBusRoom, leaveBusRoom } = useMap();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busInfo, setBusInfo] = useState(null);
  const [driverInfo, setDriverInfo] = useState(null);
  const [eta, setEta] = useState(null);
  const [studentLocation, setStudentLocation] = useState(null);

  useEffect(() => {
    loadStudentData();
    return () => {
      // Cleanup: leave bus room on unmount
      if (busInfo?.busId) {
        leaveBusRoom(busInfo.busId);
      }
    };
  }, []);

  useEffect(() => {
    // Calculate ETA when bus location and student location are available
    if (myBusLocation && studentLocation && tripActive) {
      const distance = calculateDistance(
        studentLocation.latitude,
        studentLocation.longitude,
        myBusLocation.latitude,
        myBusLocation.longitude
      );
      const etaInfo = calculateETA(distance, 30);
      setEta(etaInfo);
    } else {
      setEta(null);
    }
  }, [myBusLocation, studentLocation, tripActive]);

  const loadStudentData = async () => {
    try {
      setLoading(true);

      // Get student's assigned bus location info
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

        // Join bus room to receive real-time updates
        joinBusRoom(bus._id);
      }
    } catch (error) {
      console.error('Error loading student data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStudentData();
    setRefreshing(false);
  };

  const handleCallDriver = () => {
    if (driverInfo?.phone) {
      Linking.openURL(`tel:${driverInfo.phone}`);
    } else {
      Alert.alert('No Phone Number', 'Driver phone number is not available');
    }
  };

  const handleTrackBus = () => {
    if (!busInfo?.busId) {
      Alert.alert('No Bus Assigned', 'You do not have an assigned bus yet');
      return;
    }
    navigation.navigate('StudentMap');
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
      {/* Welcome Section */}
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

      {/* Trip Status Card */}
      <Card style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <Text style={styles.statusTitle}>Trip Status</Text>
          <View style={[
            styles.statusBadge,
            (busInfo?.isTripActive || tripActive) ? styles.activeBadge : styles.inactiveBadge
          ]}>
            <Text style={styles.statusBadgeText}>
              {(busInfo?.isTripActive || tripActive) ? 'ACTIVE' : 'INACTIVE'}
            </Text>
          </View>
        </View>
        <Text style={styles.statusDescription}>
          {(busInfo?.isTripActive || tripActive)
            ? 'Your bus trip is currently active'
            : 'No active trip at the moment'}
        </Text>
      </Card>

      {/* Assigned Bus Card */}
      {busInfo ? (
        <Card style={styles.busCard}>
          <View style={styles.busCardHeader}>
            <Text style={styles.busIcon}>🚌</Text>
            <View style={styles.busCardTitle}>
              <Text style={styles.busNumber}>Bus {busInfo.busNumber}</Text>
              <Text style={styles.busRoute}>{busInfo.routeName}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Driver Info */}
          <View style={styles.driverSection}>
            <Text style={styles.sectionLabel}>Driver</Text>
            <View style={styles.driverRow}>
              <View style={styles.driverAvatar}>
                <Text style={styles.driverAvatarText}>
                  {driverInfo?.name?.[0]?.toUpperCase() || 'D'}
                </Text>
              </View>
              <View style={styles.driverInfo}>
                <Text style={styles.driverName}>{driverInfo?.name || 'N/A'}</Text>
                {driverInfo?.phone && (
                  <Text style={styles.driverPhone}>{driverInfo.phone}</Text>
                )}
              </View>
              {driverInfo?.phone && (
                <TouchableOpacity style={styles.callButton} onPress={handleCallDriver}>
                  <Text style={styles.callButtonText}>Call</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </Card>
      ) : (
        <Card style={styles.noBusCard}>
          <Text style={styles.noBusIcon}>🚍</Text>
          <Text style={styles.noBusTitle}>No Bus Assigned</Text>
          <Text style={styles.noBusText}>
            Contact your administrator to assign a bus to you
          </Text>
        </Card>
      )}

      {/* ETA Display */}
      {eta && (busInfo?.isTripActive || tripActive) && (
        <Card style={styles.etaCard}>
          <Text style={styles.etaTitle}>Estimated Arrival</Text>
          <View style={styles.etaContent}>
            <View style={styles.etaItem}>
              <Text style={styles.etaValue}>{eta.etaMinutes}</Text>
              <Text style={styles.etaLabel}>minutes</Text>
            </View>
            <View style={styles.etaDivider} />
            <View style={styles.etaItem}>
              <Text style={styles.etaValue}>{eta.distance}</Text>
              <Text style={styles.etaLabel}>km away</Text>
            </View>
          </View>
        </Card>
      )}

      {/* Track My Bus Button */}
      {busInfo && (
        <Button
          title="Track My Bus"
          onPress={handleTrackBus}
          variant="primary"
          size="large"
          style={styles.trackButton}
        />
      )}

      {/* Quick Info Cards */}
      <Text style={styles.sectionTitle}>Quick Info</Text>
      <View style={styles.quickInfoGrid}>
        <Card style={styles.quickInfoCard}>
          <Text style={styles.quickInfoIcon}>📍</Text>
          <Text style={styles.quickInfoLabel}>Route</Text>
          <Text style={styles.quickInfoValue}>{busInfo?.routeName || 'N/A'}</Text>
        </Card>

        <Card style={styles.quickInfoCard}>
          <Text style={styles.quickInfoIcon}>🚌</Text>
          <Text style={styles.quickInfoLabel}>Bus No.</Text>
          <Text style={styles.quickInfoValue}>{busInfo?.busNumber || 'N/A'}</Text>
        </Card>

        <Card style={styles.quickInfoCard}>
          <Text style={styles.quickInfoIcon}>👤</Text>
          <Text style={styles.quickInfoLabel}>Driver</Text>
          <Text style={styles.quickInfoValue} numberOfLines={1}>
            {driverInfo?.name || 'N/A'}
          </Text>
        </Card>

        <Card style={styles.quickInfoCard}>
          <Text style={styles.quickInfoIcon}>📞</Text>
          <Text style={styles.quickInfoLabel}>Phone</Text>
          <Text style={styles.quickInfoValue}>
            {driverInfo?.phone || 'N/A'}
          </Text>
        </Card>
      </View>

      {/* Help Card */}
      <Card style={styles.helpCard}>
        <Text style={styles.helpTitle}>Need Help?</Text>
        <Text style={styles.helpText}>
          If you have any issues with your bus assignment or trip, contact the
          transportation department.
        </Text>
      </Card>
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
  statusCard: {
    marginBottom: 16,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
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
    backgroundColor: '#f8f9fa',
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#155724',
  },
  statusDescription: {
    fontSize: 14,
    color: '#666',
  },
  busCard: {
    marginBottom: 16,
  },
  busCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  busIcon: {
    fontSize: 40,
    marginRight: 12,
  },
  busCardTitle: {
    flex: 1,
  },
  busNumber: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0066CC',
  },
  busRoute: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#eee',
    marginVertical: 16,
  },
  driverSection: {
    marginTop: 0,
  },
  sectionLabel: {
    fontSize: 12,
    color: '#999',
    fontWeight: '600',
    marginBottom: 8,
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  driverAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#6c757d',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  driverAvatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  driverInfo: {
    flex: 1,
  },
  driverName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  driverPhone: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  callButton: {
    backgroundColor: '#28a745',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  callButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  noBusCard: {
    marginBottom: 16,
    alignItems: 'center',
    paddingVertical: 24,
  },
  noBusIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  noBusTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  noBusText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  etaCard: {
    marginBottom: 16,
    backgroundColor: '#e8f4fd',
  },
  etaTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0066CC',
    textAlign: 'center',
    marginBottom: 12,
  },
  etaContent: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  etaItem: {
    alignItems: 'center',
  },
  etaValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#0066CC',
  },
  etaLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  etaDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#cce5f6',
  },
  trackButton: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
    marginTop: 8,
  },
  quickInfoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  quickInfoCard: {
    width: '48%',
    alignItems: 'center',
    paddingVertical: 16,
  },
  quickInfoIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  quickInfoLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  quickInfoValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  helpCard: {
    backgroundColor: '#fff3cd',
    borderLeftWidth: 4,
    borderLeftColor: '#ffc107',
    marginBottom: 20,
  },
  helpTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#856404',
    marginBottom: 4,
  },
  helpText: {
    fontSize: 14,
    color: '#856404',
  },
});

export default StudentDashboard;
