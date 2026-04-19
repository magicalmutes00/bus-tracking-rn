/**
 * Profile Screen
 * Common screen for all roles to view and edit their profile
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';

const ProfileScreen = ({ navigation }) => {
  const { user, logoutUser, updateUserData } = useAuth();

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || '',
  });

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      Alert.alert('Error', 'First name and last name are required');
      return;
    }

    setLoading(true);

    try {
      // In a real app, call API to update profile
      // For now, just update local state
      updateUserData({
        ...user,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
      });

      setEditing(false);
      Alert.alert('Success', 'Profile updated successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => logoutUser(),
        },
      ]
    );
  };

  const callDriver = () => {
    if (user?.assignedBus?.assignedDriver?.phone) {
      Linking.openURL(`tel:${user.assignedBus.assignedDriver.phone}`);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Profile Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user?.firstName?.charAt(0) || 'U'}
            {user?.lastName?.charAt(0) || ''}
          </Text>
        </View>
        <Text style={styles.name}>
          {user?.firstName} {user?.lastName}
        </Text>
        <View style={[styles.roleBadge, styles[`${user?.role}Badge`]]}>
          <Text style={styles.roleText}>{user?.role}</Text>
        </View>
        <Text style={styles.email}>{user?.email}</Text>
      </View>

      {/* Profile Form */}
      <Card>
        <View style={styles.cardHeader}>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          {!editing && (
            <TouchableOpacity onPress={() => setEditing(true)}>
              <Text style={styles.editBtn}>Edit</Text>
            </TouchableOpacity>
          )}
        </View>

        <Input
          label="First Name"
          placeholder="Enter first name"
          value={formData.firstName}
          onChangeText={(v) => handleChange('firstName', v)}
          editable={editing}
        />

        <Input
          label="Last Name"
          placeholder="Enter last name"
          value={formData.lastName}
          onChangeText={(v) => handleChange('lastName', v)}
          editable={editing}
        />

        <Input
          label="Phone"
          placeholder="Enter phone number"
          value={formData.phone}
          onChangeText={(v) => handleChange('phone', v)}
          keyboardType="phone-pad"
          editable={editing}
        />

        <Input
          label="Email"
          placeholder="Email address"
          value={user?.email || ''}
          editable={false}
        />

        {editing && (
          <View style={styles.editActions}>
            <Button
              title="Save Changes"
              onPress={handleSave}
              loading={loading}
              style={styles.saveBtn}
            />
            <Button
              title="Cancel"
              variant="outline"
              onPress={() => {
                setEditing(false);
                setFormData({
                  firstName: user?.firstName || '',
                  lastName: user?.lastName || '',
                  phone: user?.phone || '',
                });
              }}
              style={styles.cancelBtn}
            />
          </View>
        )}
      </Card>

      {/* Assigned Bus Info (for drivers and students) */}
      {(user?.role === 'driver' || user?.role === 'student') && user?.assignedBus && (
        <Card>
          <Text style={styles.sectionTitle}>Assigned Bus</Text>

          <View style={styles.busInfo}>
            <Text style={styles.busLabel}>Bus Number</Text>
            <Text style={styles.busValue}>{user.assignedBus.busNumber}</Text>
          </View>

          <View style={styles.busInfo}>
            <Text style={styles.busLabel}>Route</Text>
            <Text style={styles.busValue}>{user.assignedBus.routeName || 'Not assigned'}</Text>
          </View>

          <View style={styles.busInfo}>
            <Text style={styles.busLabel}>Status</Text>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: user.assignedBus.status === 'active' ? '#d4edda' : '#e9ecef',
                },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: user.assignedBus.status === 'active' ? '#155724' : '#666' },
                ]}
              >
                {user.assignedBus.status}
              </Text>
            </View>
          </View>

          {user?.role === 'student' && user?.assignedBus?.assignedDriver && (
            <TouchableOpacity style={styles.callDriverBtn} onPress={callDriver}>
              <Text style={styles.callDriverText}>📞 Call Driver</Text>
            </TouchableOpacity>
          )}
        </Card>
      )}

      {/* Account Info */}
      <Card>
        <Text style={styles.sectionTitle}>Account</Text>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Role</Text>
          <Text style={styles.infoValue}>{user?.role}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Account ID</Text>
          <Text style={styles.infoValue}>{user?._id?.slice(-8) || 'N/A'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Last Login</Text>
          <Text style={styles.infoValue}>
            {user?.lastLogin
              ? new Date(user.lastLogin).toLocaleString()
              : 'First login'}
          </Text>
        </View>
      </Card>

      {/* Logout Button */}
      <Button
        title="Logout"
        variant="danger"
        onPress={handleLogout}
        style={styles.logoutBtn}
      />

      {/* App Version */}
      <Text style={styles.version}>Bus Tracking App v1.0.0</Text>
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
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#0066CC',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  roleBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 8,
  },
  adminBadge: {
    backgroundColor: '#e3f2fd',
  },
  staffBadge: {
    backgroundColor: '#f3e5f5',
  },
  driverBadge: {
    backgroundColor: '#e8f5e9',
  },
  studentBadge: {
    backgroundColor: '#fff3e0',
  },
  roleText: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
    color: '#333',
  },
  email: {
    fontSize: 14,
    color: '#666',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  editBtn: {
    color: '#0066CC',
    fontSize: 14,
    fontWeight: '600',
  },
  editActions: {
    marginTop: 16,
  },
  saveBtn: {
    marginBottom: 12,
  },
  cancelBtn: {},
  busInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  busLabel: {
    fontSize: 14,
    color: '#666',
  },
  busValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  callDriverBtn: {
    backgroundColor: '#d4edda',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  callDriverText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#155724',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  logoutBtn: {
    marginTop: 24,
  },
  version: {
    textAlign: 'center',
    color: '#999',
    fontSize: 12,
    marginTop: 20,
  },
});

export default ProfileScreen;