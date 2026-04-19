/**
 * App Navigation
 * Handles role-based navigation based on authentication
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View, ActivityIndicator, StyleSheet } from 'react-native';

import { useAuth } from '../context/AuthContext';

// Auth Screens
import LoginScreen from '../screens/Auth/LoginScreen';

// Admin Screens
import AdminDashboard from '../screens/Admin/Dashboard';
import AdminBuses from '../screens/Admin/Buses';
import AdminBusDetail from '../screens/Admin/BusDetail';
import AdminMap from '../screens/Admin/Map';
import AdminUsers from '../screens/Admin/Users';
import AdminUserDetail from '../screens/Admin/UserDetail';

// Staff Screens
import StaffDashboard from '../screens/Staff/Dashboard';
import StaffStudents from '../screens/Staff/Students';
import StaffStudentDetail from '../screens/Staff/StudentDetail';
import StaffBuses from '../screens/Staff/Buses';

// Driver Screens
import DriverDashboard from '../screens/Driver/Dashboard';
import DriverMap from '../screens/Driver/DriverMap';

// Student Screens
import StudentDashboard from '../screens/Student/Dashboard';
import StudentMap from '../screens/Student/StudentMap';

// Common Screens
import ProfileScreen from '../screens/common/ProfileScreen';

// Create navigators
const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Loading screen
const LoadingScreen = () => (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size="large" color="#0066CC" />
    <Text style={styles.loadingText}>Loading...</Text>
  </View>
);

// Error screen component
const ErrorScreen = ({ message, onRetry }) => (
  <View style={styles.errorContainer}>
    <Text style={styles.errorText}>{message || 'Something went wrong'}</Text>
    {onRetry && <Text style={styles.retryText}>Tap to retry</Text>}
  </View>
);

// Admin Tab Navigator
const AdminTabs = () => (
  <Tab.Navigator
    screenOptions={{
      tabBarActiveTintColor: '#0066CC',
      tabBarInactiveTintColor: '#999',
      tabBarStyle: { paddingBottom: 5, height: 60 },
      headerStyle: { backgroundColor: '#0066CC' },
      headerTintColor: '#fff',
    }}
  >
    <Tab.Screen
      name="Dashboard"
      component={AdminDashboard}
      options={{ title: 'Dashboard', headerTitle: 'Admin Dashboard' }}
    />
    <Tab.Screen
      name="Buses"
      component={AdminBusesStack}
      options={{ headerShown: false }}
    />
    <Tab.Screen
      name="Users"
      component={AdminUsersStack}
      options={{ headerShown: false }}
    />
    <Tab.Screen
      name="Map"
      component={AdminMapStack}
      options={{ headerTitle: 'Live Map' }}
    />
    <Tab.Screen
      name="Profile"
      component={ProfileScreen}
      options={{ headerTitle: 'My Profile' }}
    />
  </Tab.Navigator>
);

// Admin Buses Stack
const AdminBusesStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="BusesList" component={AdminBuses} options={{ headerTitle: 'Manage Buses' }} />
    <Stack.Screen name="BusDetail" component={AdminBusDetail} options={{ headerTitle: 'Bus Details' }} />
  </Stack.Navigator>
);

// Admin Users Stack
const AdminUsersStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="UsersList" component={AdminUsers} options={{ headerTitle: 'Manage Users' }} />
    <Stack.Screen name="UserDetail" component={AdminUserDetail} options={{ headerTitle: 'User Details' }} />
  </Stack.Navigator>
);

// Admin Map Stack
const AdminMapStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="AllBusesMap" component={AdminMap} options={{ headerTitle: 'All Buses' }} />
  </Stack.Navigator>
);

// Staff Tab Navigator
const StaffTabs = () => (
  <Tab.Navigator
    screenOptions={{
      tabBarActiveTintColor: '#0066CC',
      tabBarInactiveTintColor: '#999',
      tabBarStyle: { paddingBottom: 5, height: 60 },
      headerStyle: { backgroundColor: '#0066CC' },
      headerTintColor: '#fff',
    }}
  >
    <Tab.Screen
      name="Dashboard"
      component={StaffDashboard}
      options={{ title: 'Dashboard', headerTitle: 'Staff Dashboard' }}
    />
    <Tab.Screen
      name="Students"
      component={StaffStudentsStack}
      options={{ headerShown: false }}
    />
    <Tab.Screen
      name="Buses"
      component={StaffBusesStack}
      options={{ headerShown: false }}
    />
    <Tab.Screen
      name="Profile"
      component={ProfileScreen}
      options={{ headerTitle: 'My Profile' }}
    />
  </Tab.Navigator>
);

// Staff Students Stack
const StaffStudentsStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="StudentsList" component={StaffStudents} options={{ headerTitle: 'Manage Students' }} />
    <Stack.Screen name="StudentDetail" component={StaffStudentDetail} options={{ headerTitle: 'Student Details' }} />
  </Stack.Navigator>
);

// Staff Buses Stack
const StaffBusesStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="BusesList" component={StaffBuses} options={{ headerTitle: 'View Buses' }} />
  </Stack.Navigator>
);

// Driver Tab Navigator
const DriverTabs = () => (
  <Tab.Navigator
    screenOptions={{
      tabBarActiveTintColor: '#0066CC',
      tabBarInactiveTintColor: '#999',
      tabBarStyle: { paddingBottom: 5, height: 60 },
      headerStyle: { backgroundColor: '#0066CC' },
      headerTintColor: '#fff',
    }}
  >
    <Tab.Screen
      name="Dashboard"
      component={DriverDashboard}
      options={{ title: 'Dashboard', headerTitle: 'Driver Dashboard' }}
    />
    <Tab.Screen
      name="Track"
      component={DriverMap}
      options={{ title: 'Track', headerTitle: 'Location Tracking' }}
    />
    <Tab.Screen
      name="Profile"
      component={ProfileScreen}
      options={{ headerTitle: 'My Profile' }}
    />
  </Tab.Navigator>
);

// Student Tab Navigator
const StudentTabs = () => (
  <Tab.Navigator
    screenOptions={{
      tabBarActiveTintColor: '#0066CC',
      tabBarInactiveTintColor: '#999',
      tabBarStyle: { paddingBottom: 5, height: 60 },
      headerStyle: { backgroundColor: '#0066CC' },
      headerTintColor: '#fff',
    }}
  >
    <Tab.Screen
      name="Dashboard"
      component={StudentDashboard}
      options={{ title: 'Home', headerTitle: 'Student Dashboard' }}
    />
    <Tab.Screen
      name="MyBus"
      component={StudentMap}
      options={{ title: 'My Bus', headerTitle: 'Track My Bus' }}
    />
    <Tab.Screen
      name="Profile"
      component={ProfileScreen}
      options={{ headerTitle: 'My Profile' }}
    />
  </Tab.Navigator>
);

// Main App Navigator
const AppNavigator = () => {
  const { user, isAuthenticated, loading } = useAuth();

  // Show loading while checking auth
  if (loading) {
    return <LoadingScreen />;
  }

  // Not authenticated - show login
  if (!isAuthenticated) {
    return (
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    );
  }

  // Authenticated - show role-based navigation
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user?.role === 'admin' && (
          <Stack.Screen name="AdminMain" component={AdminTabs} />
        )}
        {user?.role === 'staff' && (
          <Stack.Screen name="StaffMain" component={StaffTabs} />
        )}
        {user?.role === 'driver' && (
          <Stack.Screen name="DriverMain" component={DriverTabs} />
        )}
        {user?.role === 'student' && (
          <Stack.Screen name="StudentMain" component={StudentTabs} />
        )}
        {/* Fallback - if role doesn't match, show profile */}
        <Stack.Screen name="ProfileOnly" component={ProfileScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  retryText: {
    marginTop: 10,
    fontSize: 14,
    color: '#0066CC',
  },
});

export default AppNavigator;