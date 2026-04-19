/**
 * Admin User Detail Screen
 * Create/Edit user with role-based fields
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { createUser, updateUser, getUserById } from '../../services/userService';
import { getAllBuses as getBuses } from '../../services/busService';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Loading from '../../components/common/Loading';

const ROLES = ['student', 'driver', 'staff', 'admin'];

const UserDetail = ({ navigation, route }) => {
  const { userId } = route.params || {};
  const isEditMode = !!userId;

  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [buses, setBuses] = useState([]);

  // Common fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [assignedBusId, setAssignedBusId] = useState('');

  // Student fields
  const [enrollmentNumber, setEnrollmentNumber] = useState('');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('');
  const [pickupStop, setPickupStop] = useState('');

  // Driver fields
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseExpiry, setLicenseExpiry] = useState('');
  const [experience, setExperience] = useState('');

  // Staff fields
  const [staffDepartment, setStaffDepartment] = useState('');
  const [designation, setDesignation] = useState('');

  // Errors
  const [errors, setErrors] = useState({});

  useEffect(() => {
    loadBuses();
    if (isEditMode) {
      loadUser();
    }
  }, []);

  const loadBuses = async () => {
    try {
      const response = await getBuses();
      setBuses(response.data?.buses || []);
    } catch (error) {
      console.error('Error loading buses:', error);
    }
  };

  const loadUser = async () => {
    try {
      const response = await getUserById(userId);
      const userData = response.data?.user;
      if (userData) {
        setFirstName(userData.firstName || '');
        setLastName(userData.lastName || '');
        setEmail(userData.email || '');
        setPhone(userData.phone || '');
        setRole(userData.role || 'student');
        setAssignedBusId(userData.assignedBus?._id || '');

        // Student fields
        setEnrollmentNumber(userData.enrollmentNumber || '');
        setDepartment(userData.department || '');
        setYear(userData.year?.toString() || '');
        setPickupStop(userData.pickupStop || '');

        // Driver fields
        setLicenseNumber(userData.licenseNumber || '');
        setLicenseExpiry(userData.licenseExpiry || '');
        setExperience(userData.experience?.toString() || '');

        // Staff fields
        setStaffDepartment(userData.department || '');
        setDesignation(userData.designation || '');
      }
    } catch (error) {
      console.error('Error loading user:', error);
      Alert.alert('Error', 'Failed to load user details');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }
    if (!lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }
    if (!email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Please enter a valid email';
    }
    if (!isEditMode && !password) {
      newErrors.password = 'Password is required';
    } else if (!isEditMode && password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    // Role-specific validation
    if (role === 'student') {
      if (!enrollmentNumber.trim()) {
        newErrors.enrollmentNumber = 'Enrollment number is required';
      }
      if (!department.trim()) {
        newErrors.department = 'Department is required';
      }
    }

    if (role === 'driver') {
      if (!licenseNumber.trim()) {
        newErrors.licenseNumber = 'License number is required';
      }
      if (!licenseExpiry.trim()) {
        newErrors.licenseExpiry = 'License expiry is required';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;

    setSaving(true);

    const userData = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      role,
      assignedBus: assignedBusId || undefined,
    };

    // Add role-specific fields
    if (role === 'student') {
      userData.enrollmentNumber = enrollmentNumber.trim();
      userData.department = department.trim();
      userData.year = parseInt(year) || undefined;
      userData.pickupStop = pickupStop.trim();
    }

    if (role === 'driver') {
      userData.licenseNumber = licenseNumber.trim();
      userData.licenseExpiry = licenseExpiry.trim();
      userData.experience = parseInt(experience) || undefined;
      userData.department = 'Transport';
    }

    if (role === 'staff') {
      userData.department = staffDepartment.trim();
      userData.designation = designation.trim();
    }

    if (password) {
      userData.password = password;
    }

    try {
      if (isEditMode) {
        await updateUser(userId, userData);
        Alert.alert('Success', 'User updated successfully');
      } else {
        await createUser(userData);
        Alert.alert('Success', 'User created successfully');
      }
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', error.data?.message || 'Failed to save user');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <Loading message="Loading user..." />;
  }

  const renderStudentFields = () => (
    <>
      <Input
        label="Enrollment Number"
        placeholder="e.g., 2021CS101"
        value={enrollmentNumber}
        onChangeText={setEnrollmentNumber}
        error={errors.enrollmentNumber}
      />
      <Input
        label="Department"
        placeholder="e.g., Computer Science"
        value={department}
        onChangeText={setDepartment}
        error={errors.department}
      />
      <Input
        label="Year"
        placeholder="e.g., 3"
        value={year}
        onChangeText={setYear}
        keyboardType="number-pad"
      />
      <Input
        label="Pickup Stop"
        placeholder="e.g., Main Gate"
        value={pickupStop}
        onChangeText={setPickupStop}
      />
    </>
  );

  const renderDriverFields = () => (
    <>
      <Input
        label="License Number"
        placeholder="e.g., DL-123456789"
        value={licenseNumber}
        onChangeText={setLicenseNumber}
        error={errors.licenseNumber}
      />
      <Input
        label="License Expiry"
        placeholder="e.g., 2025-12-31"
        value={licenseExpiry}
        onChangeText={setLicenseExpiry}
        error={errors.licenseExpiry}
      />
      <Input
        label="Experience (years)"
        placeholder="e.g., 5"
        value={experience}
        onChangeText={setExperience}
        keyboardType="number-pad"
      />
    </>
  );

  const renderStaffFields = () => (
    <>
      <Input
        label="Department"
        placeholder="e.g., Administration"
        value={staffDepartment}
        onChangeText={setStaffDepartment}
      />
      <Input
        label="Designation"
        placeholder="e.g., Supervisor"
        value={designation}
        onChangeText={setDesignation}
      />
    </>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {isEditMode ? 'Edit User' : 'Add User'}
          </Text>
        </View>

        {/* Role Selector */}
        <Card>
          <Text style={styles.sectionTitle}>Role</Text>
          <View style={styles.roleSelector}>
            {ROLES.map((r) => (
              <TouchableOpacity
                key={r}
                style={[styles.roleOption, role === r && styles.roleOptionActive]}
                onPress={() => setRole(r)}
              >
                <Text style={[styles.roleOptionText, role === r && styles.roleOptionTextActive]}>
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* Basic Info */}
        <Card>
          <Text style={styles.sectionTitle}>Basic Information</Text>
          <Input
            label="First Name"
            placeholder="Enter first name"
            value={firstName}
            onChangeText={setFirstName}
            error={errors.firstName}
          />
          <Input
            label="Last Name"
            placeholder="Enter last name"
            value={lastName}
            onChangeText={setLastName}
            error={errors.lastName}
          />
          <Input
            label="Email"
            placeholder="Enter email address"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
          />
          <Input
            label="Phone"
            placeholder="Enter phone number"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          {!isEditMode && (
            <Input
              label="Password"
              placeholder="Enter password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              error={errors.password}
            />
          )}
        </Card>

        {/* Role-Specific Fields */}
        <Card>
          <Text style={styles.sectionTitle}>
            {role === 'student' && 'Student Information'}
            {role === 'driver' && 'Driver Information'}
            {role === 'staff' && 'Staff Information'}
            {role === 'admin' && 'Admin Information'}
          </Text>

          {role === 'student' && renderStudentFields()}
          {role === 'driver' && renderDriverFields()}
          {role === 'staff' && renderStaffFields()}
        </Card>

        {/* Bus Assignment */}
        {(role === 'student' || role === 'driver') && (
          <Card>
            <Text style={styles.sectionTitle}>Bus Assignment</Text>
            <View style={styles.busSelector}>
              <TouchableOpacity
                style={[styles.busOption, !assignedBusId && styles.busOptionActive]}
                onPress={() => setAssignedBusId('')}
              >
                <Text style={[styles.busOptionText, !assignedBusId && styles.busOptionTextActive]}>
                  None
                </Text>
              </TouchableOpacity>
              {buses.map((bus) => (
                <TouchableOpacity
                  key={bus._id}
                  style={[styles.busOption, assignedBusId === bus._id && styles.busOptionActive]}
                  onPress={() => setAssignedBusId(bus._id)}
                >
                  <Text style={[styles.busOptionText, assignedBusId === bus._id && styles.busOptionTextActive]}>
                    Bus {bus.busNumber}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>
        )}

        {/* Save Button */}
        <View style={styles.buttonContainer}>
          <Button
            title={isEditMode ? 'Update User' : 'Create User'}
            onPress={handleSave}
            loading={saving}
          />
          <Button
            title="Cancel"
            onPress={() => navigation.goBack()}
            variant="outline"
            style={styles.cancelButton}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
  header: {
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  roleSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roleOption: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  roleOptionActive: {
    backgroundColor: '#0066CC',
    borderColor: '#0066CC',
  },
  roleOptionText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  roleOptionTextActive: {
    color: '#fff',
  },
  busSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  busOption: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f5f5f5',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  busOptionActive: {
    backgroundColor: '#28a745',
    borderColor: '#28a745',
  },
  busOptionText: {
    fontSize: 13,
    color: '#666',
  },
  busOptionTextActive: {
    color: '#fff',
  },
  buttonContainer: {
    marginTop: 8,
    marginBottom: 32,
  },
  cancelButton: {
    marginTop: 12,
  },
});

export default UserDetail;
