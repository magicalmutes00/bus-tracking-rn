/**
 * Admin Users List Screen
 * Displays all users with tabs for role-based filtering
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
  Alert,
} from 'react-native';
import { getAllUsers, getDrivers, getStudents, deleteUser } from '../../services/userService';
import Card from '../../components/common/Card';
import Loading from '../../components/common/Loading';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'driver', label: 'Drivers' },
  { key: 'staff', label: 'Staff' },
  { key: 'student', label: 'Students' },
];

const AdminUsers = ({ navigation }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadUsers();
  }, [activeTab]);

  const loadUsers = async () => {
    try {
      let response;
      let userData = [];
      switch (activeTab) {
        case 'driver':
          response = await getDrivers();
          userData = response.data?.drivers || [];
          break;
        case 'student':
          response = await getStudents();
          userData = response.data?.students || [];
          break;
        case 'staff':
          response = await getAllUsers({ role: 'staff' });
          userData = response.data?.users || [];
          break;
        default:
          response = await getAllUsers({ limit: 500 });
          userData = response.data?.users || [];
      }
      setUsers(userData);
    } catch (error) {
      console.error('Error loading users:', error);
      Alert.alert('Error', 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadUsers();
    setRefreshing(false);
  };

  const handleDelete = (user) => {
    Alert.alert(
      'Delete User',
      `Are you sure you want to delete ${user.firstName} ${user.lastName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteUser(user._id);
              setUsers(users.filter(u => u._id !== user._id));
              Alert.alert('Success', 'User deleted successfully');
            } catch (error) {
              Alert.alert('Error', error.data?.message || 'Failed to delete user');
            }
          },
        },
      ]
    );
  };

  const filteredUsers = users.filter(user => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      user.firstName?.toLowerCase().includes(query) ||
      user.lastName?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query) ||
      user.enrollmentNumber?.toLowerCase().includes(query) ||
      user.licenseNumber?.toLowerCase().includes(query)
    );
  });

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'admin':
        return '#dc3545';
      case 'driver':
        return '#0066CC';
      case 'staff':
        return '#28a745';
      case 'student':
        return '#ffc107';
      default:
        return '#6c757d';
    }
  };

  const renderUserItem = ({ item }) => (
    <Card>
      <TouchableOpacity
        onPress={() => navigation.navigate('UserDetail', { userId: item._id })}
      >
        <View style={styles.userItem}>
          <View style={styles.userAvatar}>
            <Text style={styles.avatarText}>
              {item.firstName?.[0]?.toUpperCase()}{item.lastName?.[0]?.toUpperCase()}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>
              {item.firstName} {item.lastName}
            </Text>
            <Text style={styles.userEmail}>{item.email}</Text>
            {item.role === 'student' && item.enrollmentNumber && (
              <Text style={styles.userDetail}>Enrollment: {item.enrollmentNumber}</Text>
            )}
            {item.role === 'driver' && item.licenseNumber && (
              <Text style={styles.userDetail}>License: {item.licenseNumber}</Text>
            )}
            {item.role === 'staff' && item.department && (
              <Text style={styles.userDetail}>Dept: {item.department}</Text>
            )}
            {item.assignedBus && (
              <Text style={styles.userBus}>Bus: {item.assignedBus.busNumber}</Text>
            )}
          </View>
          <View style={styles.userActions}>
            <View style={[styles.roleBadge, { backgroundColor: getRoleBadgeColor(item.role) }]}>
              <Text style={styles.roleText}>{item.role}</Text>
            </View>
            {item.isActive !== undefined && (
              <View style={[styles.statusDot, { backgroundColor: item.isActive ? '#28a745' : '#6c757d' }]} />
            )}
          </View>
        </View>
      </TouchableOpacity>

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => navigation.navigate('UserDetail', { userId: item._id })}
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
    return <Loading message="Loading users..." />;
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

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.activeTab]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text style={[styles.tabText, activeTab === tab.key && styles.activeTabText]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Add Button */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {TABS.find(t => t.key === activeTab)?.label} ({filteredUsers.length})
        </Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('UserDetail', { userId: null })}
        >
          <Text style={styles.addButtonText}>+ Add User</Text>
        </TouchableOpacity>
      </View>

      {/* Users List */}
      <FlatList
        data={filteredUsers}
        renderItem={renderUserItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No users found</Text>
            <Text style={styles.emptySubtext}>
              {activeTab === 'all'
                ? 'Add your first user to get started'
                : `No ${activeTab}s found`}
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
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  tab: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 4,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#0066CC',
  },
  tabText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#0066CC',
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    backgroundColor: '#0066CC',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
    paddingTop: 0,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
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
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  userDetail: {
    fontSize: 12,
    color: '#0066CC',
    marginTop: 2,
  },
  userBus: {
    fontSize: 12,
    color: '#28a745',
    marginTop: 2,
  },
  userActions: {
    alignItems: 'flex-end',
  },
  roleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  roleText: {
    fontSize: 11,
    color: '#fff',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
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

export default AdminUsers;
