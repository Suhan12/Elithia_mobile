import { Feather } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as z from 'zod';
import { Colors } from '../../constants/colors';

const forgotPasswordSchema = z.object({
    email: z.string().email({ message: 'Please enter a valid email address' }),
});

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordScreen() {
    const router = useRouter();
    const [isSuccess, setIsSuccess] = useState(false);

    const { control, handleSubmit, formState: { errors } } = useForm<ForgotPasswordFormValues>({
        resolver: zodResolver(forgotPasswordSchema),
        defaultValues: { email: '' },
    });

    const onSubmit = async (data: ForgotPasswordFormValues) => {
        try {
            // Mock POST to /auth/forgot-password
            // await axios.post('/auth/forgot-password', { email: data.email });
            setIsSuccess(true);
        } catch (e) {
            Alert.alert('Error', 'Unable to process request right now.');
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1, backgroundColor: Colors.surface }}
        >
            <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 48 }}>

                {/* Back Button */}
                <TouchableOpacity onPress={() => router.back()} style={{ marginBottom: 32, width: 40, height: 40, justifyContent: 'center' }}>
                    <Feather name="arrow-left" size={24} color={Colors.primaryNavy} />
                </TouchableOpacity>

                {isSuccess ? (
                    <View style={{ alignItems: 'center', marginTop: 48 }}>
                        <View style={{ width: 80, height: 80, backgroundColor: Colors.tealLightBg, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 24 }}>
                            <Feather name="check-circle" size={40} color={Colors.primaryTeal} />
                        </View>
                        <Text style={{ fontSize: 24, fontWeight: '700', color: Colors.primaryNavy, marginBottom: 12 }}>Check your email</Text>
                        <Text style={{ fontSize: 16, color: Colors.textSecondary, textAlign: 'center', marginBottom: 32, lineHeight: 24 }}>
                            We&apos;ve sent a password reset link to your email address. Please check your inbox.
                        </Text>
                        <TouchableOpacity
                            onPress={() => router.replace('/(auth)/login')}
                            style={{ height: 48, width: '100%', backgroundColor: Colors.primaryNavy, borderRadius: 12, justifyContent: 'center', alignItems: 'center' }}
                        >
                            <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>Return to Login</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View>
                        <Text style={{ fontSize: 28, fontWeight: '700', color: Colors.primaryNavy, marginBottom: 8 }}>Reset Password</Text>
                        <Text style={{ fontSize: 14, color: Colors.textSecondary, marginBottom: 32 }}>
                            Enter your email address and we&apos;ll send you instructions to reset your password.
                        </Text>

                        <View style={{ marginBottom: 24 }}>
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

                        <TouchableOpacity
                            onPress={handleSubmit(onSubmit)}
                            activeOpacity={0.8}
                            style={{
                                height: 48, backgroundColor: Colors.primaryNavy, borderRadius: 12,
                                flexDirection: 'row', justifyContent: 'center', alignItems: 'center'
                            }}
                        >
                            <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>Send Reset Link</Text>
                        </TouchableOpacity>
                    </View>
                )}

            </ScrollView>
        </KeyboardAvoidingView>
    );
}
