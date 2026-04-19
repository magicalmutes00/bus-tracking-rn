/**
 * Bus Tracking App
 * React Native App entry point
 */

import React from 'react';
import { StatusBar, LogBox } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { MapProvider } from './src/context/MapContext';
import AppNavigator from './src/navigation/AppNavigator';

// Ignore specific warnings
LogBox.ignoreLogs([
  'Non-serializable values were found in the navigation state',
]);

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor="#0066CC" />
      <AuthProvider>
        <MapProvider>
          <AppNavigator />
        </MapProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

export default App;