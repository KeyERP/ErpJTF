import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import AnimatedSplashScreen from '../screens/AnimatedSplashScreen';

export default function AppNavigator() {
  const { token, isLoading } = useAuth();
  const [isSplashComplete, setIsSplashComplete] = useState(false);

  if (isLoading || !isSplashComplete) {
    return (
      <AnimatedSplashScreen onComplete={() => setIsSplashComplete(true)} />
    );
  }

  return (
    <NavigationContainer>
      {token ? <MainNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
