/**
 * Staff Students List Screen
 * Staff views and manages students with bus assignment
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
} from 'react-native';
import { getStudents } from '../../services/userService';
import Card from '../../components/common/Card';
import Loading from '../../components/common/Loading';

const StaffStudents = ({ navigation }) => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all'); // 'all', 'assigned', 'unassigned'

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = async () => {
    try {
      const response = await getStudents({ limit: 500 });
      setStudents(response.data?.students || []);
    } catch (error) {
      console.error('Error loading students:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStudents();
    setRefreshing(false);
  };

  const filteredStudents = students.filter(student => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        student.firstName?.toLowerCase().includes(query) ||
        student.lastName?.toLowerCase().includes(query) ||
        student.email?.toLowerCase().includes(query) ||
        student.enrollmentNumber?.toLowerCase().includes(query) ||
        student.department?.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }

    // Assignment filter
    if (filter === 'assigned' && !student.assignedBus) return false;
    if (filter === 'unassigned' && student.assignedBus) return false;

    return true;
  });

  const getStatusCounts = () => {
    const assigned = students.filter(s => s.assignedBus).length;
    return {
      all: students.length,
      assigned,
      unassigned: students.length - assigned,
    };
  };

  const counts = getStatusCounts();

  const renderStudentItem = ({ item }) => (
    <Card>
      <TouchableOpacity
        onPress={() => navigation.navigate('StudentDetail', { studentId: item._id })}
      >
        <View style={styles.studentItem}>
          <View style={styles.studentAvatar}>
            <Text style={styles.avatarText}>
              {item.firstName?.[0]?.toUpperCase()}{item.lastName?.[0]?.toUpperCase()}
            </Text>
          </View>
          <View style={styles.studentInfo}>
            <Text style={styles.studentName}>
              {item.firstName} {item.lastName}
            </Text>
            <Text style={styles.studentEnroll}>
              {item.enrollmentNumber || 'No enrollment #'}
            </Text>
            <Text style={styles.studentDept}>
              {item.department || 'No department'}
            </Text>
            {item.pickupStop && (
              <Text style={styles.pickupStop}>
                Pickup: {item.pickupStop}
              </Text>
            )}
          </View>
          <View style={styles.busAssignment}>
            {item.assignedBus ? (
              <>
                <View style={styles.assignedBadge}>
                  <Text style={styles.assignedText}>Assigned</Text>
                </View>
                <Text style={styles.busNumber}>
                  Bus {item.assignedBus.busNumber}
                </Text>
                <Text style={styles.busRoute}>
                  {item.assignedBus.routeName || 'No route'}
                </Text>
              </>
            ) : (
              <View style={styles.unassignedBadge}>
                <Text style={styles.unassignedText}>Unassigned</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => navigation.navigate('StudentDetail', { studentId: item._id })}
        >
          <Text style={styles.actionBtnText}>Assign Bus</Text>
        </TouchableOpacity>
      </View>
    </Card>
  );

  if (loading) {
    return <Loading message="Loading students..." />;
  }

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name, email, enrollment..."
          placeholderTextColor="#999"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        {[
          { key: 'all', label: `All (${counts.all})` },
          { key: 'assigned', label: `Assigned (${counts.assigned})` },
          { key: 'unassigned', label: `Unassigned (${counts.unassigned})` },
        ].map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filterTab, filter === f.key && styles.filterTabActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[styles.filterText, filter === f.key && styles.filterTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Stats Summary */}
      <View style={styles.summaryBar}>
        <Text style={styles.summaryText}>
          Showing {filteredStudents.length} of {students.length} students
        </Text>
      </View>

      {/* Students List */}
      <FlatList
        data={filteredStudents}
        renderItem={renderStudentItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No students found</Text>
            <Text style={styles.emptySubtext}>
              {filter === 'unassigned'
                ? 'All students have been assigned buses'
                : 'No students match your search'}
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  searchContainer: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  searchInput: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    color: '#333',
  },
  filterContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  filterTab: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginHorizontal: 4,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
  },
  filterTabActive: {
    backgroundColor: '#0066CC',
  },
  filterText: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },
  filterTextActive: {
    color: '#fff',
  },
  summaryBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fafafa',
  },
  summaryText: {
    fontSize: 13,
    color: '#666',
  },
  listContent: {
    padding: 16,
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
  pickupStop: {
    fontSize: 12,
    color: '#17a2b8',
    marginTop: 2,
  },
  busAssignment: {
    alignItems: 'flex-end',
    minWidth: 80,
  },
  assignedBadge: {
    backgroundColor: '#d4edda',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  assignedText: {
    fontSize: 11,
    color: '#28a745',
    fontWeight: '600',
  },
  busNumber: {
    fontSize: 14,
    color: '#28a745',
    fontWeight: 'bold',
    marginTop: 4,
  },
  busRoute: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
  },
  unassignedBadge: {
    backgroundColor: '#fff3cd',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  unassignedText: {
    fontSize: 11,
    color: '#856404',
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  actionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#0066CC',
    borderRadius: 6,
  },
  actionBtnText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyText: {
    fontSize: 18,
    color: '#666',
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
});

export default StaffStudents;
