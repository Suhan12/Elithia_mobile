import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../../../constants/colors';

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_SCHEDULE = [
    { id: '1', client: 'John Doe', time: '09:00 AM - 10:00 AM', type: 'Medication Assist', status: 'completed' },
    { id: '2', client: 'Margaret Thatch', time: '10:30 AM - 12:30 PM', type: 'Personal Care', status: 'active' },
    { id: '3', client: 'Robert Chen', time: '01:00 PM - 02:00 PM', type: 'Domestic Assistance', status: 'upcoming' },
    { id: '4', client: 'Patricia Williams', time: '02:30 PM - 04:30 PM', type: 'Social Support', status: 'upcoming' },
];

export default function ScheduleScreen() {
    const router = useRouter();
    const [selectedDate, setSelectedDate] = useState(new Date().getDate());

    // Generate upcoming dates for the week banner
    const today = new Date();
    const dates = Array.from({ length: 7 }).map((_, i) => {
        const d = new Date();
        d.setDate(today.getDate() + i);
        return {
            day: d.toLocaleDateString('en-US', { weekday: 'short' }),
            date: d.getDate(),
            isToday: i === 0,
        };
    });

    const handleVisitPress = (visit: any) => {
        if (visit.status === 'completed') {
            router.push(`/visit-summary/${visit.id}` as any);
        } else if (visit.status === 'active') {
            router.push(`/visit/${visit.id}` as any);
        } else {
            router.push(`/visit-brief/${visit.id}` as any);
        }
    };

    return (
        <View style={{ flex: 1, backgroundColor: Colors.surface }}>
            {/* ── HEADER ────────────────────────────────────────────── */}
            <View style={{
                backgroundColor: Colors.primaryNavy, paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20,
            }}>
                <Text style={{ fontSize: 24, fontWeight: '800', color: '#fff' }}>Schedule</Text>
                <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 4 }}>
                    {today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </Text>

                {/* Date Strip */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, marginTop: 20 }}>
                    {dates.map((item, idx) => {
                        const isSelected = item.date === selectedDate;
                        return (
                            <TouchableOpacity
                                key={idx}
                                onPress={() => setSelectedDate(item.date)}
                                style={{
                                    width: 48, height: 64, borderRadius: 12,
                                    backgroundColor: isSelected ? Colors.primaryTeal : 'rgba(255,255,255,0.1)',
                                    justifyContent: 'center', alignItems: 'center',
                                }}
                            >
                                <Text style={{ fontSize: 12, color: isSelected ? '#fff' : 'rgba(255,255,255,0.7)', fontWeight: '600' }}>
                                    {item.day}
                                </Text>
                                <Text style={{ fontSize: 18, color: '#fff', fontWeight: '800', marginTop: 4 }}>
                                    {item.date}
                                </Text>
                                {item.isToday && !isSelected && (
                                    <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: Colors.primaryTeal, marginTop: 4 }} />
                                )}
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            </View>

            {/* ── TIMELINE BODY ───────────────────────────────────────── */}
            <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
                {MOCK_SCHEDULE.map((visit, index) => {
                    const isLast = index === MOCK_SCHEDULE.length - 1;
                    const isActive = visit.status === 'active';
                    const isCompleted = visit.status === 'completed';

                    let statusColor = Colors.border;
                    if (isCompleted) statusColor = Colors.primaryTeal;
                    if (isActive) statusColor = Colors.warning;

                    return (
                        <View key={visit.id} style={{ flexDirection: 'row', minHeight: 90 }}>
                            {/* Timeline Column */}
                            <View style={{ width: 40, alignItems: 'center' }}>
                                <View style={{
                                    width: 14, height: 14, borderRadius: 7,
                                    backgroundColor: statusColor,
                                    borderWidth: 3, borderColor: Colors.surface,
                                    zIndex: 10, marginTop: 8
                                }} />
                                {!isLast && (
                                    <View style={{ width: 2, flex: 1, backgroundColor: Colors.border, marginTop: -4, marginBottom: -8 }} />
                                )}
                            </View>

                            {/* Card Column */}
                            <TouchableOpacity
                                onPress={() => handleVisitPress(visit)}
                                activeOpacity={0.8}
                                style={{
                                    flex: 1, backgroundColor: isActive ? Colors.warningLight : Colors.card,
                                    borderRadius: 14, padding: 16, marginBottom: 20,
                                    borderWidth: 1, borderColor: isActive ? Colors.warning : Colors.border,
                                    elevation: isActive ? 2 : 0, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4,
                                }}
                            >
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <View>
                                        <Text style={{ fontSize: 13, color: Colors.textSecondary, fontWeight: '600', marginBottom: 4 }}>
                                            {visit.time}
                                        </Text>
                                        <Text style={{ fontSize: 16, fontWeight: '800', color: Colors.primaryNavy }}>
                                            {visit.client}
                                        </Text>
                                        <Text style={{ fontSize: 13, color: Colors.textSecondary, marginTop: 2 }}>
                                            {visit.type}
                                        </Text>
                                    </View>
                                    {isCompleted && <Feather name="check-circle" size={20} color={Colors.primaryTeal} />}
                                    {isActive && <Text style={{ fontSize: 11, fontWeight: '800', color: Colors.warning, backgroundColor: '#fff', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, overflow: 'hidden' }}>NOW</Text>}
                                </View>
                            </TouchableOpacity>
                        </View>
                    );
                })}
            </ScrollView>
        </View>
    );
}
