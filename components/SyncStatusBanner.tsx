import { Feather } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Colors } from '../constants/colors';
import { useNetworkSync } from '../hooks/useNetworkSync';

export function SyncStatusBanner() {
    const { status, pendingCount, lastSyncedAt, errorMessage } = useNetworkSync();

    // Only show banner when there's something to show
    if (status === 'idle' || status === 'synced' && pendingCount === 0) return null;

    const configs = {
        syncing: {
            bg: Colors.primaryNavy,
            text: `Syncing ${pendingCount} item${pendingCount !== 1 ? 's' : ''}…`,
            icon: null,
            showSpinner: true,
        },
        synced: {
            bg: Colors.primaryTeal,
            text: lastSyncedAt ? `Synced • ${lastSyncedAt.toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' })}` : 'All data synced',
            icon: 'check-circle',
            showSpinner: false,
        },
        offline: {
            bg: Colors.warning,
            text: pendingCount > 0 ? `Offline — ${pendingCount} change${pendingCount !== 1 ? 's' : ''} queued` : 'Working offline',
            icon: 'wifi-off',
            showSpinner: false,
        },
        error: {
            bg: Colors.danger,
            text: errorMessage ?? 'Sync error — will retry',
            icon: 'alert-circle',
            showSpinner: false,
        },
        idle: {
            bg: Colors.primaryTeal,
            text: 'Connected',
            icon: 'wifi',
            showSpinner: false,
        },
    };

    const cfg = configs[status] ?? configs.idle;

    return (
        <View style={{
            backgroundColor: cfg.bg,
            paddingVertical: 7,
            paddingHorizontal: 14,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
        }}>
            {cfg.showSpinner && <ActivityIndicator size="small" color="#fff" />}
            {!cfg.showSpinner && cfg.icon && <Feather name={cfg.icon as any} size={13} color="#fff" />}
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }} numberOfLines={1}>
                {cfg.text}
            </Text>
        </View>
    );
}
