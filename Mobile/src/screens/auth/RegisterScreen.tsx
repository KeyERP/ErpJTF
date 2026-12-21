import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { User, Mail, Lock, Phone, MapPin, ArrowRight, UserPlus, FileText, ChevronDown } from 'lucide-react-native';
import apiClient from '../../api/client';
import { tokens } from '../../theme';
import { useNavigation } from '@react-navigation/native';

export default function RegisterScreen() {
  const [userType, setUserType] = useState<'customer' | 'supplier'>('customer');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    address: '',
    mobile: '',
    customer_type_of_customer: 'Individual',
    bizRegNo: '',
    contactPerson: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const navigation = useNavigation<any>();
  const colors = tokens('dark');

  const handleChange = (name: string, value: string) => {
    setFormData({ ...formData, [name]: value });
  };

  const handleRegister = async () => {
    const { name, email, password, confirmPassword, address, mobile } = formData;

    if (!name || !email || !password || !confirmPassword || !address || !mobile) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiClient.post('/auth/register', {
        type: userType,
        ...formData
      });

      if (response.status === 201) {
        Alert.alert('Success', 'Registration successful! Please login.', [
          { text: 'OK', onPress: () => navigation.navigate('Login') }
        ]);
      } else {
        throw new Error(response.data?.error || 'Registration failed');
      }
    } catch (error: any) {
      console.error('[Auth] Registration error:', error);
      Alert.alert('Registration Failed', error.response?.data?.error || error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: colors.primary[500] }]} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.card, { backgroundColor: colors.primary[400] }]}>
          <View style={styles.header}>
            <View style={[styles.iconContainer, { backgroundColor: colors.greenAccent[500] }]}>
              <UserPlus size={32} color="#ffffff" />
            </View>
            <Text style={[styles.title, { color: colors.grey[100] }]}>Create Account</Text>
            <Text style={[styles.subtitle, { color: colors.grey[300] }]}>Join VIS ERP to manage your business</Text>
          </View>

          {/* User Type Selector */}
          <View style={styles.typeSelector}>
            <TouchableOpacity 
              style={[
                styles.typeButton, 
                userType === 'customer' ? { backgroundColor: colors.greenAccent[600] } : { backgroundColor: colors.primary[600] }
              ]}
              onPress={() => setUserType('customer')}
            >
              <Text style={[styles.typeButtonText, { color: colors.grey[100] }]}>Customer</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[
                styles.typeButton, 
                userType === 'supplier' ? { backgroundColor: colors.blueAccent[600] } : { backgroundColor: colors.primary[600] }
              ]}
              onPress={() => setUserType('supplier')}
            >
              <Text style={[styles.typeButtonText, { color: colors.grey[100] }]}>Supplier</Text>
            </TouchableOpacity>
          </View>

          {/* Name */}
          <View style={[styles.inputContainer, { backgroundColor: colors.primary[600] }]}>
            <User size={20} color={colors.grey[400]} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.grey[100] }]}
              placeholder={userType === 'customer' ? "Customer Name" : "Supplier Name"}
              placeholderTextColor={colors.grey[400]}
              value={formData.name}
              onChangeText={(text) => handleChange('name', text)}
            />
          </View>

          {/* Email */}
          <View style={[styles.inputContainer, { backgroundColor: colors.primary[600] }]}>
            <Mail size={20} color={colors.grey[400]} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.grey[100] }]}
              placeholder="Email Address"
              placeholderTextColor={colors.grey[400]}
              value={formData.email}
              onChangeText={(text) => handleChange('email', text)}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          {/* Mobile */}
          <View style={[styles.inputContainer, { backgroundColor: colors.primary[600] }]}>
            <Phone size={20} color={colors.grey[400]} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.grey[100] }]}
              placeholder="Mobile Number"
              placeholderTextColor={colors.grey[400]}
              value={formData.mobile}
              onChangeText={(text) => handleChange('mobile', text)}
              keyboardType="phone-pad"
            />
          </View>

          {/* Address */}
          <View style={[styles.inputContainer, { backgroundColor: colors.primary[600] }]}>
            <MapPin size={20} color={colors.grey[400]} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.grey[100] }]}
              placeholder="Address"
              placeholderTextColor={colors.grey[400]}
              value={formData.address}
              onChangeText={(text) => handleChange('address', text)}
            />
          </View>

          {/* Conditional Fields */}
          {userType === 'customer' ? (
            <View style={[styles.inputContainer, { backgroundColor: colors.primary[600] }]}>
              <FileText size={20} color={colors.grey[400]} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: colors.grey[100] }]}
                placeholder="Customer Type (Individual/Corporate/Partner)"
                placeholderTextColor={colors.grey[400]}
                value={formData.customer_type_of_customer}
                onChangeText={(text) => handleChange('customer_type_of_customer', text)}
              />
            </View>
          ) : (
            <>
              <View style={[styles.inputContainer, { backgroundColor: colors.primary[600] }]}>
                <FileText size={20} color={colors.grey[400]} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.grey[100] }]}
                  placeholder="BR Number"
                  placeholderTextColor={colors.grey[400]}
                  value={formData.bizRegNo}
                  onChangeText={(text) => handleChange('bizRegNo', text)}
                />
              </View>
              <View style={[styles.inputContainer, { backgroundColor: colors.primary[600] }]}>
                <User size={20} color={colors.grey[400]} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.grey[100] }]}
                  placeholder="Contact Person"
                  placeholderTextColor={colors.grey[400]}
                  value={formData.contactPerson}
                  onChangeText={(text) => handleChange('contactPerson', text)}
                />
              </View>
            </>
          )}

          {/* Password */}
          <View style={[styles.inputContainer, { backgroundColor: colors.primary[600] }]}>
            <Lock size={20} color={colors.grey[400]} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.grey[100] }]}
              placeholder="Password"
              placeholderTextColor={colors.grey[400]}
              value={formData.password}
              onChangeText={(text) => handleChange('password', text)}
              secureTextEntry
            />
          </View>

          {/* Confirm Password */}
          <View style={[styles.inputContainer, { backgroundColor: colors.primary[600] }]}>
            <Lock size={20} color={colors.grey[400]} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.grey[100] }]}
              placeholder="Confirm Password"
              placeholderTextColor={colors.grey[400]}
              value={formData.confirmPassword}
              onChangeText={(text) => handleChange('confirmPassword', text)}
              secureTextEntry
            />
          </View>

          <TouchableOpacity 
            style={[styles.button, { backgroundColor: colors.greenAccent[600] }]} 
            onPress={handleRegister}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <View style={styles.buttonInner}>
                <Text style={styles.buttonText}>Register Now</Text>
                <ArrowRight size={20} color="#ffffff" style={{ marginLeft: 8 }} />
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.loginLink} 
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={[styles.loginLinkText, { color: colors.grey[300] }]}>
              Already have an account? <Text style={{ color: colors.greenAccent[400], fontWeight: 'bold' }}>Sign In</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    paddingTop: 40,
    paddingBottom: 40,
  },
  card: {
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    opacity: 0.8,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  typeButton: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  typeButtonText: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    marginBottom: 16,
    paddingHorizontal: 16,
    height: 54,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 15,
  },
  button: {
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: 'bold',
  },
  loginLink: {
    marginTop: 20,
    alignItems: 'center',
  },
  loginLinkText: {
    fontSize: 14,
  },
});
