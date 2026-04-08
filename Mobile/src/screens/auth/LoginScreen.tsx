import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Shield, Mail, Lock, UserPlus } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../api/client';
import { tokens } from '../../theme';
import { useNavigation } from '@react-navigation/native';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigation = useNavigation<any>();
  const colors = tokens('dark'); // Using dark tokens as primary theme

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    
    setIsLoading(true);
    console.log('[Auth] Attempting login for:', email);
    try {
      const response = await apiClient.post('/auth/login', { email, password });
      console.log('[Auth] Response status:', response.status);
      console.log('[Auth] Response body:', response.data);
      
      if (response.data && response.data.token) {
        console.log('[Auth] Login successful, calling AuthContext.login');
        await login(response.data.token, response.data.user);
      } else {
        throw new Error('Login failed: ' + (response.data?.error || 'Unknown error'));
      }
    } catch (error: any) {
      console.error('[Auth] Login error:', error);
      Alert.alert('Login Failed', error.response?.data?.error || error.message);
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
          <View style={styles.logoContainer}>
            <View style={[styles.logoIcon, { backgroundColor: colors.blueAccent[500] }]}>
              <Shield size={32} color="#ffffff" />
            </View>
          </View>

          <Text style={[styles.title, { color: colors.grey[100] }]}>Welcome Back</Text>
          <Text style={[styles.subtitle, { color: colors.grey[300] }]}>Sign in to access your VIS ERP</Text>

          <View style={[styles.inputContainer, { backgroundColor: colors.primary[600] }]}>
            <Mail size={20} color={colors.grey[400]} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.grey[100] }]}
              placeholder="name@company.com"
              placeholderTextColor={colors.grey[400]}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={[styles.inputContainer, { backgroundColor: colors.primary[600] }]}>
            <Lock size={20} color={colors.grey[400]} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.grey[100] }]}
              placeholder="Password"
              placeholderTextColor={colors.grey[400]}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity 
            style={[styles.button, { backgroundColor: colors.blueAccent[600] }]} 
            onPress={handleLogin}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>Sign In</Text>
            )}
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={[styles.line, { backgroundColor: colors.grey[800] }]} />
            <Text style={[styles.dividerText, { color: colors.grey[400] }]}>OR</Text>
            <View style={[styles.line, { backgroundColor: colors.grey[800] }]} />
          </View>

          <TouchableOpacity 
            style={[styles.registerButton, { borderColor: colors.blueAccent[500] }]} 
            onPress={() => navigation.navigate('Register')}
          >
            <UserPlus size={20} color={colors.blueAccent[400]} style={{ marginRight: 8 }} />
            <Text style={[styles.registerButtonText, { color: colors.blueAccent[400] }]}>Create New Account</Text>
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
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    borderRadius: 24,
    padding: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoIcon: {
    width: 64,
    height: 64,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 30,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    marginBottom: 16,
    paddingHorizontal: 16,
    height: 56,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 16,
  },
  button: {
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  line: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    marginHorizontal: 10,
    fontSize: 12,
    fontWeight: '600',
  },
  registerButton: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  registerButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
