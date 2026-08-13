import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../theme/colors';
import { Shield } from 'lucide-react-native';

interface SplashScreenProps {
  onFinished: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinished }) => {
  const iconPulse = useRef(new Animated.Value(0.98)).current;
  const badgePulse = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(iconPulse, {
          toValue: 1.03,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(iconPulse, {
          toValue: 0.98,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(badgePulse, {
          toValue: 1.08,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(badgePulse, {
          toValue: 0.92,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    const timer = setTimeout(() => {
      onFinished();
    }, 1900);

    return () => clearTimeout(timer);
  }, [onFinished, iconPulse, badgePulse]);

  return (
    <LinearGradient
      colors={['#0A1026', '#1B2E68', '#2D0F6E']}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      {/* Background Glow Orbs */}
      <View style={styles.glowOrbTopLeft} />
      <View style={styles.glowOrbBottomRight} />

      <SafeAreaView style={styles.content}>
        <View style={styles.centerContainer}>
          {/* Main Icon Box */}
          <View style={styles.iconBoxBorder}>
            <LinearGradient
              colors={['rgba(94, 91, 159, 0.2)', 'rgba(58, 42, 137, 0.13)']}
              style={styles.iconBoxGradient}
            >
              <Animated.View style={{ transform: [{ scale: iconPulse }] }}>
                <Shield size={64} color="#A78BFA" />
              </Animated.View>
            </LinearGradient>

            {/* Badge Overlay */}
            <Animated.View
              style={[
                styles.badgeContainer,
                { transform: [{ scale: badgePulse }] },
              ]}
            >
              <LinearGradient
                colors={['#7C6BFF', '#A78BFA']}
                style={styles.badgeGradient}
              >
                <Text style={styles.badgeText}>🛡</Text>
              </LinearGradient>
            </Animated.View>
          </View>

          <View style={styles.spacer34} />

          {/* App Titles */}
          <Text style={styles.titleLine1}>Pixel</Text>
          <Text style={styles.titleLine2}>Sanitizer</Text>

          <View style={styles.spacer14} />

          {/* Tagline */}
          <Text style={styles.tagline}>
            {'Strip hidden metadata from your photos.\nStay private, share clean.'}
          </Text>

          <View style={styles.spacer28} />

          {/* Feature Chips */}
          <View style={styles.chipsRow}>
            <View style={styles.chip}>
              <Text style={styles.chipText}>EXIF Removal</Text>
            </View>
            <View style={styles.chip}>
              <Text style={styles.chipText}>GPS Wipe</Text>
            </View>
            <View style={styles.chip}>
              <Text style={styles.chipText}>JSON Export</Text>
            </View>
          </View>
          <View style={styles.chipSingleRow}>
            <View style={styles.chip}>
              <Text style={styles.chipText}>Batch Safe</Text>
            </View>
          </View>
        </View>

        {/* Footer Privacy Note */}
        <Text style={styles.footerNote}>No photos leave your device</Text>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 40,
    paddingBottom: 24,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  glowOrbTopLeft: {
    position: 'absolute',
    top: '15%',
    left: -40,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(124, 107, 255, 0.08)',
  },
  glowOrbBottomRight: {
    position: 'absolute',
    bottom: '15%',
    right: -40,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(167, 139, 250, 0.08)',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  iconBoxBorder: {
    width: 146,
    height: 146,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(124, 107, 255, 0.35)',
    position: 'relative',
  },
  iconBoxGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeContainer: {
    position: 'absolute',
    top: -10,
    right: -10,
    width: 30,
    height: 30,
    borderRadius: 15,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  badgeGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 12,
  },
  spacer34: {
    height: 34,
  },
  spacer14: {
    height: 14,
  },
  spacer28: {
    height: 28,
  },
  titleLine1: {
    fontSize: 58,
    lineHeight: 58,
    fontWeight: '900',
    color: '#CFC8FF',
    letterSpacing: -1.2,
    textAlign: 'center',
  },
  titleLine2: {
    fontSize: 58,
    lineHeight: 58,
    fontWeight: '900',
    color: '#BDB2FF',
    letterSpacing: -1.2,
    textAlign: 'center',
  },
  tagline: {
    fontSize: 16,
    lineHeight: 26,
    color: '#8892B0',
    textAlign: 'center',
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 8,
  },
  chipSingleRow: {
    alignItems: 'center',
  },
  chip: {
    backgroundColor: 'rgba(124, 107, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(124, 107, 255, 0.35)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  chipText: {
    color: '#C4BBFF',
    fontSize: 12,
    fontWeight: '600',
  },
  footerNote: {
    color: 'rgba(136, 146, 176, 0.6)',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 20,
  },
});
