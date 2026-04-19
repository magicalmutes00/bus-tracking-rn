/**
 * Admin Buses List Screen
 * Lists all buses with management options
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { getAllBuses, deleteBus } from '../../services/busService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Loading from '../../components/common/Loading';

const AdminBuses = ({ navigation }) => {
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadBuses();
  }, []);

  const loadBuses = async () => {
    try {
      const response = await getAllBuses();
      setBuses(response?.data?.buses || []);
    } catch (error) {
      console.error('Error loading buses:', error);
      Alert.alert('Error', error?.message || 'Failed to load buses');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBuses();
    setRefreshing(false);
  };

  const handleDelete = (bus) => {
    Alert.alert(
      'Delete Bus',
      `Are you sure you want to delete Bus ${bus.busNumber}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteBus(bus._id);
              setBuses(buses.filter(b => b._id !== bus._id));
              Alert.alert('Success', 'Bus deleted successfully');
            } catch (error) {
              Alert.alert('Error', error.data?.message || 'Failed to delete bus');
            }
          },
        },
      ]
    );
  };

  const renderBusItem = ({ item }) => (
    <Card>
      <TouchableOpacity
        onPress={() => navigation.navigate('BusDetail', { busId: item._id })}
      >
        <View style={styles.busItem}>
          <View style={styles.busInfo}>
            <Text style={styles.busNumber}>Bus {item.busNumber}</Text>
            <Text style={styles.busRoute}>{item.routeName || 'No route assigned'}</Text>
            <View style={styles.busDetails}>
              <Text style={styles.detailText}>{item.model}</Text>
              <Text style={styles.detailText}>•</Text>
              <Text style={styles.detailText}>{item.capacity} seats</Text>
            </View>
            {item.assignedDriver && (
              <Text style={styles.driverText}>
                Driver: {item.assignedDriver.firstName} {item.assignedDriver.lastName}
              </Text>
            )}
          </View>

          <View style={styles.busActions}>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: item.status === 'active' ? '#28a745' : '#6c757d' },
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
      </TouchableOpacity>

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => navigation.navigate('BusDetail', { busId: item._id })}
        >
          <Text style={styles.actionBtnText}>Edit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, styles.deleteBtn]}
          onPress={() => handleDelete(item)}
        >
          <Text style={[styles.actionBtnText, styles.deleteBtnText]}>Delete</Text>
        </TouchableOpacity>
      </View>
    </Card>
  );

  if (loading) {
    return <Loading message="Loading buses..." />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Bus Fleet</Text>
        <Button
          title="+ Add Bus"
          onPress={() => navigation.navigate('BusDetail', { busId: null })}
          size="small"
        />
      </View>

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
            <Text style={styles.emptySubtext}>Add your first bus to get started</Text>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  listContent: {
    padding: 16,
  },
  busItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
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
  },
  detailText: {
    fontSize: 12,
    color: '#666',
    marginRight: 8,
  },
  driverText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  busActions: {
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
    backgroundColor: '#e9ecef',
    borderRadius: 6,
    marginLeft: 8,
  },
  actionBtnText: {
    fontSize: 14,
    color: '#495057',
    fontWeight: '600',
  },
  deleteBtn: {
    backgroundColor: '#fee',
  },
  deleteBtnText: {
    color: '#dc3545',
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
  },
});

export default AdminBuses;