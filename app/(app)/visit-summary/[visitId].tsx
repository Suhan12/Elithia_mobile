import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Platform,
    ScrollView,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { Colors } from '../../../constants/colors';
import { checkOutVisit, getMedicationsForVisit, getVisitById, getVisitNote, upsertVisitNote } from '../../../db';

// ─── Types ────────────────────────────────────────────────────────────────────

interface SectionReview {
    key: string;
    label: string;
    value: string | null;
    required: boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(ts: number) {
    return new Date(ts).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function formatDuration(ms: number) {
    const m = Math.floor(ms / 60000);
    const h = Math.floor(m / 60);
    if (h > 0) return `${h}h ${m % 60}m`;
    return `${m}m`;
}

// ─── Review Card ──────────────────────────────────────────────────────────────

function ReviewCard({ section, onReRecord }: { section: SectionReview; onReRecord: () => void }) {
    const isMissing = section.required && !section.value;
    return (
        <View style={{
            backgroundColor: Colors.card, borderRadius: 14, padding: 16, marginBottom: 12,
            borderWidth: isMissing ? 2 : 1,
            borderColor: isMissing ? Colors.danger : Colors.border,
            elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
        }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{
                        backgroundColor: isMissing ? Colors.dangerLight : Colors.tealLightBg,
                        paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6,
                    }}>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: isMissing ? Colors.danger : Colors.primaryTeal, letterSpacing: 0.5 }}>
                            {section.label.toUpperCase()}
                        </Text>
                    </View>
                    {isMissing && (
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.danger }} />
                    )}
                </View>
                <TouchableOpacity
                    onPress={onReRecord}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                >
                    <Feather name="edit-2" size={13} color={Colors.primaryTeal} />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.primaryTeal }}>Edit</Text>
                </TouchableOpacity>
            </View>

            {isMissing ? (
                <View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.dangerLight, padding: 10, borderRadius: 8, marginBottom: 10 }}>
                        <Feather name="alert-circle" size={14} color={Colors.danger} />
                        <Text style={{ fontSize: 13, color: Colors.danger, fontWeight: '600', flex: 1 }}>
                            Missing input. This field is required before sign-off.
                        </Text>
                    </View>
                    <TouchableOpacity
                        onPress={onReRecord}
                        style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: Colors.danger, borderRadius: 10, paddingVertical: 10 }}
                    >
                        <Feather name="edit-2" size={14} color={Colors.danger} />
                        <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.danger }}>Fill In Details</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <Text style={{ fontSize: 14, color: Colors.textPrimary, lineHeight: 21 }}>
                    {section.value}
                </Text>
            )}
        </View>
    );
}

// ─── Medication Summary Card ──────────────────────────────────────────────────

function MedSummaryRow({ name, dose, status }: { name: string; dose: string; status: string }) {
    const statusConfig: Record<string, { label: string; color: string }> = {
        administered: { label: 'Given ✓', color: Colors.primaryTeal },
        refused: { label: 'Refused', color: Colors.danger },
        unavailable: { label: 'N/A', color: Colors.warning },
        missed: { label: 'Missed', color: '#92400E' },
        pending: { label: '⚠ Pending', color: Colors.warning },
    };
    const cfg = statusConfig[status] ?? statusConfig.pending;
    return (
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
            <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.textPrimary }}>{name}</Text>
                <Text style={{ fontSize: 12, color: Colors.textSecondary }}>{dose}</Text>
            </View>
            <Text style={{ fontSize: 13, fontWeight: '700', color: cfg.color }}>{cfg.label}</Text>
        </View>
    );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function VisitSummaryScreen() {
    const { visitId } = useLocalSearchParams<{ visitId: string }>();
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [checkInTime, setCheckInTime] = useState<number>(Date.now() - 3600000);
    const [clientName, setClientName] = useState('Client');
    const [sections, setSections] = useState<SectionReview[]>([]);
    const [meds, setMeds] = useState<{ name: string; dose: string; status: string }[]>([]);

    useEffect(() => {
        const load = async () => {
            if (!visitId) return;
            try {
                const visit = await getVisitById(visitId);
                const note = await getVisitNote(visitId);
                const medications = await getMedicationsForVisit(visitId);

                if (visit) {
                    setClientName(visit.clientName);
                    setCheckInTime((visit as any)._raw.check_in_time || Date.now() - 3600000);
                }
                if (medications.length > 0) {
                    setMeds(medications.map(m => ({ name: m.name, dose: m.dose, status: m.status })));
                } else {
                    // Mock meds for demo
                    setMeds([
                        { name: 'Metformin 500mg', dose: 'With food', status: 'administered' },
                        { name: 'Atorvastatin 20mg', dose: 'Evening', status: 'pending' },
                    ]);
                }

                setSections([
                    { key: 'mood', label: 'Mood', value: note?.mood || null, required: true },
                    { key: 'nutrition', label: 'Nutrition', value: note?.nutrition || null, required: true },
                    { key: 'pain', label: 'Pain Level', value: note?.pain || null, required: true },
                    { key: 'mobility', label: 'Mobility', value: note?.mobility || null, required: false },
                    { key: 'generalObservations', label: 'Observations', value: note?.generalObservations || null, required: false },
                    { key: 'workerConcerns', label: 'Worker Concerns', value: note?.workerConcerns || null, required: false },
                ]);
            } catch {
                // Mock fallback
                setClientName('Jane Worker');
                setCheckInTime(Date.now() - 4500000);
                setMeds([
                    { name: 'Metformin 500mg', dose: 'With food', status: 'administered' },
                    { name: 'Atorvastatin 20mg', dose: 'Evening', status: 'refused' },
                ]);
                setSections([
                    { key: 'mood', label: 'Mood', value: 'Happy — client was in good spirits, engaged well during the visit.', required: true },
                    { key: 'nutrition', label: 'Nutrition', value: 'Ate well — full lunch consumed, good hydration.', required: true },
                    { key: 'pain', label: 'Pain Level', value: null, required: true },
                    { key: 'mobility', label: 'Mobility', value: 'Assisted — used walking frame for bathroom trip.', required: false },
                    { key: 'generalObservations', label: 'Observations', value: 'Good day overall. Client mentioned daughter visiting this weekend.', required: false },
                    { key: 'workerConcerns', label: 'Worker Concerns', value: null, required: false },
                ]);
            }
            setLoading(false);
        };
        load();
    }, [visitId]);

    const missingSections = sections.filter(s => s.required && !s.value);
    const pendingMeds = meds.filter(m => m.status === 'pending').length;
    const canSignOff = missingSections.length === 0 && pendingMeds === 0;

    const handleGoBack = useCallback(() => {
        router.replace(`/visit/${visitId}` as any);
    }, [visitId, router]);

    const handleConfirm = useCallback(async () => {
        if (!canSignOff) {
            const msgs: string[] = [];
            if (missingSections.length > 0) msgs.push(`${missingSections.length} required field${missingSections.length > 1 ? 's' : ''} missing`);
            if (pendingMeds > 0) msgs.push(`${pendingMeds} medication${pendingMeds > 1 ? 's' : ''} not actioned`);
            Alert.alert('Cannot Sign Off', `Please resolve:\n\n• ${msgs.join('\n• ')}`);
            return;
        }

        Alert.alert(
            'Confirm Sign-Off',
            'This will finalise the visit and record your check-out location. Are you sure?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Confirm & End',
                    onPress: async () => {
                        setSubmitting(true);
                        try {
                            // Mark note as finalised
                            if (visitId) {
                                await upsertVisitNote(visitId, { isFinalised: true });
                            }

                            // Get GPS for check-out
                            const { status } = await Location.requestForegroundPermissionsAsync();
                            if (status === 'granted' && visitId) {
                                const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
                                await checkOutVisit(visitId, loc.coords.latitude, loc.coords.longitude);
                            } else if (visitId) {
                                // No GPS — still check out with zeroed coords
                                await checkOutVisit(visitId, 0, 0);
                            }
                        } catch { /* continue even if db fails */ }

                        setSubmitting(false);
                        router.replace('/(app)' as any);
                    }
                }
            ]
        );
    }, [canSignOff, missingSections, pendingMeds, visitId, router]);

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.surface }}>
                <ActivityIndicator size="large" color={Colors.primaryNavy} />
            </View>
        );
    }

    return (
        <View style={{ flex: 1, backgroundColor: Colors.surface }}>
            {/* Header */}
            <View style={{
                backgroundColor: Colors.card, paddingTop: Platform.OS === 'ios' ? 54 : 24,
                paddingHorizontal: 16, paddingBottom: 14,
                borderBottomWidth: 1, borderBottomColor: Colors.border,
            }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <TouchableOpacity onPress={handleGoBack} style={{ padding: 4 }}>
                        <Feather name="arrow-left" size={22} color={Colors.primaryNavy} />
                    </TouchableOpacity>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: Colors.primaryNavy }}>Review Visit Note</Text>
                    <View style={{ width: 30 }} />
                </View>
            </View>

            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
                {/* Client header card */}
                <View style={{ backgroundColor: Colors.card, borderRadius: 14, padding: 16, marginBottom: 20, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                    <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.tealLightBg, justifyContent: 'center', alignItems: 'center' }}>
                        <Feather name="user" size={22} color={Colors.primaryTeal} />
                    </View>
                    <View>
                        <Text style={{ fontSize: 13, color: Colors.textSecondary, fontWeight: '600' }}>Recorded for client</Text>
                        <Text style={{ fontSize: 18, fontWeight: '800', color: Colors.primaryNavy }}>{clientName}</Text>
                        <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                            Today, {formatTime(checkInTime)} — Duration: {formatDuration(Date.now() - checkInTime)}
                        </Text>
                    </View>
                </View>

                {/* Validation banner */}
                {!canSignOff && (
                    <View style={{ backgroundColor: Colors.dangerLight, borderRadius: 12, padding: 14, marginBottom: 16, flexDirection: 'row', gap: 10 }}>
                        <Feather name="alert-circle" size={18} color={Colors.danger} style={{ marginTop: 1 }} />
                        <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.danger, marginBottom: 4 }}>Action required before sign-off</Text>
                            {missingSections.map(s => (
                                <Text key={s.key} style={{ fontSize: 13, color: Colors.danger }}>• {s.label}: missing required input</Text>
                            ))}
                            {pendingMeds > 0 && (
                                <Text style={{ fontSize: 13, color: Colors.danger }}>• {pendingMeds} medication{pendingMeds > 1 ? 's' : ''} not actioned</Text>
                            )}
                        </View>
                    </View>
                )}

                {/* Observation sections */}
                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textSecondary, letterSpacing: 0.5, marginBottom: 12 }}>OBSERVATIONS</Text>
                {sections.map(section => (
                    <ReviewCard
                        key={section.key}
                        section={section}
                        onReRecord={handleGoBack}
                    />
                ))}

                {/* Medications summary */}
                {meds.length > 0 && (
                    <View style={{ backgroundColor: Colors.card, borderRadius: 14, padding: 16, marginTop: 8, marginBottom: 16 }}>
                        <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.textPrimary, marginBottom: 12 }}>Medications</Text>
                        {meds.map((m, i) => (
                            <MedSummaryRow key={i} name={m.name} dose={m.dose} status={m.status} />
                        ))}
                    </View>
                )}
            </ScrollView>

            {/* Bottom sign-off CTA */}
            <View style={{
                position: 'absolute', bottom: 0, left: 0, right: 0,
                backgroundColor: Colors.card,
                paddingHorizontal: 16, paddingTop: 12,
                paddingBottom: Platform.OS === 'ios' ? 36 : 16,
                borderTopWidth: 1, borderTopColor: Colors.border,
            }}>
                <TouchableOpacity
                    onPress={handleConfirm}
                    disabled={submitting}
                    activeOpacity={0.85}
                    style={{
                        height: 54, borderRadius: 14,
                        backgroundColor: canSignOff ? Colors.primaryNavy : Colors.border,
                        flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10,
                    }}
                >
                    {submitting ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <>
                            <Feather name={canSignOff ? 'check-circle' : 'alert-circle'} size={18} color={canSignOff ? '#fff' : Colors.textSecondary} />
                            <Text style={{ fontSize: 16, fontWeight: '700', color: canSignOff ? '#fff' : Colors.textSecondary }}>
                                {canSignOff ? 'Looks good — Confirm Sign-Off' : 'Complete required fields above'}
                            </Text>
                        </>
                    )}
                </TouchableOpacity>
                {canSignOff && (
                    <Text style={{ textAlign: 'center', fontSize: 11, color: Colors.textSecondary, marginTop: 6 }}>
                        By confirming, you&apos;re signing off this visit record.
                    </Text>
                )}
            </View>
        </View>
    );
}
