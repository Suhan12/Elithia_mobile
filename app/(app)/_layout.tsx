import { Redirect, Stack } from 'expo-router';
import React from 'react';
import { useAuthStore } from '../../stores/authStore';

export default function AppLayout() {
    const { isAuthenticated } = useAuthStore();

    if (!isAuthenticated) {
        return <Redirect href="/(auth)/login" />;
    }

    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            {/* Modal presentations for the visit flow */}
            <Stack.Screen
                name="visit-brief/[visitId]"
                options={{ presentation: 'modal' }}
            />
            <Stack.Screen
                name="visit/[visitId]"
                options={{ presentation: 'fullScreenModal', gestureEnabled: false }}
            />
            <Stack.Screen
                name="visit-summary/[visitId]"
                options={{ presentation: 'fullScreenModal', gestureEnabled: false }}
            />
            <Stack.Screen
                name="report-incident/[visitId]"
                options={{ presentation: 'modal' }}
            />
        </Stack>
    );
}
