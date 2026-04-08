import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DashboardScreen from '../screens/main/DashboardScreen';
import CatalogScreen from '../screens/crm/CatalogScreen';
import OrderTrackingScreen from '../screens/crm/OrderTrackingScreen';
import { tokens } from '../theme';

const Stack = createNativeStackNavigator();
const colors = tokens('dark');

export default function MainNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary[400] },
        headerTintColor: colors.grey[100],
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'VIS ERP', headerShown: false }} />
      <Stack.Screen name="Catalog" component={CatalogScreen} options={{ title: 'CRM Catalog' }} />
      <Stack.Screen name="OrderTracking" component={OrderTrackingScreen} options={{ title: 'Order Tracking' }} />
    </Stack.Navigator>
  );
}
