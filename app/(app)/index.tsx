import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Image, Linking, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../constants/colors';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { useAuthStore } from '../../stores/authStore';
import { useRouter } from 'expo-router';
import { observeVisitsForToday } from '../../db';
import Visit from '../../db/models/Visit';
import withObservables from '@nozbe/with-observables';
import { format, isPast, isFuture, differenceInMinutes, isToday } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { syncTodayVisits } from '../../utils/sync';

interface HomeScreenProps {
    visits: Visit[];
}

function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
}

function formatDuration(start: number, end: number) {
    const diff = differenceInMinutes(end, start);
    return `${diff} mins`;
}

function StatusPill({ visit }: { visit: Visit }) {
    if (visit.status === 'completed') {
        return (
            <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: Colors.primaryTeal, backgroundColor: Colors.tealLightBg }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.primaryTeal }}>Completed</Text>
            </View>
        );
    }
    if (visit.status === 'active') {
        return (
            <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, backgroundColor: Colors.primaryTeal }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: 'white' }}>Active</Text>
            </View>
        );
    }

    // Check if it's late (upcoming but the start time has passed)
    if (visit.status === 'upcoming' && isPast(visit.scheduledStart)) {
        return (
            <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, backgroundColor: Colors.dangerLight, borderWidth: 1, borderColor: Colors.danger }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.danger }}>Late</Text>
            </View>
        );
    }
    return null;
}

const HomeScreen = ({ visits }: HomeScreenProps) => {
    const { user } = useAuthStore();
    const router = useRouter();

    const [refreshing, setRefreshing] = useState(false);

    // TanStack Query to fetch fresh data when online
    const { refetch, isFetching } = useQuery({
        queryKey: ['visits', 'today'],
        queryFn: syncTodayVisits,
        staleTime: 1000 * 60 * 5, // 5 minutes
    });

    const onRefresh = async () => {
        setRefreshing(true);
        await refetch();
        setRefreshing(false);
    };

    const upcomingVisits = visits.filter(v => v.status === 'upcoming');
    const nextVisit = upcomingVisits.length > 0 ? upcomingVisits[0] : null;

    const navToVisit = (visit: Visit) => {
        if (visit.status === 'completed') router.push(`/visit-summary/${visit.id}` as any);
        else if (visit.status === 'active') router.push(`/visit/${visit.id}` as any);
        else router.push(`/visit-brief/${visit.id}` as any);
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: Colors.surface }} edges={['top']}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 100 }}
                refreshControl={
                    <RefreshControl refreshing={refreshing || isFetching} onRefresh={onRefresh} tintColor={Colors.primaryNavy} />
                }
            >
                {/* Header */}
                <View style={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 24, backgroundColor: Colors.card }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.textSecondary, marginBottom: 4 }}>
                                {format(new Date(), 'EEEE, MMM d')}
                            </Text>
                            <Text style={{ fontSize: 24, fontWeight: '700', color: Colors.primaryNavy, marginBottom: 12 }}>
                                {getGreeting()}, {user?.name?.split(' ')[0] || 'Worker'}
                            </Text>
                            <TouchableOpacity
                                onPress={() => router.push('/profile')}
                                style={{
                                    alignSelf: 'flex-start',
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    backgroundColor: Colors.tealLightBg,
                                    paddingHorizontal: 10,
                                    paddingVertical: 6,
                                    borderRadius: 12,
                                    borderWidth: 1,
                                    borderColor: Colors.primaryTeal
                                }}
                            >
                                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primaryTeal, marginRight: 6 }} />
                                <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.primaryTeal }}>Credentials OK</Text>
                            </TouchableOpacity>
                        </View>
                        <TouchableOpacity style={{ padding: 8, position: 'relative', marginTop: 8 }}>
                            <Feather name="bell" size={24} color={Colors.primaryNavy} />
                            <View style={{
                                position: 'absolute', top: 8, right: 8, width: 10, height: 10,
                                backgroundColor: Colors.danger, borderRadius: 5, borderWidth: 2, borderColor: Colors.card
                            }} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Next Visit Card */}
                {nextVisit && (
                    <View style={{ paddingHorizontal: 24, marginTop: 24 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                            <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textSecondary, letterSpacing: 1, textTransform: 'uppercase' }}>
                                UP NEXT
                            </Text>
                            <View style={{ backgroundColor: '#E2E8F0', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 }}>
                                <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.primaryNavy }}>
                                    Starts in {differenceInMinutes(nextVisit.scheduledStart, new Date())} mins
                                </Text>
                            </View>
                        </View>

                        <TouchableOpacity
                            activeOpacity={0.9}
                            onPress={() => navToVisit(nextVisit)}
                            style={{
                                backgroundColor: Colors.primaryNavy,
                                borderRadius: 16,
                                padding: 20,
                                shadowColor: Colors.primaryNavy,
                                shadowOffset: { width: 0, height: 8 },
                                shadowOpacity: 0.2,
                                shadowRadius: 12,
                                elevation: 8,
                            }}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
                                <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
                                    <Feather name="user" size={24} color={Colors.textSecondary} />
                                </View>
                                <View>
                                    <Text style={{ fontSize: 22, fontWeight: '700', color: 'white', marginBottom: 4 }}>{nextVisit.clientName}</Text>
                                    <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
                                        {nextVisit.serviceType} • {formatDuration(nextVisit.scheduledStart, nextVisit.scheduledEnd)}
                                    </Text>
                                </View>
                            </View>

                            <View style={{ backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                                <Feather name="clock" size={20} color="white" style={{ marginRight: 12 }} />
                                <Text style={{ fontSize: 16, fontWeight: '700', color: 'white' }}>
                                    {format(nextVisit.scheduledStart, 'h:mm a')} - {format(nextVisit.scheduledEnd, 'h:mm a')}
                                </Text>
                            </View>

                            <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 24 }}>
                                <View style={{ width: 20, alignItems: 'center', marginRight: 12, marginTop: 2 }}>
                                    <FontAwesome5 name="map-marker-alt" size={16} color="white" />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 14, color: 'white', lineHeight: 20, marginBottom: 4 }}>
                                        {nextVisit.clientAddress}
                                    </Text>
                                    <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                                        Entry code: 4589
                                    </Text>
                                </View>
                            </View>

                            <TouchableOpacity
                                onPress={() => Linking.openURL(`maps://app?daddr=${encodeURIComponent(nextVisit.clientAddress || '')}`)}
                                style={{
                                    backgroundColor: 'rgba(255,255,255,0.15)',
                                    borderRadius: 12,
                                    paddingVertical: 14,
                                    flexDirection: 'row',
                                    justifyContent: 'center',
                                    alignItems: 'center'
                                }}
                            >
                                <FontAwesome5 name="directions" size={16} color="white" style={{ marginRight: 8 }} />
                                <Text style={{ fontSize: 16, fontWeight: '600', color: 'white' }}>Get Directions</Text>
                            </TouchableOpacity>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Today's Schedule */}
                <View style={{ paddingHorizontal: 24, marginTop: 40 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827' }}>
                            Today's Schedule
                        </Text>
                        <TouchableOpacity>
                            <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.primaryNavy }}>See Calendar</Text>
                        </TouchableOpacity>
                    </View>

                    {visits.length === 0 ? (
                        <View style={{ alignItems: 'center', padding: 32, backgroundColor: Colors.card, borderRadius: 16, borderWidth: 1, borderColor: Colors.border }}>
                            <Feather name="calendar" size={48} color={Colors.border} style={{ marginBottom: 16 }} />
                            <Text style={{ fontSize: 16, fontWeight: '600', color: Colors.primaryNavy, marginBottom: 8 }}>No visits today</Text>
                            <Text style={{ fontSize: 14, color: Colors.textSecondary, textAlign: 'center' }}>Enjoy your day off! Pull to refresh if you think this is a mistake.</Text>
                        </View>
                    ) : (
                        visits.map((visit, index) => (
                            <TouchableOpacity
                                key={visit.id}
                                activeOpacity={0.7}
                                onPress={() => navToVisit(visit)}
                                style={{
                                    flexDirection: 'row',
                                    backgroundColor: Colors.card,
                                    borderRadius: 16,
                                    marginBottom: 12,
                                    borderWidth: 1,
                                    borderColor: Colors.border,
                                    overflow: 'hidden'
                                }}
                            >
                                {/* Left strip indicator */}
                                <View style={{ width: 6, backgroundColor: visit.status === 'completed' ? Colors.primaryTeal : Colors.primaryNavy }} />

                                <View style={{ padding: 16, flexDirection: 'row', flex: 1 }}>
                                    {/* Time Column */}
                                    <View style={{ width: 60, alignItems: 'center', marginRight: 16, justifyContent: 'center' }}>
                                        <Text style={{ fontSize: 16, fontWeight: '600', color: Colors.primaryNavy }}>
                                            {format(visit.scheduledStart, 'hh:mm')}
                                        </Text>
                                        <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary }}>
                                            {format(visit.scheduledStart, 'a')}
                                        </Text>
                                    </View>

                                    {/* Divider */}
                                    <View style={{ width: 1, backgroundColor: Colors.border, marginRight: 16 }} />

                                    {/* Content */}
                                    <View style={{ flex: 1 }}>
                                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                                            <Text style={{ fontSize: 16, fontWeight: '700', color: '#111827', flex: 1, marginRight: 8 }}>
                                                {visit.clientName}
                                            </Text>
                                            <StatusPill visit={visit} />
                                        </View>

                                        <Text style={{ fontSize: 14, color: Colors.textSecondary, marginBottom: 8 }}>
                                            {visit.serviceType} • {formatDuration(visit.scheduledStart, visit.scheduledEnd)}
                                        </Text>

                                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                            <Feather name="map-pin" size={12} color={Colors.textSecondary} style={{ marginRight: 6 }} />
                                            <Text style={{ fontSize: 12, color: Colors.textSecondary }} numberOfLines={1}>
                                                {visit.clientAddress}
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                            </TouchableOpacity>
                        ))
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

// Wrap the component with WatermelonDB observables
const enhance = withObservables([], () => ({
    visits: observeVisitsForToday()
}));

const EnhancedHomeScreen = enhance(HomeScreen);

export default function Page() {
    return <EnhancedHomeScreen />;
}
