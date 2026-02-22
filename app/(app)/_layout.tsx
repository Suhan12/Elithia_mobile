import React from 'react';
import { Tabs, Redirect } from 'expo-router';
import { Colors } from '../../constants/colors';
import { useAuthStore } from '../../stores/authStore';
import { View, Text } from 'react-native';

function TabBarIcon({ name, color }: { name: string; color: string }) {
    // Using Text as placeholder for icons to avoid adding vector-icons dependency directly if not requested
    // Alternatively we could use @expo/vector-icons
    return <Text style={{ color, fontSize: 20 }}>{name}</Text>;
}

export default function AppLayout() {
    const { isAuthenticated } = useAuthStore();

    if (!isAuthenticated) {
        return <Redirect href="/(auth)/login" />;
    }

    return (
        <Tabs
            screenOptions={{
                tabBarActiveTintColor: Colors.primaryNavy,
                tabBarInactiveTintColor: Colors.textSecondary,
                tabBarStyle: {
                    backgroundColor: Colors.card,
                    borderTopWidth: 1,
                    borderTopColor: Colors.border,
                    height: 60,
                    paddingBottom: 8,
                    paddingTop: 8,
                },
                headerStyle: {
                    backgroundColor: Colors.primaryNavy,
                },
                headerTintColor: Colors.card,
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Home',
                    tabBarIcon: ({ color }) => <TabBarIcon name="🏠" color={color} />,
                }}
            />
            <Tabs.Screen
                name="messages"
                options={{
                    title: 'Messages',
                    tabBarIcon: ({ color }) => <TabBarIcon name="💬" color={color} />,
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: 'Profile',
                    tabBarIcon: ({ color }) => <TabBarIcon name="👤" color={color} />,
                }}
            />
        </Tabs>
    );
}
