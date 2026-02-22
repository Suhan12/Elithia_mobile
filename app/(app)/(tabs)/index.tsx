import { Feather, MaterialIcons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Linking, Platform,
    RefreshControl,
    ScrollView,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { Colors } from '../../../constants/colors';
import { useAuthStore } from '../../../stores/authStore';

// ─── Types ──────────────────────────────────────────────────────────────────

type VisitStatus = 'upcoming' | 'active' | 'completed';

interface VisitData {
    id: string;
    clientName: string;
    clientAddress: string;
    serviceType: string;
    scheduledStart: number; // timestamp
    scheduledEnd: number;   // timestamp
    status: VisitStatus;
    entryCode?: string;
    lat?: number;
    lng?: number;
    durationMins: number;
}

// ─── Mock API & Seed Data ────────────────────────────────────────────────────

const buildMockVisits = (): VisitData[] => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const t = (h: number, m = 0) => new Date(today.getFullYear(), today.getMonth(), today.getDate(), h, m).getTime();
    const nowH = now.getHours();

    return [
        {
            id: '1',
            clientName: 'John Doe',
            clientAddress: '892 Oak Avenue, Apt 4B, Melbourne VIC',
            serviceType: 'Medication Assist',
            scheduledStart: t(8, 0),
            scheduledEnd: t(8, 30),
            status: nowH > 9 ? 'completed' : nowH >= 8 ? 'active' : 'upcoming',
            durationMins: 30,
            lat: -37.8136,
            lng: 144.9631,
        },
        {
            id: '2',
            clientName: 'Margaret Thatch',
            clientAddress: '123 Maple Street, Springfield VIC 3171',
            serviceType: 'Personal Care',
            scheduledStart: t(10, 0),
            scheduledEnd: t(11, 30),
            status: nowH > 12 ? 'completed' : nowH >= 10 ? 'active' : 'upcoming',
            entryCode: '4589',
            durationMins: 90,
            lat: -37.8736,
            lng: 145.0631,
        },
        {
            id: '3',
            clientName: 'Robert Chen',
            clientAddress: '45 Elm Court, Richmond VIC 3121',
            serviceType: 'Domestic Assistance',
            scheduledStart: t(13, 0),
            scheduledEnd: t(14, 0),
            status: nowH > 14 ? 'completed' : nowH >= 13 ? 'active' : 'upcoming',
            durationMins: 60,
            lat: -37.8236,
            lng: 145.0031,
        },
        {
            id: '4',
            clientName: 'Patricia Williams',
            clientAddress: '7 Birch Lane, Hawthorn VIC 3122',
            serviceType: 'Social Support',
            scheduledStart: t(15, 30),
            scheduledEnd: t(16, 30),
            status: nowH > 17 ? 'completed' : nowH >= 15 ? 'active' : 'upcoming',
            durationMins: 60,
            lat: -37.8136,
            lng: 145.0331,
        },
    ];
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getGreeting(): string {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
}

function formatTime(ts: number): string {
    return new Date(ts).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function formatDateHeader(date: Date): string {
    return date.toLocaleDateString('en-AU', { weekday: 'long', month: 'long', day: 'numeric' });
}

function durationLabel(startTs: number, endTs: number): string {
    return `${Math.round((endTs - startTs) / 60000)} mins`;
}

function useCountdown(targetTs: number | null) {
    const [secs, setSecs] = useState(() => targetTs ? Math.max(0, Math.floor((targetTs - Date.now()) / 1000)) : 0);
    useEffect(() => {
        if (!targetTs) return;
        const id = setInterval(() => {
            const remaining = Math.max(0, Math.floor((targetTs - Date.now()) / 1000));
            setSecs(remaining);
            if (remaining === 0) clearInterval(id);
        }, 1000);
        return () => clearInterval(id);
    }, [targetTs]);

    if (!targetTs || secs <= 0) return null;
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `Starts in ${h}h ${m}m`;
    if (m > 0) return `Starts in ${m}m ${s}s`;
    return `Starts in ${s}s`;
}

function openMaps(address: string, lat?: number, lng?: number) {
    const encoded = encodeURIComponent(address);
    const url = Platform.OS === 'ios'
        ? `maps://?q=${encoded}${lat ? `&ll=${lat},${lng}` : ''}`
        : `geo:0,0?q=${encoded}`;

    Linking.openURL(url).catch(() => {
        Linking.openURL(`https://maps.google.com/?q=${encoded}`);
    });
}

function getStatusConfig(visit: VisitData, now: number): { label: string; color: string; bg: string } {
    if (visit.status === 'completed') return { label: 'Completed', color: Colors.primaryNavy, bg: '#E3EAF3' };
    if (visit.status === 'active') return { label: 'Active', color: '#fff', bg: Colors.primaryTeal };
    if (now > visit.scheduledStart) return { label: 'Late', color: '#fff', bg: Colors.danger };
    return { label: 'Upcoming', color: Colors.textSecondary, bg: Colors.border };
}

// ─── Components ──────────────────────────────────────────────────────────────

function VisitListCard({ visit, onPress }: { visit: VisitData; onPress: () => void }) {
    const now = Date.now();
    const status = getStatusConfig(visit, now);
    const isLate = visit.status === 'upcoming' && now > visit.scheduledStart;

    return (
        <TouchableOpacity onPress={onPress} activeOpacity={0.85}>
            <View style={{
                flexDirection: 'row', backgroundColor: Colors.card,
                borderRadius: 12, marginBottom: 10, overflow: 'hidden',
                shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2,
            }}>
                {/* Left colour strip */}
                <View style={{
                    width: 4, backgroundColor:
                        visit.status === 'active' ? Colors.primaryTeal :
                            visit.status === 'completed' ? Colors.border :
                                isLate ? Colors.danger : Colors.primaryNavy,
                }} />

                {/* Time column */}
                <View style={{ width: 60, padding: 12, alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, borderRightColor: Colors.border }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.primaryNavy }}>
                        {formatTime(visit.scheduledStart).replace(' ', '\n')}
                    </Text>
                </View>

                {/* Content */}
                <View style={{ flex: 1, padding: 12 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.textPrimary, flex: 1 }} numberOfLines={1}>
                            {visit.clientName}
                        </Text>
                        <View style={{ backgroundColor: status.bg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20, marginLeft: 8 }}>
                            <Text style={{ fontSize: 11, fontWeight: '700', color: status.color }}>{status.label}</Text>
                        </View>
                    </View>
                    <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                        {visit.serviceType} • {durationLabel(visit.scheduledStart, visit.scheduledEnd)}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 4 }}>
                        <Feather name="map-pin" size={11} color={Colors.textSecondary} />
                        <Text style={{ fontSize: 11, color: Colors.textSecondary, flex: 1 }} numberOfLines={1}>
                            {visit.clientAddress}
                        </Text>
                        <TouchableOpacity
                            onPress={() => openMaps(visit.clientAddress, visit.lat, visit.lng)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                            <Feather name="navigation" size={14} color={Colors.primaryTeal} />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </TouchableOpacity>
    );
}

function NextVisitCard({ visit }: { visit: VisitData }) {
    const router = useRouter();
    const countdown = useCountdown(visit.status === 'upcoming' ? visit.scheduledStart : null);

    return (
        <View style={{ marginBottom: 24 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textSecondary, letterSpacing: 1 }}>UP NEXT</Text>
                {countdown && (
                    <View style={{ backgroundColor: '#EEF2FF', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 }}>
                        <Text style={{ fontSize: 12, fontWeight: '600', color: '#4F46E5' }}>{countdown}</Text>
                    </View>
                )}
                {visit.status === 'active' && (
                    <View style={{ backgroundColor: '#DCFCE7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 }}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: '#16A34A' }}>● Active Now</Text>
                    </View>
                )}
            </View>

            <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => router.push(`/visit-brief/${visit.id}` as any)}
            >
                <LinearGradient
                    colors={['#1B3058', '#1B3D6E', '#1E6E78']}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                    style={{ borderRadius: 20, padding: 20 }}
                >
                    {/* Client info */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 12 }}>
                        <View style={{
                            width: 52, height: 52, borderRadius: 26,
                            backgroundColor: 'rgba(255,255,255,0.15)',
                            justifyContent: 'center', alignItems: 'center',
                        }}>
                            <Text style={{ fontSize: 22, fontWeight: '700', color: '#fff' }}>
                                {visit.clientName.charAt(0)}
                            </Text>
                        </View>
                        <View>
                            <Text style={{ fontSize: 20, fontWeight: '800', color: '#fff' }}>{visit.clientName}</Text>
                            <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>
                                {visit.serviceType} • {durationLabel(visit.scheduledStart, visit.scheduledEnd)}
                            </Text>
                        </View>
                    </View>

                    {/* Time row */}
                    <View style={{
                        flexDirection: 'row', alignItems: 'center',
                        backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 10, padding: 12, marginBottom: 12, gap: 10,
                    }}>
                        <Feather name="clock" size={16} color="rgba(255,255,255,0.8)" />
                        <Text style={{ fontSize: 16, fontWeight: '700', color: '#fff' }}>
                            {formatTime(visit.scheduledStart)} – {formatTime(visit.scheduledEnd)}
                        </Text>
                    </View>

                    {/* Address */}
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 4, gap: 8 }}>
                        <Feather name="map-pin" size={14} color="rgba(255,255,255,0.7)" style={{ marginTop: 2 }} />
                        <View>
                            <Text style={{ fontSize: 13, color: '#fff', fontWeight: '500' }} numberOfLines={2}>
                                {visit.clientAddress}
                            </Text>
                            {visit.entryCode && (
                                <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 2 }}>
                                    Entry code: {visit.entryCode}
                                </Text>
                            )}
                        </View>
                    </View>

                    {/* Get Directions button */}
                    <TouchableOpacity
                        onPress={() => openMaps(visit.clientAddress, visit.lat, visit.lng)}
                        activeOpacity={0.8}
                        style={{
                            marginTop: 16, height: 44,
                            backgroundColor: 'rgba(255,255,255,0.12)',
                            borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
                            flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8,
                        }}
                    >
                        <MaterialIcons name="directions" size={18} color="#fff" />
                        <Text style={{ fontSize: 14, fontWeight: '600', color: '#fff' }}>Get Directions</Text>
                    </TouchableOpacity>
                </LinearGradient>
            </TouchableOpacity>
        </View>
    );
}

function CredentialPill({ hasIssue }: { hasIssue: boolean }) {
    const router = useRouter();
    return (
        <TouchableOpacity
            onPress={() => router.push('/profile/credentials' as any)}
            style={{
                flexDirection: 'row', alignItems: 'center', gap: 5,
                backgroundColor: hasIssue ? Colors.dangerLight : Colors.tealLightBg,
                paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, marginTop: 6,
            }}
        >
            <Feather
                name={hasIssue ? 'alert-circle' : 'check-circle'}
                size={13}
                color={hasIssue ? Colors.danger : Colors.primaryTeal}
            />
            <Text style={{ fontSize: 12, fontWeight: '600', color: hasIssue ? Colors.danger : Colors.primaryTeal }}>
                {hasIssue ? 'Action Required' : 'Credentials OK'}
            </Text>
        </TouchableOpacity>
    );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function HomeScreen() {
    const router = useRouter();
    const { user } = useAuthStore();
    const queryClient = useQueryClient();
    const [refreshing, setRefreshing] = useState(false);
    const [unreadCount] = useState(3);
    const [hasCredentialIssue] = useState(false);

    // TanStack Query: fetch visits (uses mock data, replace URL with real endpoint)
    const { data: visits = [], isLoading, refetch } = useQuery<VisitData[]>({
        queryKey: ['visits', 'today'],
        queryFn: async () => {
            // TODO: Replace with real API call when backend is ready:
            // const res = await apiClient.get('/visits/today');
            // return res.data;
            return buildMockVisits();
        },
        staleTime: 5 * 60 * 1000, // 5 min cache
    });

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await queryClient.invalidateQueries({ queryKey: ['visits', 'today'] });
        await refetch();
        setRefreshing(false);
    }, [queryClient, refetch]);

    // Find next upcoming or active visit
    const sortedVisits = [...visits].sort((a, b) => a.scheduledStart - b.scheduledStart);
    const nextVisit = sortedVisits.find(v => v.status === 'active') ?? sortedVisits.find(v => v.status === 'upcoming');

    const getVisitRoute = (visit: VisitData): Parameters<typeof router.push>[0] => {
        if (visit.status === 'active') return `/visit/${visit.id}` as any;
        if (visit.status === 'completed') return `/visit-summary/${visit.id}` as any;
        return `/visit-brief/${visit.id}` as any;
    };

    const todoCount = visits.filter(v => v.status !== 'completed').length;
    const completedCount = visits.filter(v => v.status === 'completed').length;

    return (
        <View style={{ flex: 1, backgroundColor: Colors.surface }}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primaryNavy} />}
                contentContainerStyle={{ paddingBottom: 40 }}
            >
                {/* ── HEADER ─────────────────────────────────────────── */}
                <LinearGradient
                    colors={['#1B3058', '#1B3D6E']}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                    style={{ paddingTop: 56, paddingHorizontal: 20, paddingBottom: 28 }}
                >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <View>
                            <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.65)', fontWeight: '500' }}>
                                {formatDateHeader(new Date())}
                            </Text>
                            <Text style={{ fontSize: 24, fontWeight: '800', color: '#fff', marginTop: 2 }}>
                                {getGreeting()},{'\n'}{user?.name?.split(' ')[0] ?? 'Worker'} 👋
                            </Text>
                            <CredentialPill hasIssue={hasCredentialIssue} />
                        </View>
                        <TouchableOpacity
                            onPress={() => router.push('/notifications' as any)}
                            style={{ position: 'relative', padding: 8 }}
                        >
                            <Feather name="bell" size={24} color="#fff" />
                            {unreadCount > 0 && (
                                <View style={{
                                    position: 'absolute', top: 4, right: 4,
                                    backgroundColor: Colors.danger, width: 18, height: 18,
                                    borderRadius: 9, justifyContent: 'center', alignItems: 'center',
                                    borderWidth: 1.5, borderColor: Colors.primaryNavy
                                }}>
                                    <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>
                                        {unreadCount > 9 ? '9+' : unreadCount}
                                    </Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    </View>

                    {/* Stats row */}
                    <View style={{
                        flexDirection: 'row', gap: 10, marginTop: 20,
                        backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: 14,
                    }}>
                        {[
                            { label: 'Total', value: visits.length, icon: 'calendar' },
                            { label: 'Remaining', value: todoCount, icon: 'clock' },
                            { label: 'Done', value: completedCount, icon: 'check-circle' },
                        ].map((stat, i) => (
                            <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                                <Feather name={stat.icon as any} size={16} color={Colors.primaryTeal} />
                                <Text style={{ fontSize: 22, fontWeight: '800', color: '#fff', marginTop: 4 }}>{stat.value}</Text>
                                <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', fontWeight: '500' }}>{stat.label}</Text>
                            </View>
                        ))}
                    </View>
                </LinearGradient>

                <View style={{ paddingHorizontal: 16, paddingTop: 20 }}>
                    {isLoading ? (
                        <ActivityIndicator color={Colors.primaryNavy} style={{ marginVertical: 40 }} />
                    ) : (
                        <>
                            {/* ── NEXT VISIT CARD ───────────────────────────────── */}
                            {nextVisit ? (
                                <NextVisitCard visit={nextVisit} />
                            ) : (
                                visits.length > 0 && (
                                    <View style={{
                                        backgroundColor: Colors.tealLightBg, borderRadius: 16,
                                        padding: 20, alignItems: 'center', marginBottom: 24,
                                    }}>
                                        <Feather name="check-circle" size={32} color={Colors.primaryTeal} />
                                        <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.primaryNavy, marginTop: 10 }}>
                                            All visits complete!
                                        </Text>
                                        <Text style={{ fontSize: 13, color: Colors.textSecondary, marginTop: 4 }}>
                                            Great work today.
                                        </Text>
                                    </View>
                                )
                            )}

                            {/* ── TODAY'S SCHEDULE ──────────────────────────────── */}
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                                <Text style={{ fontSize: 18, fontWeight: '800', color: Colors.textPrimary }}>Today&apos;s Schedule</Text>
                                <TouchableOpacity onPress={() => router.push('/schedule' as any)}>
                                    <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.primaryTeal }}>See Calendar</Text>
                                </TouchableOpacity>
                            </View>

                            {visits.length === 0 ? (
                                /* ── EMPTY STATE ──────────────────────────────────── */
                                <View style={{ alignItems: 'center', paddingVertical: 60 }}>
                                    <View style={{
                                        width: 80, height: 80, borderRadius: 40,
                                        backgroundColor: Colors.border,
                                        justifyContent: 'center', alignItems: 'center', marginBottom: 16,
                                    }}>
                                        <Feather name="calendar" size={36} color={Colors.textSecondary} />
                                    </View>
                                    <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.textPrimary }}>
                                        No visits today
                                    </Text>
                                    <Text style={{ fontSize: 14, color: Colors.textSecondary, marginTop: 6, textAlign: 'center', paddingHorizontal: 40 }}>
                                        No visits are scheduled for today. Enjoy your day!
                                    </Text>
                                </View>
                            ) : (
                                sortedVisits.map((visit) => (
                                    <VisitListCard
                                        key={visit.id}
                                        visit={visit}
                                        onPress={() => router.push(getVisitRoute(visit))}
                                    />
                                ))
                            )}
                        </>
                    )}
                </View>
            </ScrollView>
        </View>
    );
}
