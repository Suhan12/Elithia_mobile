import React from 'react';
import { View, Text } from 'react-native';

export function SyncStatusBanner() {
    return (
        <View className="bg-mid-teal h-6 w-full items-center justify-center">
            <Text className="text-white text-[12px] font-bold">Sync Active</Text>
        </View>
    );
}
