/**
 * Staff Buses List Screen
 * Staff views buses in read-only mode
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
} from 'react-native';
import { getAllBuses } from '../../services/busService';
import Card from '../../components/common/Card';
import Loading from '../../components/common/Loading';

const StaffBuses = ({ navigation }) => {
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadBuses();
  }, []);

  const loadBuses = async () => {
    try {
      const response = await getAllBuses();
      setBuses(response.data?.buses || []);
    } catch (error) {
      console.error('Error loading buses:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBuses();
    setRefreshing(false);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return '#28a745';
      case 'maintenance':
        return '#ffc107';
      case 'inactive':
        return '#6c757d';
      default:
        return '#6c757d';
    }
  };

  const renderBusItem = ({ item }) => (
    <Card>
      <View style={styles.busItem}>
        <View style={styles.busIcon}>
          <Text style={styles.busIconText}>🚌</Text>
        </View>
        <View style={styles.busInfo}>
          <Text style={styles.busNumber}>Bus {item.busNumber}</Text>
          <Text style={styles.busRoute}>{item.routeName || 'No route assigned'}</Text>
          <View style={styles.busDetails}>
            <Text style={styles.detailText}>{item.model}</Text>
            <Text style={styles.detailSeparator}>•</Text>
            <Text style={styles.detailText}>{item.capacity} seats</Text>
            <Text style={styles.detailSeparator}>•</Text>
            <Text style={styles.detailText}>{item.status}</Text>
          </View>
          {item.assignedDriver && (
            <Text style={styles.driverText}>
              Driver: {item.assignedDriver.firstName} {item.assignedDriver.lastName}
            </Text>
          )}
        </View>
        <View style={styles.busStatus}>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(item.status) },
            ]}
          >
            <Text style={styles.statusText}>{item.status}</Text>
          </View>
          {item.isTripActive && (
            <View style={styles.tripBadge}>
              <Text style={styles.tripText}>In Trip</Text>
            </View>
          )}
        </View>
      </View>

      {/* Read-only notice */}
      <View style={styles.readOnlyNotice}>
        <Text style={styles.readOnlyText}>View only - Contact admin to make changes</Text>
      </View>
    </Card>
  );

  if (loading) {
    return <Loading message="Loading buses..." />;
  }

  // Group buses by status
  const activeBuses = buses.filter(b => b.status === 'active');
  const maintenanceBuses = buses.filter(b => b.status === 'maintenance');
  const inactiveBuses = buses.filter(b => b.status === 'inactive');

  return (
    <View style={styles.container}>
      {/* Summary Stats */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryNumber}>{activeBuses.length}</Text>
          <Text style={styles.summaryLabel}>Active</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryNumber}>{maintenanceBuses.length}</Text>
          <Text style={styles.summaryLabel}>Maintenance</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryNumber}>{inactiveBuses.length}</Text>
          <Text style={styles.summaryLabel}>Inactive</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryNumber}>{buses.length}</Text>
          <Text style={styles.summaryLabel}>Total</Text>
        </View>
      </View>

      {/* Buses List */}
      <FlatList
        data={buses}
        renderItem={renderBusItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No buses found</Text>
            <Text style={styles.emptySubtext}>
              Buses will appear here once added by admin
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
  summaryContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  summaryDivider: {
    width: 1,
    backgroundColor: '#eee',
    marginHorizontal: 8,
  },
  listContent: {
    padding: 16,
  },
  busItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  busIcon: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  busIconText: {
    fontSize: 24,
  },
  busInfo: {
    flex: 1,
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
  busDetails: {
    flexDirection: 'row',
    marginTop: 4,
    alignItems: 'center',
  },
  detailText: {
    fontSize: 12,
    color: '#666',
  },
  detailSeparator: {
    fontSize: 12,
    color: '#ccc',
    marginHorizontal: 6,
  },
  driverText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  busStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  tripBadge: {
    backgroundColor: '#28a745',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  tripText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  readOnlyNotice: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    alignItems: 'center',
  },
  readOnlyText: {
    fontSize: 11,
    color: '#999',
    fontStyle: 'italic',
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

export default StaffBuses;
