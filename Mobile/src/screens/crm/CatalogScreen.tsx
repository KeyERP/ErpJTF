import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator, Modal, SafeAreaView, Alert } from 'react-native';
import { Search, ShoppingCart, Plus, Minus, X, Box, Tag, ArrowRight } from 'lucide-react-native';
import apiClient from '../../api/client';

interface CatalogItem {
  id: number;
  description: string;
  stock_number: string;
  price: number;
  source: string;
  show_price: boolean;
  is_visible: boolean;
  display_order: number;
  show_qty?: boolean;
  system_qty?: number;
  override_qty_default?: number | null;
}

interface CartItem extends CatalogItem {
  quantity: number;
}

export default function CatalogScreen() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showDrawer, setShowDrawer] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchCatalog();
  }, []);

  const fetchCatalog = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get('/crm/catalog');
      if (Array.isArray(data)) {
        setItems(data.sort((a, b) => a.display_order - b.display_order));
      } else {
        setItems([]);
      }
    } catch (err: any) {
      Alert.alert('Error', 'Failed to load catalog');
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter(item =>
      (item.description?.toLowerCase() || '').includes(search.toLowerCase()) ||
      (item.stock_number?.toLowerCase() || '').includes(search.toLowerCase())
    );
  }, [items, search]);

  const addToCart = (item: CatalogItem) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...item, quantity: 1 }];
    });
    // Optional: add a simple toast/alert in mobile
  };

  const updateQuantity = (id: number, delta: number) => {
    setCart(prev => prev.map(i => {
      if (i.id === id) {
        const newQty = Math.max(1, i.quantity + delta);
        return { ...i, quantity: newQty };
      }
      return i;
    }));
  };

  const removeFromCart = (id: number) => {
    setCart(prev => prev.filter(i => i.id !== id));
  };

  const handleSubmitRequest = async () => {
    if (cart.length === 0) return;
    setIsSubmitting(true);
    try {
      const payload = {
        items: cart.map(item => ({
          item_id: item.id,
          quantity: item.quantity,
          quoted_price: item.price
        }))
      };
      await apiClient.post('/crm/requests', payload);
      Alert.alert('Success', 'Purchase Request submitted successfully!');
      setCart([]);
      setShowDrawer(false);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to submit request');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const renderItem = ({ item }: { item: CatalogItem }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.iconBox}>
          <Box size={24} color="#ffffff" />
        </View>
        <Text style={styles.stockNumber}>{item.stock_number}</Text>
      </View>
      
      <Text style={styles.description}>{item.description}</Text>
      
      {item.show_price ? (
        <View style={styles.priceContainer}>
          <Text style={styles.priceLabel}>INDICATIVE PRICE</Text>
          <Text style={styles.priceText}>
            LKR {item.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </Text>
        </View>
      ) : (
        <View style={styles.quoteOnlyContainer}>
          <Tag size={12} color="#f97316" />
          <Text style={styles.quoteOnlyText}>QUOTE ONLY</Text>
        </View>
      )}

      <View style={styles.stockContainer}>
        {item.show_qty ? (
          <Text style={styles.stockText}>
            Stock: {item.override_qty_default !== null ? item.override_qty_default : (item.system_qty || 0)} Units
          </Text>
        ) : (
          <Text style={styles.stockText}>Check availability</Text>
        )}
      </View>

      <TouchableOpacity style={styles.addButton} onPress={() => addToCart(item)}>
        <Plus size={18} color="#ffffff" style={{ marginRight: 8 }} />
        <Text style={styles.addButtonText}>ADD TO REQUEST</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.searchContainer}>
          <Search size={20} color="#9ca3af" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products..."
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <TouchableOpacity style={styles.cartButton} onPress={() => setShowDrawer(true)}>
          <ShoppingCart size={20} color="#ffffff" />
          {cart.length > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{cart.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={item => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.centerContainer}>
              <Box size={48} color="#9ca3af" />
              <Text style={styles.emptyText}>No items found</Text>
            </View>
          }
        />
      )}

      {/* Cart Modal */}
      <Modal visible={showDrawer} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowDrawer(false)}>
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Your Request</Text>
            <TouchableOpacity onPress={() => setShowDrawer(false)}>
              <X size={24} color="#1f2937" />
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={cart}
            keyExtractor={item => item.id.toString()}
            contentContainerStyle={styles.cartList}
            renderItem={({ item }) => (
              <View style={styles.cartItem}>
                <View style={styles.cartItemHeader}>
                  <Text style={styles.cartItemDesc}>{item.description}</Text>
                  <TouchableOpacity onPress={() => removeFromCart(item.id)}>
                    <X size={18} color="#ef4444" />
                  </TouchableOpacity>
                </View>
                <View style={styles.cartItemFooter}>
                  <View style={styles.qtyControl}>
                    <TouchableOpacity onPress={() => updateQuantity(item.id, -1)} style={styles.qtyBtn}>
                      <Minus size={14} color="#374151" />
                    </TouchableOpacity>
                    <Text style={styles.qtyText}>{item.quantity}</Text>
                    <TouchableOpacity onPress={() => updateQuantity(item.id, 1)} style={styles.qtyBtn}>
                      <Plus size={14} color="#374151" />
                    </TouchableOpacity>
                  </View>
                  {item.show_price && (
                    <Text style={styles.cartItemPrice}>${(item.price * item.quantity).toFixed(2)}</Text>
                  )}
                </View>
              </View>
            )}
            ListEmptyComponent={
              <View style={[styles.centerContainer, {marginTop: 60}]}>
                <Text style={styles.emptyText}>Cart is empty</Text>
              </View>
            }
          />
          
          {cart.length > 0 && (
            <View style={styles.modalFooter}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Estimated Total</Text>
                <Text style={styles.totalValue}>${totalAmount.toFixed(2)}</Text>
              </View>
              <TouchableOpacity style={styles.submitBtn} onPress={handleSubmitRequest} disabled={isSubmitting}>
                {isSubmitting ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <>
                    <Text style={styles.submitBtnText}>Submit Request</Text>
                    <ArrowRight size={20} color="#ffffff" style={{ marginLeft: 8 }} />
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: { flexDirection: 'row', padding: 16, backgroundColor: '#ffffff', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  searchContainer: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#f3f4f6', borderRadius: 12, paddingHorizontal: 12, height: 44, marginRight: 12 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, height: '100%' },
  cartButton: { width: 44, height: 44, backgroundColor: '#2563eb', borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  badge: { position: 'absolute', top: -5, right: -5, backgroundColor: '#ef4444', borderRadius: 10, width: 20, height: 20, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#ffffff' },
  badgeText: { color: '#ffffff', fontSize: 10, fontWeight: 'bold' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContainer: { padding: 16 },
  card: { backgroundColor: '#ffffff', borderRadius: 20, padding: 20, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  iconBox: { width: 48, height: 48, backgroundColor: '#3b82f6', borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  stockNumber: { backgroundColor: '#f3f4f6', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, fontSize: 10, fontWeight: 'bold', color: '#6b7280', letterSpacing: 1 },
  description: { fontSize: 18, fontWeight: 'bold', color: '#1f2937', marginBottom: 12 },
  priceContainer: { marginBottom: 12 },
  priceLabel: { fontSize: 10, fontWeight: 'bold', color: '#9ca3af', marginBottom: 4, letterSpacing: 1 },
  priceText: { fontSize: 20, fontWeight: '900', color: '#2563eb' },
  quoteOnlyContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffedd5', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, alignSelf: 'flex-start', marginBottom: 12 },
  quoteOnlyText: { color: '#ea580c', fontSize: 10, fontWeight: 'bold', marginLeft: 4 },
  stockContainer: { borderTopWidth: 1, borderTopColor: '#f3f4f6', paddingTop: 12, marginBottom: 16 },
  stockText: { fontSize: 12, color: '#6b7280', fontWeight: '500' },
  addButton: { flexDirection: 'row', backgroundColor: '#f3f4f6', height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  addButtonText: { color: '#4b5563', fontWeight: 'bold', fontSize: 12, letterSpacing: 1 },
  emptyText: { marginTop: 12, color: '#6b7280', fontSize: 16 },
  modalContainer: { flex: 1, backgroundColor: '#ffffff' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#1f2937' },
  cartList: { padding: 20 },
  cartItem: { backgroundColor: '#f9fafb', borderWidth: 1, borderColor: '#f3f4f6', borderRadius: 16, padding: 16, marginBottom: 12 },
  cartItemHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  cartItemDesc: { flex: 1, fontSize: 14, fontWeight: 'bold', color: '#1f2937', marginRight: 12 },
  cartItemFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  qtyControl: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 4 },
  qtyBtn: { padding: 6 },
  qtyText: { marginHorizontal: 12, fontWeight: 'bold', fontSize: 14 },
  cartItemPrice: { fontWeight: 'bold', color: '#2563eb', fontSize: 16 },
  modalFooter: { padding: 20, borderTopWidth: 1, borderTopColor: '#f3f4f6', backgroundColor: '#ffffff' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  totalLabel: { fontSize: 14, fontWeight: 'bold', color: '#6b7280' },
  totalValue: { fontSize: 24, fontWeight: '900', color: '#2563eb' },
  submitBtn: { flexDirection: 'row', backgroundColor: '#2563eb', height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  submitBtnText: { color: '#ffffff', fontWeight: 'bold', fontSize: 16 },
});
