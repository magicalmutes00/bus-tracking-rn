/**
 * Staff Dashboard
 * Overview of student management and assigned duties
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
import { getStudents } from '../../services/userService';
import { getAllBuses } from '../../services/busService';
import Card from '../../components/common/Card';
import Loading from '../../components/common/Loading';

const StaffDashboard = ({ navigation }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalStudents: 0,
    assignedStudents: 0,
    unassignedStudents: 0,
    totalBuses: 0,
  });
  const [recentStudents, setRecentStudents] = useState([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [studentsResponse, busesResponse] = await Promise.all([
        getStudents({ limit: 100 }),
        getAllBuses(),
      ]);

      const students = studentsResponse.data?.students || [];
      const buses = busesResponse.data?.buses || [];

      const assignedStudents = students.filter(s => s.assignedBus).length;

      setStats({
        totalStudents: students.length,
        assignedStudents,
        unassignedStudents: students.length - assignedStudents,
        totalBuses: buses.length,
      });

      setRecentStudents(students.slice(0, 5));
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
          onPress={() => navigation.navigate('Students')}
        >
          <Text style={styles.statNumber}>{stats.totalStudents}</Text>
          <Text style={styles.statLabel}>Total Students</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.statCard, { backgroundColor: '#28a745' }]}
          onPress={() => navigation.navigate('Students')}
        >
          <Text style={styles.statNumber}>{stats.assignedStudents}</Text>
          <Text style={styles.statLabel}>Assigned</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.statCard, { backgroundColor: '#ffc107' }]}
          onPress={() => navigation.navigate('Students')}
        >
          <Text style={styles.statNumber}>{stats.unassignedStudents}</Text>
          <Text style={styles.statLabel}>Unassigned</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.statCard, { backgroundColor: '#17a2b8' }]}
          onPress={() => navigation.navigate('Buses')}
        >
          <Text style={styles.statNumber}>{stats.totalBuses}</Text>
          <Text style={styles.statLabel}>Buses</Text>
        </TouchableOpacity>
      </View>

      {/* Unassigned Alert */}
      {stats.unassignedStudents > 0 && (
        <Card style={styles.alertCard}>
          <Text style={styles.alertTitle}>
            {stats.unassignedStudents} Unassigned Student{stats.unassignedStudents > 1 ? 's' : ''}
          </Text>
          <Text style={styles.alertText}>
            Assign buses to students for trip tracking
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Students')}>
            <Text style={styles.alertLink}>Manage Students →</Text>
          </TouchableOpacity>
        </Card>
      )}

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionsGrid}>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('Students')}
        >
          <Text style={styles.actionIcon}>👥</Text>
          <Text style={styles.actionText}>View Students</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('Buses')}
        >
          <Text style={styles.actionIcon}>🚌</Text>
          <Text style={styles.actionText}>View Buses</Text>
        </TouchableOpacity>
      </View>

      {/* Recent Students */}
      <Text style={styles.sectionTitle}>Recent Students</Text>
      {recentStudents.map((student) => (
        <Card key={student._id}>
          <TouchableOpacity
            onPress={() => navigation.navigate('StudentDetail', { studentId: student._id })}
          >
            <View style={styles.studentItem}>
              <View style={styles.studentAvatar}>
                <Text style={styles.avatarText}>
                  {student.firstName?.[0]?.toUpperCase()}{student.lastName?.[0]?.toUpperCase()}
                </Text>
              </View>
              <View style={styles.studentInfo}>
                <Text style={styles.studentName}>
                  {student.firstName} {student.lastName}
                </Text>
                <Text style={styles.studentEnroll}>
                  {student.enrollmentNumber || 'No enrollment #'}
                </Text>
                <Text style={styles.studentDept}>
                  {student.department || 'No department'}
                </Text>
              </View>
              <View style={styles.busAssignment}>
                {student.assignedBus ? (
                  <>
                    <Text style={styles.busLabel}>Assigned</Text>
                    <Text style={styles.busNumber}>
                      Bus {student.assignedBus.busNumber}
                    </Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.unassignedLabel}>Unassigned</Text>
                  </>
                )}
              </View>
            </View>
          </TouchableOpacity>
        </Card>
      ))}

      <TouchableOpacity
        style={styles.viewAllButton}
        onPress={() => navigation.navigate('Students')}
      >
        <Text style={styles.viewAllText}>View All Students →</Text>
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
    backgroundColor: '#fff3cd',
    borderLeftWidth: 4,
    borderLeftColor: '#ffc107',
    marginBottom: 20,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#856404',
  },
  alertText: {
    fontSize: 14,
    color: '#856404',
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
  studentItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  studentAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#0066CC',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  studentEnroll: {
    fontSize: 14,
    color: '#0066CC',
    marginTop: 2,
  },
  studentDept: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  busAssignment: {
    alignItems: 'flex-end',
  },
  busLabel: {
    fontSize: 11,
    color: '#28a745',
    fontWeight: '600',
  },
  busNumber: {
    fontSize: 14,
    color: '#28a745',
    fontWeight: 'bold',
  },
  unassignedLabel: {
    fontSize: 12,
    color: '#ffc107',
    fontWeight: '600',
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

export default StaffDashboard;
