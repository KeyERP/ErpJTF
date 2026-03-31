import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DashboardScreen from '../screens/main/DashboardScreen';
import CatalogScreen from '../screens/crm/CatalogScreen';

const Stack = createNativeStackNavigator();

export default function MainNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: true }}>
      <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'VIS ERP Dashboard' }} />
      <Stack.Screen name="Catalog" component={CatalogScreen} options={{ title: 'CRM Catalog' }} />
    </Stack.Navigator>
  );
}
