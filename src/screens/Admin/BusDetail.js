/**
 * Admin Bus Detail Screen
 * Create or edit a bus
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { getBusById, createBus, updateBus, assignDriver } from '../../services/busService';
import { getDrivers } from '../../services/userService';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Loading from '../../components/common/Loading';

const AdminBusDetail = ({ route, navigation }) => {
  const { busId } = route.params || {};
  const isEditing = !!busId;

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [drivers, setDrivers] = useState([]);

  const [formData, setFormData] = useState({
    busNumber: '',
    registrationNumber: '',
    model: '',
    capacity: '40',
    routeName: '',
    routeDescription: '',
    status: 'active',
    assignedDriverId: '',
  });

  useEffect(() => {
    if (isEditing) {
      loadBus();
    }
    loadDrivers();
  }, []);

  const loadBus = async () => {
    try {
      const response = await getBusById(busId);
      const bus = response.data?.bus;

      if (bus) {
        setFormData({
          busNumber: bus.busNumber || '',
          registrationNumber: bus.registrationNumber || '',
          model: bus.model || '',
          capacity: String(bus.capacity || '40'),
          routeName: bus.routeName || '',
          routeDescription: bus.routeDescription || '',
          status: bus.status || 'active',
          assignedDriverId: bus.assignedDriver?._id || '',
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load bus details');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const loadDrivers = async () => {
    try {
      const response = await getDrivers();
      setDrivers(response.data?.drivers || []);
    } catch (error) {
      console.error('Error loading drivers:', error);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validate = () => {
    const errors = {};

    if (!formData.busNumber.trim()) {
      errors.busNumber = 'Bus number is required';
    }

    if (!formData.registrationNumber.trim()) {
      errors.registrationNumber = 'Registration number is required';
    }

    if (!formData.model.trim()) {
      errors.model = 'Bus model is required';
    }

    if (!formData.capacity || parseInt(formData.capacity) < 1) {
      errors.capacity = 'Capacity must be at least 1';
    }

    return errors;
  };

  const handleSave = async () => {
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      Alert.alert('Validation Error', Object.values(errors).join('\n'));
      return;
    }

    setSaving(true);

    try {
      const busData = {
        busNumber: formData.busNumber,
        registrationNumber: formData.registrationNumber,
        model: formData.model,
        capacity: parseInt(formData.capacity),
        routeName: formData.routeName || undefined,
        routeDescription: formData.routeDescription || undefined,
        status: formData.status,
      };

      if (isEditing) {
        await updateBus(busId, busData);

        // Handle driver assignment
        if (formData.assignedDriverId) {
          await assignDriver(busId, formData.assignedDriverId);
        }
      } else {
        const response = await createBus(busData);
        const newBusId = response.data?.bus?._id;

        // Assign driver if provided
        if (formData.assignedDriverId && newBusId) {
          await assignDriver(newBusId, formData.assignedDriverId);
        }
      }

      Alert.alert('Success', isEditing ? 'Bus updated successfully' : 'Bus created successfully');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', error.data?.message || 'Failed to save bus');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <Loading message="Loading bus details..." />;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>
        {isEditing ? 'Edit Bus' : 'Add New Bus'}
      </Text>

      {/* Basic Info */}
      <Card>
        <Text style={styles.sectionTitle}>Basic Information</Text>

        <Input
          label="Bus Number *"
          placeholder="e.g., BUS-001"
          value={formData.busNumber}
          onChangeText={(v) => handleChange('busNumber', v)}
        />

        <Input
          label="Registration Number *"
          placeholder="e.g., ABC-1234"
          value={formData.registrationNumber}
          onChangeText={(v) => handleChange('registrationNumber', v)}
        />

        <Input
          label="Model *"
          placeholder="e.g., Volvo B7R"
          value={formData.model}
          onChangeText={(v) => handleChange('model', v)}
        />

        <Input
          label="Capacity *"
          placeholder="Number of seats"
          value={formData.capacity}
          onChangeText={(v) => handleChange('capacity', v)}
          keyboardType="number-pad"
        />

        <View style={styles.statusContainer}>
          <Text style={styles.label}>Status</Text>
          <View style={styles.statusButtons}>
            {['active', 'inactive', 'maintenance'].map((status) => (
              <Button
                key={status}
                title={status}
                variant={formData.status === status ? 'primary' : 'outline'}
                size="small"
                onPress={() => handleChange('status', status)}
                style={styles.statusBtn}
              />
            ))}
          </View>
        </View>
      </Card>

      {/* Route Info */}
      <Card>
        <Text style={styles.sectionTitle}>Route Information</Text>

        <Input
          label="Route Name"
          placeholder="e.g., Route A - City Campus"
          value={formData.routeName}
          onChangeText={(v) => handleChange('routeName', v)}
        />

        <Input
          label="Route Description"
          placeholder="Additional route details..."
          value={formData.routeDescription}
          onChangeText={(v) => handleChange('routeDescription', v)}
          multiline
          numberOfLines={3}
        />
      </Card>

      {/* Driver Assignment */}
      <Card>
        <Text style={styles.sectionTitle}>Driver Assignment</Text>

        <View style={styles.driverSelect}>
          <Text style={styles.label}>Select Driver</Text>
          <View style={styles.driverOptions}>
            <Button
              title="None"
              variant={formData.assignedDriverId === '' ? 'primary' : 'outline'}
              size="small"
              onPress={() => handleChange('assignedDriverId', '')}
              style={styles.driverOptionBtn}
            />
            {drivers.map((driver) => (
              <Button
                key={driver._id}
                title={`${driver.firstName} ${driver.lastName}`}
                variant={formData.assignedDriverId === driver._id ? 'primary' : 'outline'}
                size="small"
                onPress={() => handleChange('assignedDriverId', driver._id)}
                style={styles.driverOptionBtn}
              />
            ))}
          </View>
        </View>
      </Card>

      {/* Save Button */}
      <View style={styles.saveContainer}>
        <Button
          title={isEditing ? 'Update Bus' : 'Create Bus'}
          onPress={handleSave}
          loading={saving}
          style={styles.saveButton}
        />

        <Button
          title="Cancel"
          variant="outline"
          onPress={() => navigation.goBack()}
          style={styles.cancelButton}
        />
      </View>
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
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  statusContainer: {
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  statusButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusBtn: {
    marginRight: 8,
  },
  driverSelect: {
    marginTop: 8,
  },
  driverOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  driverOptionBtn: {
    marginBottom: 8,
  },
  saveContainer: {
    marginTop: 20,
  },
  saveButton: {
    marginBottom: 12,
  },
  cancelButton: {},
});

export default AdminBusDetail;