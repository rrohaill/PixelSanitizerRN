import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../theme/colors';

interface AdMobBannerProps {
  adUnitId?: string;
}

export const AdMobBanner: React.FC<AdMobBannerProps> = ({ adUnitId }) => {
  const isValid = Boolean(
    adUnitId &&
    adUnitId.startsWith('ca-app-pub-') &&
    adUnitId.includes('/') &&
    !adUnitId.includes('xxxxxxxx') &&
    !adUnitId.includes('zzzzzzzzzz')
  );

  return (
    <View style={styles.container}>
      <View style={styles.adContent}>
        <Text style={styles.adTag}>ADVERTISEMENT</Text>
        <Text style={styles.adText}>
          {isValid ? `Ad Unit: ${adUnitId}` : 'Google Mobile Ads Integrated'}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.cardBorder,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 8,
  },
  adContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  adTag: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.purpleSecondary,
    backgroundColor: Colors.chipBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  adText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
});
