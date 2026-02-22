import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Alert, Image } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../stores/authStore';
import { Colors } from '../../constants/colors';
import { Feather, FontAwesome5 } from '@expo/vector-icons';

export default function BiometricPromptScreen() {
    const router = useRouter();
    const { user, restoreSession, token } = useAuthStore();
    const [biometricType, setBiometricType] = useState<number | null>(null);

    useEffect(() => {
        checkBiometrics();
    }, []);

    const checkBiometrics = async () => {
        const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
        if (types.length > 0) {
            setBiometricType(types[0]); // 1 = Fingerprint, 2 = Facial Recognition, 3 = Iris
        }
    };

    const authenticate = async () => {
        try {
            const result = await LocalAuthentication.authenticateAsync({
                promptMessage: 'Unlock Elithia Worker',
                fallbackLabel: 'Use Passcode',
            });

            if (result.success) {
                // Technically relying on the global token set from before
                useAuthStore.setState({ isAuthenticated: true });
                router.replace('/(app)');
            }
        } catch (e) {
            Alert.alert('Authentication Failed', 'Unable to verify biometrics');
        }
    };

    return (
        <View style={{ flex: 1, backgroundColor: Colors.surface, padding: 24, justifyContent: 'center' }}>

            {/* Header Section */}
            <View style={{ alignItems: 'center', marginBottom: 48 }}>
                <Image
                    source={require('../../assets/images/elithia-logo.png')}
                    style={{ width: 120, height: 50, resizeMode: 'contain', marginBottom: 24 }}
                />
                <View style={{
                    width: 80, height: 80, backgroundColor: Colors.tealLightBg,
                    borderRadius: 40, justifyContent: 'center', alignItems: 'center',
                    marginBottom: 16
                }}>
                    <Text style={{ fontSize: 24, color: Colors.primaryTeal, fontWeight: '700' }}>
                        {user?.name ? user.name.charAt(0).toUpperCase() : 'W'}
                    </Text>
                </View>
                <Text style={{ fontSize: 28, fontWeight: '700', color: Colors.primaryNavy, marginBottom: 8 }}>
                    Welcome back, {user?.name ? user.name.split(' ')[0] : 'Worker'}
                </Text>
                <Text style={{ fontSize: 16, color: Colors.textSecondary, textAlign: 'center' }}>
                    Please verify your identity to continue to your dashboard.
                </Text>
            </View>

            {/* Auth Action */}
            <View style={{ alignItems: 'center', marginBottom: 48 }}>
                <TouchableOpacity
                    onPress={authenticate}
                    activeOpacity={0.8}
                    style={{
                        width: 100, height: 100, borderRadius: 50, backgroundColor: Colors.card,
                        justifyContent: 'center', alignItems: 'center',
                        shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 15, shadowOffset: { width: 0, height: 4 },
                        elevation: 4, marginBottom: 24
                    }}
                >
                    {biometricType === LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION ? (
                        <Feather name="smile" size={48} color={Colors.primaryNavy} />
                    ) : (
                        <FontAwesome5 name="fingerprint" size={48} color={Colors.primaryNavy} />
                    )}
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={authenticate}
                    style={{
                        height: 48, paddingHorizontal: 32, backgroundColor: Colors.primaryNavy,
                        borderRadius: 12, justifyContent: 'center', alignItems: 'center',
                        marginBottom: 24
                    }}
                >
                    <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>
                        Unlock with Biometrics
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Fallback */}
            <View style={{ alignItems: 'center', marginTop: 'auto' }}>
                <TouchableOpacity
                    onPress={async () => {
                        await useAuthStore.getState().logout();
                        router.replace('/(auth)/login');
                    }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Text style={{ color: Colors.primaryNavy, fontSize: 14, fontWeight: '600' }}>Use password instead</Text>
                </TouchableOpacity>
            </View>

        </View>
    );
}
