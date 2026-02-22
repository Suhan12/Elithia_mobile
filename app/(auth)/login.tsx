import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ScrollView, Image } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { useAuthStore } from '../../stores/authStore';
import { useRouter, Link } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';

const loginSchema = z.object({
    email: z.string().email({ message: 'Please enter a valid email address' }),
    password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginScreen() {
    const { login } = useAuthStore();
    const router = useRouter();
    const [showPassword, setShowPassword] = useState(false);

    const { control, handleSubmit, formState: { errors } } = useForm<LoginFormValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: { email: '', password: '' },
    });

    const onSubmit = async (data: LoginFormValues) => {
        try {
            if (data.email === 'admin@elithia.care' && data.password === 'password123') {
                const mockUser = { id: '1', name: 'Admin', email: data.email, role: 'admin' as const };
                await login('mock_admin_token', mockUser);
            } else if (data.email && data.password) {
                const mockUser = { id: '2', name: 'Jane Worker', email: data.email, role: 'worker' as const };
                await login('mock_worker_token', mockUser);
            }

            // Check if user should be navigated to biometric setup
            const hasHardware = await LocalAuthentication.hasHardwareAsync();

            if (hasHardware) {
                router.replace('/(auth)/setup-biometrics');
            } else {
                // Fallback: Device doesn't support biometrics, go straight to app
                useAuthStore.setState({ isAuthenticated: true });
                router.replace('/(app)');
            }
        } catch (e) {
            Alert.alert('Login Failed!', 'Invalid credentials. Please try again.');
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1, backgroundColor: Colors.surface }}
        >
            <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingBottom: 32, paddingTop: 64 }}>

                {/* Header Section */}
                <View style={{ alignItems: 'center', marginBottom: 48 }}>
                    <Image
                        source={require('../../assets/images/elithia-logo.png')}
                        style={{ width: 140, height: 60, resizeMode: 'contain', marginBottom: 8 }}
                    />
                    <Text style={{ fontSize: 16, color: Colors.textSecondary, marginTop: 4 }}>Carer Portal</Text>
                </View>

                {/* Welcome Text */}
                <View style={{ marginBottom: 32 }}>
                    <Text style={{ fontSize: 22, fontWeight: '700', color: '#111827', marginBottom: 4 }}>Welcome Back</Text>
                    <Text style={{ fontSize: 14, color: Colors.textSecondary }}>Please sign in to continue your visits.</Text>
                </View>

                {/* Forms */}
                <View style={{ marginBottom: 16 }}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.primaryNavy, marginBottom: 8 }}>Email Address</Text>
                    <Controller
                        control={control}
                        name="email"
                        render={({ field: { onChange, onBlur, value } }) => (
                            <View style={{
                                flexDirection: 'row', alignItems: 'center', height: 48,
                                borderWidth: 1, borderColor: errors.email ? Colors.danger : Colors.border,
                                borderRadius: 12, backgroundColor: Colors.card, paddingHorizontal: 16
                            }}>
                                <Feather name="mail" size={20} color={Colors.textSecondary} style={{ marginRight: 12 }} />
                                <TextInput
                                    style={{ flex: 1, fontSize: 16, color: '#111827' }}
                                    placeholder="name@elithia.care"
                                    placeholderTextColor={Colors.textSecondary}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    onBlur={onBlur}
                                    onChangeText={onChange}
                                    value={value}
                                />
                            </View>
                        )}
                    />
                    {errors.email && <Text style={{ color: Colors.danger, fontSize: 12, marginTop: 4 }}>{errors.email.message}</Text>}
                </View>

                <View style={{ marginBottom: 8 }}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.primaryNavy, marginBottom: 8 }}>Password</Text>
                    <Controller
                        control={control}
                        name="password"
                        render={({ field: { onChange, onBlur, value } }) => (
                            <View style={{
                                flexDirection: 'row', alignItems: 'center', height: 48,
                                borderWidth: 1, borderColor: errors.password ? Colors.danger : Colors.border,
                                borderRadius: 12, backgroundColor: Colors.card, paddingHorizontal: 16
                            }}>
                                <Feather name="lock" size={20} color={Colors.textSecondary} style={{ marginRight: 12 }} />
                                <TextInput
                                    style={{ flex: 1, fontSize: 16, color: '#111827' }}
                                    placeholder="Enter your password"
                                    placeholderTextColor={Colors.textSecondary}
                                    secureTextEntry={!showPassword}
                                    onBlur={onBlur}
                                    onChangeText={onChange}
                                    value={value}
                                />
                                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 4 }}>
                                    <Feather name={showPassword ? "eye" : "eye-off"} size={20} color={Colors.textSecondary} />
                                </TouchableOpacity>
                            </View>
                        )}
                    />
                    {errors.password && <Text style={{ color: Colors.danger, fontSize: 12, marginTop: 4 }}>{errors.password.message}</Text>}
                </View>

                {/* Forgot Password Link */}
                <View style={{ alignItems: 'flex-end', marginBottom: 32 }}>
                    <Link href="/(auth)/forgot-password" asChild>
                        <TouchableOpacity hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <Text style={{ color: Colors.primaryNavy, fontSize: 14, fontWeight: '600' }}>Forgot Password?</Text>
                        </TouchableOpacity>
                    </Link>
                </View>

                {/* Login Button */}
                <TouchableOpacity
                    onPress={handleSubmit(onSubmit)}
                    activeOpacity={0.8}
                    style={{
                        height: 48, backgroundColor: Colors.primaryNavy, borderRadius: 12,
                        flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
                        marginBottom: 32
                    }}
                >
                    <Text style={{ color: 'white', fontSize: 16, fontWeight: '600', marginRight: 8 }}>Login</Text>
                    <Feather name="arrow-right" size={20} color="white" />
                </TouchableOpacity>

                {/* OR Divider */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 32 }}>
                    <View style={{ flex: 1, height: 1, backgroundColor: Colors.border }} />
                    <Text style={{ marginHorizontal: 16, color: Colors.textSecondary, fontSize: 12, fontWeight: '600' }}>OR SIGN IN WITH</Text>
                    <View style={{ flex: 1, height: 1, backgroundColor: Colors.border }} />
                </View>

                {/* Face ID Button */}
                <View style={{ alignItems: 'center', marginBottom: 'auto' }}>
                    <Link href="/(auth)/biometric-prompt" asChild>
                        <TouchableOpacity style={{ alignItems: 'center' }}>
                            <View style={{
                                width: 56, height: 56, backgroundColor: Colors.border, borderRadius: 28,
                                justifyContent: 'center', alignItems: 'center', marginBottom: 8
                            }}>
                                <Feather name="smile" size={24} color={Colors.primaryNavy} />
                            </View>
                            <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.primaryNavy }}>Face ID</Text>
                        </TouchableOpacity>
                    </Link>
                </View>

                {/* Footer */}
                <View style={{ alignItems: 'center', marginTop: 32 }}>
                    <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Version 1.0.0</Text>
                </View>

            </ScrollView>
        </KeyboardAvoidingView>
    );
}
