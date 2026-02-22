import React from 'react';
import { View, Text } from 'react-native';
import { Colors } from '../../../constants/colors';

export default function MessagesScreen() {
    return (
        <View style={{ flex: 1, backgroundColor: Colors.surface, padding: 16, justifyContent: 'center', alignItems: 'center' }}>
            <Text style={{ fontSize: 16, color: Colors.textSecondary }}>Messages list will appear here.</Text>
        </View>
    );
}
