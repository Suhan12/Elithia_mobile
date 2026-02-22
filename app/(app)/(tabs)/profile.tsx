import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Colors } from '../../../constants/colors';
import { useAuthStore } from '../../../stores/authStore';

export default function ProfileScreen() {
    const { user, logout } = useAuthStore();

    return (
        <View style={{ flex: 1, backgroundColor: Colors.surface, padding: 16 }}>
            <View style={{
                backgroundColor: Colors.card, padding: 24, borderRadius: 12, elevation: 1,
                shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 2 },
                alignItems: 'center', marginBottom: 24,
            }}>
                <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.tealLightBg, marginBottom: 16, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ fontSize: 32, color: Colors.primaryTeal }}>{user?.name?.charAt(0) || 'U'}</Text>
                </View>
                <Text style={{ fontSize: 20, fontWeight: 'bold', color: Colors.textPrimary }}>{user?.name || 'User'}</Text>
                <Text style={{ fontSize: 14, color: Colors.textSecondary, marginTop: 4 }}>{user?.email || 'worker@elithia.com'}</Text>
            </View>

            <TouchableOpacity
                style={{
                    backgroundColor: Colors.danger, height: 48, borderRadius: 8, justifyContent: 'center', alignItems: 'center'
                }}
                onPress={logout}
            >
                <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>Log Out</Text>
            </TouchableOpacity>
        </View>
    );
}
