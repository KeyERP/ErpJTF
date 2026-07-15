import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Dimensions,
  StatusBar,
} from 'react-native';
import { tokens } from '../theme';

const { width } = Dimensions.get('window');
const PROGRESS_BAR_WIDTH = width * 0.4;

interface AnimatedSplashScreenProps {
  onComplete: () => void;
}

export default function AnimatedSplashScreen({ onComplete }: AnimatedSplashScreenProps) {
  const colors = tokens('dark');

  // Animation values
  const logoFade = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.3)).current;
  const logoTranslateY = useRef(new Animated.Value(50)).current;
  
  const textFade = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(20)).current;
  
  const subTextFade = useRef(new Animated.Value(0)).current;
  const progressWidth = useRef(new Animated.Value(0)).current;
  
  const containerFade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Run the animation sequence once on mount
    Animated.sequence([
      // 1. Start logo spring and fade
      Animated.parallel([
        Animated.timing(logoFade, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 6,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(logoTranslateY, {
          toValue: 0,
          duration: 900,
          easing: Easing.out(Easing.back(1.5)),
          useNativeDriver: true,
        }),
      ]),
      // 2. Fade in Title and Slide up
      Animated.parallel([
        Animated.timing(textFade, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(textTranslateY, {
          toValue: 0,
          duration: 600,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
      // 3. Fade in subtitle & run progress bar animation (using 100% native driver)
      Animated.parallel([
        Animated.timing(subTextFade, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(progressWidth, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true, // Fully native driver
        }),
      ]),
      // 4. Hold for a moment to let the user see the loaded logo
      Animated.delay(500),
      // 5. Fade out the entire container
      Animated.timing(containerFade, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Trigger completion callback to transition to next screens
      onComplete();
    });
  }, []); // Run exactly once on mount

  // Interpolate progress scale and translation for a smooth left-to-right growth
  const progressScaleX = progressWidth;
  const progressTranslateX = progressWidth.interpolate({
    inputRange: [0, 1],
    outputRange: [-PROGRESS_BAR_WIDTH / 2, 0],
  });

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: colors.primary[500],
          opacity: containerFade,
        },
      ]}
    >
      <StatusBar barStyle="light-content" backgroundColor={colors.primary[500]} />
      
      <View style={styles.centerContent}>
        {/* Animated Logo */}
        <Animated.Image
          source={require('../../assets/IT_logo.png')}
          style={[
            styles.logo,
            {
              opacity: logoFade,
              transform: [
                { scale: logoScale },
                { translateY: logoTranslateY },
              ],
            },
          ]}
          resizeMode="contain"
        />

        {/* Text Container */}
        <View style={styles.textContainer}>
          <Animated.Text
            style={[
              styles.title,
              {
                color: colors.grey[100],
                opacity: textFade,
                transform: [{ translateY: textTranslateY }],
              },
            ]}
          >
            VIS ERP SYSTEM
          </Animated.Text>
          
          <Animated.Text
            style={[
              styles.subtitle,
              {
                color: colors.greenAccent[500],
                opacity: subTextFade,
              },
            ]}
          >
            POWERED BY IT
          </Animated.Text>
        </View>
      </View>

      {/* Progress Bar Area */}
      <View style={styles.loaderContainer}>
        <View
          style={[
            styles.progressTrack,
            { backgroundColor: colors.primary[600] },
          ]}
        >
          <Animated.View
            style={[
              styles.progressBar,
              {
                width: '100%',
                backgroundColor: colors.blueAccent[500],
                transform: [
                  { translateX: progressTranslateX },
                  { scaleX: progressScaleX },
                ],
              },
            ]}
          />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, // Uses flex: 1 to ensure full screen width and height on root rendering
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  logo: {
    width: 140,
    height: 140,
    marginBottom: 24,
  },
  textContainer: {
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  loaderContainer: {
    position: 'absolute',
    bottom: 80,
    alignItems: 'center',
  },
  progressTrack: {
    height: 4,
    width: PROGRESS_BAR_WIDTH,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 2,
  },
});
