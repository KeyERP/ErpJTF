import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { LogOut, User, LayoutGrid, Package, ChevronRight } from 'lucide-react-native';
import { tokens } from '../../theme';

export default function DashboardScreen({ navigation }: any) {
  const { user, logout } = useAuth();
  const colors = tokens('dark');

  const menuItems = [
    {
      icon: <LayoutGrid size={26} color={colors.greenAccent[400]} />,
      label: 'CRM Catalog',
      subtitle: 'Browse available products',
      route: 'Catalog',
      accent: colors.greenAccent[700],
    },
    {
      icon: <Package size={26} color={colors.blueAccent[400]} />,
      label: 'Order Tracking',
      subtitle: 'Track your orders & deliveries',
      route: 'OrderTracking',
      accent: colors.blueAccent[700],
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.primary[500] }]}>
      {/* Header */}
      <View style={[styles.headerCard, { backgroundColor: colors.primary[400] }]}>
        <View style={[styles.avatar, { backgroundColor: colors.blueAccent[800] }]}>
          <User size={32} color={colors.blueAccent[300]} />
        </View>
        <Text style={[styles.welcomeText, { color: colors.grey[100] }]}>
          Welcome, {user?.name || 'User'}!
        </Text>
        <View style={[styles.roleBadge, { backgroundColor: colors.greenAccent[700] }]}>
          <Text style={[styles.roleText, { color: colors.greenAccent[200] }]}>
            {user?.role ? user.role.toUpperCase() : 'USER'}
          </Text>
        </View>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.grey[300] }]}>Quick Access</Text>

      <ScrollView style={styles.grid} showsVerticalScrollIndicator={false}>
        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.route}
            style={[styles.gridItem, { backgroundColor: colors.primary[400] }]}
            onPress={() => navigation.navigate(item.route)}
            activeOpacity={0.85}
          >
            <View style={[styles.iconBox, { backgroundColor: item.accent }]}>
              {item.icon}
            </View>
            <View style={styles.gridTextContainer}>
              <Text style={[styles.gridText, { color: colors.grey[100] }]}>{item.label}</Text>
              <Text style={[styles.gridSubText, { color: colors.grey[400] }]}>{item.subtitle}</Text>
            </View>
            <ChevronRight size={20} color={colors.grey[500]} />
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TouchableOpacity
        style={[styles.logoutButton, { backgroundColor: colors.redAccent[800] }]}
        onPress={logout}
      >
        <LogOut size={20} color={colors.redAccent[300]} style={styles.logoutIcon} />
        <Text style={[styles.logoutText, { color: colors.redAccent[300] }]}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  headerCard: {
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  welcomeText: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  roleBadge: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 20,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  grid: {
    flex: 1,
  },
  gridItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  gridTextContainer: {
    flex: 1,
  },
  gridText: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 3,
  },
  gridSubText: {
    fontSize: 13,
  },
  logoutButton: {
    flexDirection: 'row',
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  logoutIcon: {
    marginRight: 10,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});

