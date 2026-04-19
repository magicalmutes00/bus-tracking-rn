/**
 * Staff Student Detail Screen
 * View and edit student details with bus assignment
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
import { getUserById, assignBusToStudent, updateUser } from '../../services/userService';
import { getAllBuses } from '../../services/busService';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Loading from '../../components/common/Loading';

const StudentDetail = ({ navigation, route }) => {
  const { studentId } = route.params || {};
  const isEditMode = !!studentId;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [buses, setBuses] = useState([]);
  const [selectedBusId, setSelectedBusId] = useState('');

  // Student info (read-only for staff)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [enrollmentNumber, setEnrollmentNumber] = useState('');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('');
  const [pickupStop, setPickupStop] = useState('');

  useEffect(() => {
    loadBuses();
    if (isEditMode) {
      loadStudent();
    }
  }, []);

  const loadBuses = async () => {
    try {
      const response = await getAllBuses();
      setBuses(response.data?.buses || []);
    } catch (error) {
      console.error('Error loading buses:', error);
    }
  };

  const loadStudent = async () => {
    try {
      const response = await getUserById(studentId);
      const student = response.data?.user;
      if (student) {
        setFirstName(student.firstName || '');
        setLastName(student.lastName || '');
        setEmail(student.email || '');
        setPhone(student.phone || '');
        setEnrollmentNumber(student.enrollmentNumber || '');
        setDepartment(student.department || '');
        setYear(student.year?.toString() || '');
        setPickupStop(student.pickupStop || '');
        setSelectedBusId(student.assignedBus?._id || '');
      }
    } catch (error) {
      console.error('Error loading student:', error);
      Alert.alert('Error', 'Failed to load student details');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleAssignBus = async (busId) => {
    try {
      await assignBusToStudent(studentId, busId);
      setSelectedBusId(busId);
      Alert.alert('Success', 'Bus assigned successfully');
    } catch (error) {
      Alert.alert('Error', error.data?.message || 'Failed to assign bus');
    }
  };

  const handleRemoveBus = async () => {
    Alert.alert(
      'Remove Bus Assignment',
      'Are you sure you want to remove the assigned bus?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await assignBusToStudent(studentId, null);
              setSelectedBusId('');
              Alert.alert('Success', 'Bus assignment removed');
            } catch (error) {
              Alert.alert('Error', error.data?.message || 'Failed to remove bus');
            }
          },
        },
      ]
    );
  };

  const handleSavePickupStop = async () => {
    setSaving(true);
    try {
      await updateUser(studentId, { pickupStop: pickupStop.trim() });
      Alert.alert('Success', 'Pickup stop updated');
    } catch (error) {
      Alert.alert('Error', error.data?.message || 'Failed to update');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <Loading message="Loading student..." />;
  }

  const selectedBus = buses.find(b => b._id === selectedBusId);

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
          <Text style={styles.headerTitle}>Student Details</Text>
        </View>

        {/* Student Info Card */}
        <Card>
          <View style={styles.profileHeader}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {firstName?.[0]?.toUpperCase()}{lastName?.[0]?.toUpperCase()}
              </Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.studentName}>{firstName} {lastName}</Text>
              <View style={styles.enrollmentBadge}>
                <Text style={styles.enrollmentText}>
                  {enrollmentNumber || 'No enrollment #'}
                </Text>
              </View>
            </View>
          </View>
        </Card>

        {/* Contact Information */}
        <Card>
          <Text style={styles.sectionTitle}>Contact Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue}>{email || 'Not provided'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Phone</Text>
            <Text style={styles.infoValue}>{phone || 'Not provided'}</Text>
          </View>
        </Card>

        {/* Academic Information */}
        <Card>
          <Text style={styles.sectionTitle}>Academic Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Department</Text>
            <Text style={styles.infoValue}>{department || 'Not provided'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Year</Text>
            <Text style={styles.infoValue}>{year || 'Not provided'}</Text>
          </View>
        </Card>

        {/* Pickup Stop (Editable) */}
        <Card>
          <Text style={styles.sectionTitle}>Pickup Location</Text>
          <Input
            label="Pickup Stop"
            placeholder="e.g., Main Gate, Block A"
            value={pickupStop}
            onChangeText={setPickupStop}
          />
          <Button
            title="Update Pickup Stop"
            onPress={handleSavePickupStop}
            loading={saving}
            size="small"
          />
        </Card>

        {/* Bus Assignment */}
        <Card>
          <Text style={styles.sectionTitle}>Bus Assignment</Text>

          {selectedBus ? (
            <View style={styles.assignedBusCard}>
              <View style={styles.busInfo}>
                <Text style={styles.busNumber}>Bus {selectedBus.busNumber}</Text>
                <Text style={styles.busRoute}>
                  {selectedBus.routeName || 'No route assigned'}
                </Text>
                <Text style={styles.busDriver}>
                  Driver: {selectedBus.assignedDriver
                    ? `${selectedBus.assignedDriver.firstName} ${selectedBus.assignedDriver.lastName}`
                    : 'Not assigned'}
                </Text>
              </View>
              <View style={styles.busStatus}>
                <View style={styles.activeBadge}>
                  <Text style={styles.activeBadgeText}>Active</Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.unassignedCard}>
              <Text style={styles.unassignedText}>No bus assigned</Text>
              <Text style={styles.unassignedSubtext}>
                Assign a bus to enable trip tracking
              </Text>
            </View>
          )}

          {/* Bus Selection */}
          <Text style={styles.subsectionTitle}>
            {selectedBus ? 'Change Bus' : 'Select Bus'}
          </Text>
          <View style={styles.busSelector}>
            {buses.map((bus) => (
              <TouchableOpacity
                key={bus._id}
                style={[
                  styles.busOption,
                  selectedBusId === bus._id && styles.busOptionSelected,
                ]}
                onPress={() => handleAssignBus(bus._id)}
              >
                <Text
                  style={[
                    styles.busOptionText,
                    selectedBusId === bus._id && styles.busOptionTextSelected,
                  ]}
                >
                  Bus {bus.busNumber}
                </Text>
                <Text
                  style={[
                    styles.busOptionRoute,
                    selectedBusId === bus._id && styles.busOptionTextSelected,
                  ]}
                >
                  {bus.routeName || 'No route'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {selectedBusId && (
            <TouchableOpacity
              style={styles.removeButton}
              onPress={handleRemoveBus}
            >
              <Text style={styles.removeButtonText}>Remove Bus Assignment</Text>
            </TouchableOpacity>
          )}
        </Card>

        {/* Back Button */}
        <Button
          title="Back to Students"
          onPress={() => navigation.goBack()}
          variant="outline"
          style={styles.backButton}
        />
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
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#0066CC',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  profileInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
  },
  enrollmentBadge: {
    backgroundColor: '#e7f3ff',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  enrollmentText: {
    fontSize: 13,
    color: '#0066CC',
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  subsectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
  },
  infoValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  assignedBusCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#d4edda',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  busInfo: {
    flex: 1,
  },
  busNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#155724',
  },
  busRoute: {
    fontSize: 14,
    color: '#155724',
    marginTop: 2,
  },
  busDriver: {
    fontSize: 12,
    color: '#28a745',
    marginTop: 4,
  },
  busStatus: {
    marginLeft: 12,
  },
  activeBadge: {
    backgroundColor: '#28a745',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  activeBadgeText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  unassignedCard: {
    backgroundColor: '#fff3cd',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  unassignedText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#856404',
  },
  unassignedSubtext: {
    fontSize: 13,
    color: '#856404',
    marginTop: 4,
  },
  busSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  busOption: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    minWidth: 100,
  },
  busOptionSelected: {
    backgroundColor: '#0066CC',
    borderColor: '#0066CC',
  },
  busOptionText: {
    fontSize: 14,
    color: '#333',
    fontWeight: '600',
  },
  busOptionTextSelected: {
    color: '#fff',
  },
  busOptionRoute: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
  },
  removeButton: {
    marginTop: 16,
    padding: 12,
    alignItems: 'center',
  },
  removeButtonText: {
    fontSize: 14,
    color: '#dc3545',
    fontWeight: '600',
  },
  backButton: {
    marginTop: 16,
    marginBottom: 32,
  },
});

export default StudentDetail;
