import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { ViewProps } from 'react-native';

export const Colors = {
  primaryNavy: '#1B3058',
  primaryTeal: '#2DB99A',
  midTeal: '#1E6E78',
  tealLightBg: '#E6F7F4',
  danger: '#DC2626',
  dangerLight: '#FEE2E2',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  surface: '#F8FAFC',
  card: '#FFFFFF',
  border: '#E5E7EB',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
};

export const statusColors = {
  Upcoming: '#6B7280',
  Active: '#2DB99A',
  Completed: '#1B3058',
  Late: '#D97706',
};

export function BrandGradient(props: ViewProps & { style?: any; children?: React.ReactNode }) {
  return (
    <LinearGradient
            colors= { ['#1B3058', '#1E6E78', '#2DB99A']}
  start = {{ x: 0, y: 0 }
}
end = {{ x: 1, y: 0 }}
{...props }
        >
  { props.children }
  </LinearGradient>
  );
}
