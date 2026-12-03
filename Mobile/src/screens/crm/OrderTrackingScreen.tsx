import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, ActivityIndicator,
  TouchableOpacity, Alert, RefreshControl
} from 'react-native';
import { Package, FileText, Truck, CheckCircle, XCircle, Clock, ChevronDown, ChevronUp } from 'lucide-react-native';
import apiClient from '../../api/client';
import { tokens } from '../../theme';

interface TrackingOrder {
  request_id: number;
  request_number: string;
  request_status: string;
  request_date: string;
  invoice_id: number | null;
  invoice_number: string | null;
  invoice_date: string | null;
  do_id: number | null;
  do_number: string | null;
  do_date: string | null;
  dn_id: number | null;
  dn_number: string | null;
  display_status: string;
  step: number;
}

interface Step {
  label: string;
  sublabel: string;
  icon: React.ReactNode;
  stepNum: number;
}

export default function OrderTrackingScreen() {
  const [orders, setOrders] = useState<TrackingOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const colors = tokens('dark');

  const fetchTracking = async () => {
    try {
      const response = await apiClient.get('/crm/order-tracking');
      setOrders(response.data);
    } catch (error: any) {
      console.error('[OrderTracking] Error:', error);
      Alert.alert('Error', 'Failed to load order tracking data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTracking();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchTracking();
  };

  const toggleExpand = (id: number) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric'
    });
  };

  const getSteps = (order: TrackingOrder): Step[] => [
    {
      label: 'Request Sent',
      sublabel: formatDate(order.request_date),
      icon: <Clock size={18} color="#fff" />,
      stepNum: 1,
    },
    {
      label: 'Invoice Created',
      sublabel: order.invoice_number || '—',
      icon: <FileText size={18} color="#fff" />,
      stepNum: 2,
    },
    {
      label: 'Delivery Order',
      sublabel: order.do_number || '—',
      icon: <Truck size={18} color="#fff" />,
      stepNum: 3,
    },
    {
      label: 'Dispatched',
      sublabel: order.dn_number || '—',
      icon: <CheckCircle size={18} color="#fff" />,
      stepNum: 4,
    },
  ];

  const getStatusColor = (step: number) => {
    if (step === -1) return colors.redAccent[500]; // Declined
    if (step >= 4) return colors.greenAccent[500];  // Dispatched
    if (step >= 2) return colors.blueAccent[400];   // Invoice/DO
    return colors.grey[400];                         // Request Sent
  };

  const renderOrderCard = ({ item }: { item: TrackingOrder }) => {
    const isExpanded = expandedId === item.request_id;
    const isDeclined = item.step === -1;
    const steps = getSteps(item);
    const statusColor = getStatusColor(item.step);

    return (
      <View style={[styles.card, { backgroundColor: colors.primary[400] }]}>
        {/* Card Header */}
        <TouchableOpacity
          style={styles.cardHeader}
          onPress={() => toggleExpand(item.request_id)}
          activeOpacity={0.8}
        >
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <View style={styles.headerInfo}>
            <Text style={[styles.requestNum, { color: colors.grey[100] }]}>
              {item.request_number || `REQ-${item.request_id}`}
            </Text>
            <Text style={[styles.statusLabel, { color: statusColor }]}>
              {item.display_status}
            </Text>
          </View>
          <View style={styles.metaRight}>
            <Text style={[styles.dateText, { color: colors.grey[400] }]}>
              {formatDate(item.request_date)}
            </Text>
            {isExpanded
              ? <ChevronUp size={18} color={colors.grey[400]} />
              : <ChevronDown size={18} color={colors.grey[400]} />
            }
          </View>
        </TouchableOpacity>

        {/* Declined banner */}
        {isDeclined && (
          <View style={[styles.declinedBanner, { backgroundColor: colors.redAccent[800] }]}>
            <XCircle size={16} color={colors.redAccent[300]} />
            <Text style={[styles.declinedText, { color: colors.redAccent[300] }]}>
              This request was declined by admin
            </Text>
          </View>
        )}

        {/* Progress Steps */}
        {!isDeclined && (
          <View style={styles.progressRow}>
            {steps.map((step, index) => {
              const isCompleted = item.step >= step.stepNum;
              const isCurrent = Math.floor(item.step) === step.stepNum || (item.step === 1.5 && step.stepNum === 1);
              const dotColor = isCompleted
                ? colors.greenAccent[500]
                : isCurrent
                  ? colors.blueAccent[400]
                  : colors.grey[700];
              return (
                <React.Fragment key={step.label}>
                  <View style={styles.stepItem}>
                    <View style={[styles.stepDot, { backgroundColor: dotColor }]}>
                      {isCompleted || isCurrent ? step.icon : null}
                    </View>
                    <Text style={[styles.stepLabel, { color: isCompleted ? colors.greenAccent[400] : colors.grey[500] }]}>
                      {step.label}
                    </Text>
                  </View>
                  {index < steps.length - 1 && (
                    <View style={[
                      styles.connector,
                      { backgroundColor: item.step > step.stepNum ? colors.greenAccent[600] : colors.grey[700] }
                    ]} />
                  )}
                </React.Fragment>
              );
            })}
          </View>
        )}

        {/* Expanded Detail */}
        {isExpanded && !isDeclined && (
          <View style={[styles.expandedSection, { borderTopColor: colors.grey[800] }]}>
            {item.invoice_number && (
              <View style={styles.detailRow}>
                <FileText size={14} color={colors.blueAccent[400]} />
                <Text style={[styles.detailLabel, { color: colors.grey[300] }]}>Invoice:</Text>
                <Text style={[styles.detailVal, { color: colors.grey[100] }]}>{item.invoice_number}</Text>
                <Text style={[styles.detailDate, { color: colors.grey[500] }]}>{formatDate(item.invoice_date)}</Text>
              </View>
            )}
            {item.do_number && (
              <View style={styles.detailRow}>
                <Truck size={14} color={colors.greenAccent[400]} />
                <Text style={[styles.detailLabel, { color: colors.grey[300] }]}>Delivery Order:</Text>
                <Text style={[styles.detailVal, { color: colors.grey[100] }]}>{item.do_number}</Text>
                <Text style={[styles.detailDate, { color: colors.grey[500] }]}>{formatDate(item.do_date)}</Text>
              </View>
            )}
            {item.dn_number && (
              <View style={styles.detailRow}>
                <CheckCircle size={14} color={colors.greenAccent[400]} />
                <Text style={[styles.detailLabel, { color: colors.grey[300] }]}>Dispatch Note:</Text>
                <Text style={[styles.detailVal, { color: colors.grey[100] }]}>{item.dn_number}</Text>
              </View>
            )}
            {!item.invoice_number && !item.do_number && !item.dn_number && (
              <Text style={[styles.noDetailText, { color: colors.grey[500] }]}>
                Awaiting processing by admin...
              </Text>
            )}
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.primary[500] }]}>
        <ActivityIndicator size="large" color={colors.blueAccent[400]} />
        <Text style={[styles.loadingText, { color: colors.grey[300] }]}>Loading orders...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.primary[500] }]}>
      <FlatList
        data={orders}
        keyExtractor={(item) => String(item.request_id)}
        renderItem={renderOrderCard}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.blueAccent[400]}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Package size={60} color={colors.grey[600]} />
            <Text style={[styles.emptyTitle, { color: colors.grey[200] }]}>No Orders Yet</Text>
            <Text style={[styles.emptySubtitle, { color: colors.grey[500] }]}>
              Browse the catalog and place your first order!
            </Text>
          </View>
        }
        ListHeaderComponent={
          <Text style={[styles.headerTitle, { color: colors.grey[300] }]}>
            {orders.length > 0 ? `${orders.length} order(s) found` : ''}
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: { fontSize: 14, marginTop: 8 },
  list: { padding: 16, paddingBottom: 30 },
  headerTitle: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  card: {
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  headerInfo: { flex: 1 },
  requestNum: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 3,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  metaRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  dateText: { fontSize: 11 },
  declinedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  declinedText: { fontSize: 13, fontWeight: '600' },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
  },
  stepDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  stepLabel: {
    fontSize: 9,
    fontWeight: '600',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  connector: {
    height: 2,
    width: 20,
    marginBottom: 22,
    flexShrink: 0,
  },
  expandedSection: {
    borderTopWidth: 1,
    padding: 16,
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailVal: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
  detailDate: { fontSize: 11 },
  noDetailText: {
    fontSize: 13,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 4,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 60,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});
