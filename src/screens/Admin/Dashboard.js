/**
 * Admin Dashboard
 * Overview of bus fleet and quick stats
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { getAllBuses, getAllBusLocations } from '../../services/busService';
import { getAllUsers } from '../../services/userService';
import Card from '../../components/common/Card';
import Loading from '../../components/common/Loading';

const AdminDashboard = ({ navigation }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalBuses: 0,
    activeBuses: 0,
    totalDrivers: 0,
    totalStudents: 0,
    activeTrips: 0,
  });
  const [recentBuses, setRecentBuses] = useState([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      // Fetch buses and users in parallel
      const [busesResponse, usersResponse] = await Promise.all([
        getAllBuses(),
        getAllUsers({ limit: 100 }),
      ]);

      const buses = busesResponse.data?.buses || [];
      const users = usersResponse.data?.users || [];

      // Calculate stats
      setStats({
        totalBuses: buses.length,
        activeBuses: buses.filter(b => b.status === 'active').length,
        totalDrivers: users.filter(u => u.role === 'driver').length,
        totalStudents: users.filter(u => u.role === 'student').length,
        activeTrips: buses.filter(b => b.isTripActive).length,
      });

      setRecentBuses(buses.slice(0, 5));
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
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

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <TouchableOpacity
          style={[styles.statCard, { backgroundColor: '#0066CC' }]}
          onPress={() => navigation.navigate('Buses')}
        >
          <Text style={styles.statNumber}>{stats.totalBuses}</Text>
          <Text style={styles.statLabel}>Total Buses</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.statCard, { backgroundColor: '#28a745' }]}
          onPress={() => navigation.navigate('Buses')}
        >
          <Text style={styles.statNumber}>{stats.activeBuses}</Text>
          <Text style={styles.statLabel}>Active</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.statCard, { backgroundColor: '#ffc107' }]}
          onPress={() => navigation.navigate('Users')}
        >
          <Text style={styles.statNumber}>{stats.totalDrivers}</Text>
          <Text style={styles.statLabel}>Drivers</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.statCard, { backgroundColor: '#17a2b8' }]}
          onPress={() => navigation.navigate('Users')}
        >
          <Text style={styles.statNumber}>{stats.totalStudents}</Text>
          <Text style={styles.statLabel}>Students</Text>
        </TouchableOpacity>
      </View>

      {/* Active Trips Alert */}
      {stats.activeTrips > 0 && (
        <Card style={styles.alertCard}>
          <Text style={styles.alertTitle}>
            {stats.activeTrips} Active Trip{stats.activeTrips > 1 ? 's' : ''}
          </Text>
          <Text style={styles.alertText}>
            Tap to view live locations
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Map')}>
            <Text style={styles.alertLink}>View on Map →</Text>
          </TouchableOpacity>
        </Card>
      )}

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionsGrid}>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('BusesList')}
        >
          <Text style={styles.actionIcon}>🚌</Text>
          <Text style={styles.actionText}>Add Bus</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('UsersList')}
        >
          <Text style={styles.actionIcon}>👤</Text>
          <Text style={styles.actionText}>Add User</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('Map')}
        >
          <Text style={styles.actionIcon}>🗺️</Text>
          <Text style={styles.actionText}>Live Map</Text>
        </TouchableOpacity>
      </View>

      {/* Recent Buses */}
      <Text style={styles.sectionTitle}>Bus Fleet</Text>
      {recentBuses.map((bus) => (
        <Card key={bus._id}>
          <View style={styles.busItem}>
            <View>
              <Text style={styles.busNumber}>Bus {bus.busNumber}</Text>
              <Text style={styles.busRoute}>{bus.routeName || 'No route'}</Text>
              <Text style={styles.busModel}>{bus.model}</Text>
            </View>
            <View style={styles.busStatus}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: bus.isTripActive ? '#28a745' : '#6c757d',
                  },
                ]}
              />
              <Text style={styles.statusText}>
                {bus.isTripActive ? 'In Trip' : 'Idle'}
              </Text>
            </View>
          </View>
        </Card>
      ))}

      <TouchableOpacity
        style={styles.viewAllButton}
        onPress={() => navigation.navigate('Buses')}
      >
        <Text style={styles.viewAllText}>View All Buses →</Text>
      </TouchableOpacity>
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
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  statLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
  },
  alertCard: {
    backgroundColor: '#d4edda',
    borderLeftWidth: 4,
    borderLeftColor: '#28a745',
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#155724',
  },
  alertText: {
    fontSize: 14,
    color: '#155724',
    marginTop: 4,
  },
  alertLink: {
    fontSize: 14,
    color: '#0066CC',
    fontWeight: '600',
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
    marginTop: 8,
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
  busItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  busNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  busRoute: {
    fontSize: 14,
    color: '#0066CC',
    marginTop: 2,
  },
  busModel: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  busStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    color: '#666',
  },
  viewAllButton: {
    padding: 16,
    alignItems: 'center',
  },
  viewAllText: {
    color: '#0066CC',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default AdminDashboard;