import React from 'react';
import { View, Text, TouchableOpacity, Image, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { useAuthStore } from '../../stores/authStore';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';

export default function SetupBiometricsScreen() {
    const router = useRouter();
    const { setBiometricPreference } = useAuthStore();
    const [biometricType, setBiometricType] = React.useState<number | null>(null);

    React.useEffect(() => {
        const checkType = async () => {
            const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
            if (types.length > 0) {
                setBiometricType(types[0]);
            }
        };
        checkType();
    }, []);

    const handleEnable = async () => {
        try {
            const result = await LocalAuthentication.authenticateAsync({
                promptMessage: 'Verify to enable Biometrics',
            });

            if (result.success) {
                await setBiometricPreference(true);
                useAuthStore.setState({ isAuthenticated: true });
                router.replace('/(app)');
            } else {
                Alert.alert('Verification Failed', 'Could not verify biometrics. Please ensure your device has Face ID or Touch ID enrolled.');
            }
        } catch (e) {
            Alert.alert('Error', 'An error occurred while setting up biometrics.');
        }
    };

    const handleSkip = async () => {
        await setBiometricPreference(false);
        useAuthStore.setState({ isAuthenticated: true });
        router.replace('/(app)');
    };

    return (
        <View style={{ flex: 1, backgroundColor: Colors.surface, padding: 24, justifyContent: 'center' }}>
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
                    {biometricType === LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION ? (
                        <Feather name="smile" size={32} color={Colors.primaryTeal} />
                    ) : (
                        <FontAwesome5 name="fingerprint" size={32} color={Colors.primaryTeal} />
                    )}
                </View>
                <Text style={{ fontSize: 24, fontWeight: '700', color: Colors.primaryNavy, marginBottom: 8, textAlign: 'center' }}>
                    Enable Quick Login
                </Text>
                <Text style={{ fontSize: 16, color: Colors.textSecondary, textAlign: 'center', lineHeight: 24 }}>
                    Would you like to use {biometricType === LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION ? 'Face ID' : 'your fingerprint'} to sign in faster next time?
                </Text>
            </View>

            <View style={{ marginTop: 'auto', marginBottom: 32 }}>
                <TouchableOpacity
                    onPress={handleEnable}
                    activeOpacity={0.8}
                    style={{
                        height: 52, backgroundColor: Colors.primaryTeal, borderRadius: 12,
                        justifyContent: 'center', alignItems: 'center', marginBottom: 16
                    }}
                >
                    <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>Yes, Enable It</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={handleSkip}
                    activeOpacity={0.6}
                    style={{
                        height: 52, backgroundColor: 'transparent', borderRadius: 12,
                        justifyContent: 'center', alignItems: 'center',
                        borderWidth: 1, borderColor: Colors.border
                    }}
                >
                    <Text style={{ color: Colors.textSecondary, fontSize: 16, fontWeight: '600' }}>Skip for now</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}
