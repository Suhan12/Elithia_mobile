import { Feather, MaterialIcons } from '@expo/vector-icons';
import NetInfo from '@react-native-community/netinfo';
import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert, Animated,
    Linking,
    Platform,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Colors } from '../../../constants/colors';
import { checkInVisit, getVisitById } from '../../../db';
import { api } from '../../../services/api';

// ─── Types ───────────────────────────────────────────────────────────────────

interface RiskFlag { label: string; icon: string }
interface DueObservation { task: string; category: string; durationMins: number }
interface MedChange { name: string; change: string }

interface VisitBrief {
    summary: string;
    generatedAgo: string;
    riskFlags: RiskFlag[];
    outstandingObservations: DueObservation[];
    medicationChanges: MedChange[];
}

interface LocalVisit {
    id: string;
    clientName: string;
    clientAddress: string;
    serviceType: string;
    scheduledStart: number;
    scheduledEnd: number;
    status: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_BRIEF: VisitBrief = {
    summary: 'Client reported feeling dizzy yesterday afternoon. Night shift noted she slept well but is moving slower than usual today. Please monitor hydration levels and assist with fluid intake during the visit. Ensure all mobility aids are accessible.',
    generatedAgo: 'Generated 20 mins ago',
    riskFlags: [
        { label: 'Fall Risk', icon: 'walking' },
        { label: 'Diabetes', icon: 'tint' },
        { label: 'Solo Visit Only', icon: 'user' },
    ],
    outstandingObservations: [
        { task: 'Shower assistance', category: 'Personal Care', durationMins: 30 },
        { task: 'Meal preparation (Lunch)', category: 'Nutrition', durationMins: 45 },
        { task: 'Wound dressing change', category: 'Clinical Care', durationMins: 15 },
    ],
    medicationChanges: [
        { name: 'Metformin 500mg', change: 'Dose increased from 1x to 2x daily' },
    ],
};

const MOCK_VISITS: Record<string, LocalVisit> = {
    '1': { id: '1', clientName: 'John Doe', clientAddress: '892 Oak Avenue, Apt 4B', serviceType: 'Medication Assist', scheduledStart: Date.now() + 900000, scheduledEnd: Date.now() + 3600000, status: 'upcoming' },
    '2': { id: '2', clientName: 'Margaret Thatch', clientAddress: '123 Maple Street, Springfield', serviceType: 'Personal Care', scheduledStart: Date.now() + 1800000, scheduledEnd: Date.now() + 7200000, status: 'upcoming' },
    '3': { id: '3', clientName: 'Robert Chen', clientAddress: '45 Elm Court, Richmond', serviceType: 'Domestic Assistance', scheduledStart: Date.now() + 3600000, scheduledEnd: Date.now() + 7200000, status: 'upcoming' },
    '4': { id: '4', clientName: 'Patricia Williams', clientAddress: '7 Birch Lane, Hawthorn', serviceType: 'Social Support', scheduledStart: Date.now() + 7200000, scheduledEnd: Date.now() + 10800000, status: 'upcoming' },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(ts: number) {
    return new Date(ts).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit', hour12: true });
}

// ─── Skeleton Loader ──────────────────────────────────────────────────────────

function SkeletonBlock({ width = '100%', height = 16, style = {} }: { width?: any; height?: number; style?: any }) {
    const pulse = useRef(new Animated.Value(0.4)).current;
    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulse, { toValue: 1, duration: 800, useNativeDriver: true }),
                Animated.timing(pulse, { toValue: 0.4, duration: 800, useNativeDriver: true }),
            ])
        ).start();
    }, [pulse]);

    return (
        <Animated.View
            style={[{ width, height, backgroundColor: Colors.border, borderRadius: 6, opacity: pulse }, style]}
        />
    );
}

function BriefSkeleton() {
    return (
        <View style={{ padding: 16, gap: 16 }}>
            <SkeletonBlock height={120} />
            <SkeletonBlock height={24} width="50%" />
            <View style={{ flexDirection: 'row', gap: 8 }}>
                <SkeletonBlock height={32} width={90} />
                <SkeletonBlock height={32} width={80} />
                <SkeletonBlock height={32} width={110} />
            </View>
            <SkeletonBlock height={24} width="60%" />
            <SkeletonBlock height={80} />
            <SkeletonBlock height={24} width="55%" />
            <SkeletonBlock height={60} />
        </View>
    );
}

// ─── Section Components ───────────────────────────────────────────────────────

function SectionHeader({ icon, label, iconName, color = Colors.primaryTeal }:
    { icon?: string; label: string; iconName?: any; color?: string }) {
    return (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            {iconName && <Feather name={iconName} size={18} color={color} />}
            {icon && <Text style={{ fontSize: 16 }}>{icon}</Text>}
            <Text style={{ fontSize: 17, fontWeight: '700', color }}>{label}</Text>
        </View>
    );
}

function AISummaryCard({ brief }: { brief: VisitBrief }) {
    return (
        <View style={{
            backgroundColor: Colors.card, borderRadius: 14,
            shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2,
            marginBottom: 20, overflow: 'hidden',
        }}>
            {/* Header row */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                <Feather name="zap" size={18} color={Colors.primaryTeal} />
                <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.primaryTeal }}>AI Visit Summary</Text>
            </View>
            {/* Body with left teal border */}
            <View style={{ flexDirection: 'row' }}>
                <View style={{ width: 4, backgroundColor: Colors.primaryTeal, borderRadius: 4, margin: 14, marginRight: 0 }} />
                <View style={{ flex: 1, padding: 14 }}>
                    <Text style={{ fontSize: 14, color: Colors.textPrimary, lineHeight: 22 }}>
                        {brief.summary}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 12 }}>
                        <Feather name="clock" size={12} color={Colors.textSecondary} />
                        <Text style={{ fontSize: 12, color: Colors.textSecondary }}>{brief.generatedAgo}</Text>
                        <Text style={{ fontSize: 12, color: Colors.textSecondary }}>• From last 3 visit notes</Text>
                    </View>
                </View>
            </View>
        </View>
    );
}

function RiskFlagsSection({ flags }: { flags: RiskFlag[] }) {
    return (
        <View style={{ backgroundColor: Colors.card, borderRadius: 14, padding: 16, marginBottom: 20, elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Text style={{ fontSize: 16 }}>⚠️</Text>
                <Text style={{ fontSize: 17, fontWeight: '700', color: Colors.danger }}>Risk Flags</Text>
            </View>
            {flags.length === 0 ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Feather name="check-circle" size={16} color={Colors.primaryTeal} />
                    <Text style={{ color: Colors.primaryTeal, fontWeight: '600', fontSize: 14 }}>No active risk flags</Text>
                </View>
            ) : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    {flags.map((flag, i) => (
                        <View key={i} style={{
                            flexDirection: 'row', alignItems: 'center', gap: 6,
                            backgroundColor: Colors.danger, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 30,
                        }}>
                            <Feather name="alert-circle" size={13} color="#fff" />
                            <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>{flag.label}</Text>
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
}

function DueAtVisitSection({ observations }: { observations: DueObservation[] }) {
    return (
        <View style={{ backgroundColor: Colors.card, borderRadius: 14, overflow: 'hidden', marginBottom: 20, elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } }}>
            <View style={{ padding: 16, paddingBottom: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <MaterialIcons name="check-box" size={20} color={Colors.primaryTeal} />
                    <Text style={{ fontSize: 17, fontWeight: '700', color: Colors.primaryTeal }}>What&apos;s Due Today</Text>
                </View>
            </View>
            {observations.map((obs, i) => (
                <View key={i} style={{
                    flexDirection: 'row', alignItems: 'center', gap: 14,
                    paddingHorizontal: 16, paddingVertical: 14,
                    borderTopWidth: 1, borderTopColor: Colors.border,
                }}>
                    <View style={{
                        width: 22, height: 22, borderRadius: 11,
                        borderWidth: 2, borderColor: Colors.border,
                    }} />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>{obs.task}</Text>
                        <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 1 }}>
                            {obs.category} • {obs.durationMins} mins
                        </Text>
                    </View>
                </View>
            ))}
        </View>
    );
}

function MedicationChangesSection({ changes }: { changes: MedChange[] }) {
    if (changes.length === 0) return null;
    return (
        <View style={{
            backgroundColor: Colors.warningLight, borderRadius: 14, padding: 16, marginBottom: 20,
            borderWidth: 1, borderColor: Colors.warning + '40',
        }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Text style={{ fontSize: 16 }}>💊</Text>
                <Text style={{ fontSize: 17, fontWeight: '700', color: Colors.warning }}>Medication Changes</Text>
            </View>
            {changes.map((med, i) => (
                <View key={i} style={{
                    backgroundColor: '#fff', borderRadius: 10, padding: 12, marginBottom: 8,
                    borderLeftWidth: 3, borderLeftColor: Colors.warning,
                }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>{med.name}</Text>
                    <Text style={{ fontSize: 13, color: Colors.textSecondary, marginTop: 3 }}>{med.change}</Text>
                </View>
            ))}
        </View>
    );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function VisitBriefScreen() {
    const { visitId } = useLocalSearchParams<{ visitId: string }>();
    const router = useRouter();
    const scrollRef = useRef<ScrollView>(null);
    const [contentHeight, setContentHeight] = useState(0);
    const [scrollY, setScrollY] = useState(0);
    const [viewHeight, setViewHeight] = useState(0);
    const [startingVisit, setStartingVisit] = useState(false);
    const [isOffline, setIsOffline] = useState(false);

    // Check network status
    useEffect(() => {
        const unsub = NetInfo.addEventListener(state => {
            setIsOffline(!state.isConnected);
        });
        return unsub;
    }, []);

    // Load visit details (from WatermelonDB or mock)
    const [localVisit, setLocalVisit] = useState<LocalVisit | null>(null);
    useEffect(() => {
        const load = async () => {
            if (!visitId) return;
            try {
                const dbVisit = await getVisitById(visitId);
                if (dbVisit) {
                    setLocalVisit({
                        id: dbVisit.id,
                        clientName: dbVisit.clientName,
                        clientAddress: dbVisit.clientAddress ?? '',
                        serviceType: dbVisit.serviceType,
                        scheduledStart: dbVisit.scheduledStart,
                        scheduledEnd: dbVisit.scheduledEnd,
                        status: dbVisit.status,
                    });
                    return;
                }
            } catch { /* db unavailable */ }
            // Fallback to mock data
            setLocalVisit(MOCK_VISITS[visitId] ?? MOCK_VISITS['2']);
        };
        load();
    }, [visitId]);

    // TanStack Query: fetch visit brief
    const { data: brief, isLoading, isError } = useQuery<VisitBrief>({
        queryKey: ['visit-brief', visitId],
        queryFn: async () => {
            if (isOffline) throw new Error('offline');
            try {
                const res = await api.get(`/visits/${visitId}/brief`);
                return res.data;
            } catch {
                // Fallback to mock data (remove when real API is ready)
                return MOCK_BRIEF;
            }
        },
        enabled: !!visitId,
        staleTime: 5 * 60 * 1000,
        retry: 1,
    });

    // Scroll tracking — activate button when within 100px of bottom
    const distanceFromBottom = contentHeight - (scrollY + viewHeight);
    const briefIsRead = distanceFromBottom < 100 || (contentHeight > 0 && contentHeight <= viewHeight);

    const handleStartVisit = useCallback(async () => {
        if (!briefIsRead || startingVisit) return;
        setStartingVisit(true);

        try {
            // Request location permission
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Location Required', 'Location permission is required to start a visit. Please enable it in settings.', [
                    { text: 'Settings', onPress: () => Linking.openSettings() },
                    { text: 'Cancel', style: 'cancel' },
                ]);
                setStartingVisit(false);
                return;
            }

            // Get GPS coordinates
            const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
            const { latitude, longitude } = location.coords;

            try {
                if (visitId) {
                    await checkInVisit(visitId, latitude, longitude);
                }
            } catch {
                // Continue even if DB unavailable
            }

            if (isOffline) {
                Alert.alert('Queued Offline', 'Check-in saved. Will sync when you\'re back online.', [
                    { text: 'OK', onPress: () => router.replace(`/visit/${visitId}` as any) },
                ]);
            } else {
                router.replace(`/visit/${visitId}` as any);
            }
        } catch (e: any) {
            Alert.alert('Error', e?.message ?? 'Could not start visit. Please try again.');
            setStartingVisit(false);
        }
    }, [briefIsRead, startingVisit, isOffline, visitId, router]);

    const visit = localVisit ?? MOCK_VISITS[visitId ?? '2'] ?? MOCK_VISITS['2'];

    return (
        <View style={{ flex: 1, backgroundColor: Colors.surface }}>
            {/* ── HEADER ──────────────────────────────────────────────── */}
            <View style={{
                backgroundColor: Colors.card, paddingTop: Platform.OS === 'ios' ? 54 : 20,
                paddingBottom: 14, paddingHorizontal: 16,
                borderBottomWidth: 1, borderBottomColor: Colors.border,
                shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
            }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <TouchableOpacity onPress={() => router.back()} style={{ padding: 4, marginRight: 12 }}>
                        <Feather name="x" size={24} color={Colors.textSecondary} />
                    </TouchableOpacity>
                    <View style={{ flex: 1, alignItems: 'center' }}>
                        <Text style={{ fontSize: 16, fontWeight: '800', color: Colors.primaryNavy }} numberOfLines={1}>
                            {visit.clientName}
                        </Text>
                        <Text style={{ fontSize: 12, color: Colors.primaryTeal, fontWeight: '600' }}>Pre-Visit Briefing</Text>
                    </View>
                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.border, justifyContent: 'center', alignItems: 'center' }}>
                        <Feather name="user" size={18} color={Colors.primaryNavy} />
                    </View>
                </View>

                {/* Visit Meta */}
                <View style={{ flexDirection: 'row', gap: 16, marginTop: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <Feather name="clock" size={13} color={Colors.textSecondary} />
                        <Text style={{ fontSize: 13, color: Colors.textSecondary }}>
                            {formatTime(visit.scheduledStart)} – {formatTime(visit.scheduledEnd)}
                        </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1 }}>
                        <Feather name="map-pin" size={13} color={Colors.textSecondary} />
                        <Text style={{ fontSize: 13, color: Colors.textSecondary }} numberOfLines={1}>
                            {visit.clientAddress}
                        </Text>
                    </View>
                </View>
            </View>

            {/* Offline Banner */}
            {isOffline && (
                <View style={{ backgroundColor: Colors.warningLight, paddingVertical: 8, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Feather name="wifi-off" size={14} color={Colors.warning} />
                    <Text style={{ fontSize: 13, color: Colors.warning, fontWeight: '600' }}>Offline — showing cached data</Text>
                </View>
            )}

            {/* ── BODY ────────────────────────────────────────────────── */}
            <ScrollView
                ref={scrollRef}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
                onContentSizeChange={(_, h) => setContentHeight(h)}
                onLayout={e => setViewHeight(e.nativeEvent.layout.height)}
                onScroll={e => setScrollY(e.nativeEvent.contentOffset.y)}
                scrollEventThrottle={16}
            >
                {isLoading ? (
                    <BriefSkeleton />
                ) : isError && isOffline ? (
                    <View style={{ alignItems: 'center', paddingVertical: 48 }}>
                        <Feather name="wifi-off" size={40} color={Colors.textSecondary} />
                        <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginTop: 16 }}>Brief unavailable offline</Text>
                        <Text style={{ fontSize: 13, color: Colors.textSecondary, marginTop: 6, textAlign: 'center' }}>
                            Connect to the internet to load the AI visit brief.
                        </Text>
                    </View>
                ) : brief ? (
                    <>
                        <AISummaryCard brief={brief} />
                        <RiskFlagsSection flags={brief.riskFlags} />
                        <DueAtVisitSection observations={brief.outstandingObservations} />
                        <MedicationChangesSection changes={brief.medicationChanges} />

                        {/* Scroll hint when button is inactive */}
                        {!briefIsRead && (
                            <View style={{ alignItems: 'center', marginTop: 8, marginBottom: 16 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                    <Feather name="chevrons-down" size={16} color={Colors.textSecondary} />
                                    <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Scroll to read the full brief</Text>
                                </View>
                            </View>
                        )}
                    </>
                ) : null}
            </ScrollView>

            {/* ── START VISIT BUTTON (pinned) ─────────────────────────── */}
            <View style={{
                backgroundColor: Colors.card,
                paddingHorizontal: 16, paddingTop: 12,
                paddingBottom: Platform.OS === 'ios' ? 32 : 16,
                borderTopWidth: 1, borderTopColor: Colors.border,
            }}>
                <TouchableOpacity
                    onPress={handleStartVisit}
                    disabled={!briefIsRead || startingVisit}
                    activeOpacity={0.85}
                    style={{
                        height: 52, borderRadius: 14,
                        backgroundColor: briefIsRead ? Colors.primaryNavy : Colors.border,
                        flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10,
                    }}
                >
                    {startingVisit ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <>
                            <Text style={{
                                fontSize: 16, fontWeight: '700',
                                color: briefIsRead ? '#fff' : Colors.textSecondary,
                            }}>
                                {briefIsRead ? 'Start Visit' : 'Scroll to read brief'}
                            </Text>
                            {briefIsRead && <Feather name="arrow-right" size={18} color="#fff" />}
                        </>
                    )}
                </TouchableOpacity>
                {briefIsRead && (
                    <Text style={{ textAlign: 'center', fontSize: 11, color: Colors.textSecondary, marginTop: 6 }}>
                        By starting, you confirm you&apos;ve read the brief.
                    </Text>
                )}
            </View>
        </View>
    );
}
