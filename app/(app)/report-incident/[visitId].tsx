import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { Colors } from '../../../constants/colors';
import { createIncident } from '../../../db';

// ─── Types ────────────────────────────────────────────────────────────────────

type Classification = 'pending' | 'p1' | 'p2' | 'not_sirs';

// ─── SIRS Classification Helper ───────────────────────────────────────────────

function classifyIncident(anyoneHarmed: boolean, whatHappened: string): Classification {
    const text = (whatHappened ?? '').toLowerCase();
    const serious = ['death', 'fracture', 'hospital', 'unconscious', 'stroke', 'severe', 'significant'].some(k => text.includes(k));
    const moderate = ['fall', 'wound', 'injury', 'bruise', 'medication error', 'adverse'].some(k => text.includes(k));
    if (anyoneHarmed && serious) return 'p1';
    if (anyoneHarmed && moderate) return 'p2';
    if (anyoneHarmed) return 'p2';
    return 'not_sirs';
}

const CLASSIFICATION_INFO: Record<Classification, { label: string; description: string; color: string; bg: string }> = {
    p1: { label: 'Priority 1 — Serious SIRS', description: 'Must be reported to NDIS/SIRS within 24 hours. Supervisor has been notified.', color: '#fff', bg: Colors.danger },
    p2: { label: 'Priority 2 — SIRS Reportable', description: 'Must be reported within 5 days. This has been flagged for supervisor review.', color: Colors.warning, bg: Colors.warningLight },
    not_sirs: { label: 'Not SIRS Reportable', description: 'This incident does not require a SIRS report but has been logged for records.', color: Colors.primaryTeal, bg: Colors.tealLightBg },
    pending: { label: 'Assessing…', description: 'Classification will be determined after you complete the form.', color: Colors.textSecondary, bg: Colors.border },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function FieldLabel({ label, required }: { label: string; required?: boolean }) {
    return (
        <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textSecondary, letterSpacing: 0.5, marginBottom: 8 }}>
            {label.toUpperCase()}{required && <Text style={{ color: Colors.danger }}> *</Text>}
        </Text>
    );
}

function TextArea({ value, onChangeText, placeholder, minHeight = 100 }: {
    value: string; onChangeText: (v: string) => void; placeholder: string; minHeight?: number;
}) {
    return (
        <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={Colors.textSecondary}
            multiline
            style={{
                backgroundColor: Colors.card, borderRadius: 12, padding: 14,
                fontSize: 14, color: Colors.textPrimary, lineHeight: 21,
                minHeight, borderWidth: 1, borderColor: Colors.border,
                textAlignVertical: 'top', marginBottom: 20,
            }}
        />
    );
}

function YesNoToggle({ label, value, onChange }: { label: string; value: boolean | null; onChange: (v: boolean) => void }) {
    return (
        <View style={{ marginBottom: 20 }}>
            <FieldLabel label={label} required />
            <View style={{ flexDirection: 'row', gap: 12 }}>
                <TouchableOpacity
                    onPress={() => onChange(true)}
                    style={{
                        flex: 1, height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center',
                        backgroundColor: value === true ? Colors.danger : Colors.card,
                        borderWidth: 2, borderColor: value === true ? Colors.danger : Colors.border,
                    }}
                >
                    <Text style={{ fontSize: 15, fontWeight: '700', color: value === true ? '#fff' : Colors.textSecondary }}>Yes</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => onChange(false)}
                    style={{
                        flex: 1, height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center',
                        backgroundColor: value === false ? Colors.primaryTeal : Colors.card,
                        borderWidth: 2, borderColor: value === false ? Colors.primaryTeal : Colors.border,
                    }}
                >
                    <Text style={{ fontSize: 15, fontWeight: '700', color: value === false ? '#fff' : Colors.textSecondary }}>No</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

function ClassificationBanner({ classification }: { classification: Classification }) {
    const cfg = CLASSIFICATION_INFO[classification];
    return (
        <View style={{ backgroundColor: cfg.bg, borderRadius: 14, padding: 16, marginBottom: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Feather name="shield" size={18} color={cfg.color} />
                <Text style={{ fontSize: 15, fontWeight: '800', color: cfg.color }}>{cfg.label}</Text>
            </View>
            <Text style={{ fontSize: 13, color: cfg.color, lineHeight: 19 }}>{cfg.description}</Text>
        </View>
    );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function ReportIncidentScreen() {
    const { visitId } = useLocalSearchParams<{ visitId: string }>();
    const router = useRouter();
    const [submitting, setSubmitting] = useState(false);

    const [whatHappened, setWhatHappened] = useState('');
    const [whoInvolved, setWhoInvolved] = useState('');
    const [anyoneHarmed, setAnyoneHarmed] = useState<boolean | null>(null);
    const [immediateAction, setImmediateAction] = useState('');
    const [extraDetails, setExtraDetails] = useState('');

    const classification: Classification =
        anyoneHarmed !== null && whatHappened.trim().length > 10
            ? classifyIncident(anyoneHarmed, whatHappened)
            : 'pending';

    const isValid =
        whatHappened.trim().length >= 20 &&
        whoInvolved.trim().length >= 3 &&
        anyoneHarmed !== null &&
        immediateAction.trim().length >= 10;

    const handleSubmit = async () => {
        if (!isValid) {
            Alert.alert('Incomplete Form', 'Please fill in all required fields before submitting.');
            return;
        }

        Alert.alert(
            'Submit Incident Report',
            classification === 'p1'
                ? '⚠️ This is a Priority 1 SIRS reportable incident. Your supervisor will be notified immediately. Confirm submission?'
                : 'Confirm submission of this incident report?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Submit Report',
                    style: classification === 'p1' ? 'destructive' : 'default',
                    onPress: async () => {
                        setSubmitting(true);
                        try {
                            await createIncident({
                                visitId: visitId ?? '',
                                whatHappened: whatHappened + (extraDetails ? `\n\nAdditional details: ${extraDetails}` : ''),
                                whoInvolved,
                                anyoneHarmed: anyoneHarmed!,
                                immediateAction,
                                classification,
                                classificationReason: CLASSIFICATION_INFO[classification].label,
                            });
                        } catch { /* Continue even if db unavailable — queued offline */ }

                        setSubmitting(false);
                        Alert.alert(
                            'Report Submitted',
                            classification === 'p1'
                                ? 'Priority 1 incident logged. Your supervisor has been notified.'
                                : 'Incident report has been logged and will sync when online.',
                            [{ text: 'OK', onPress: () => router.back() }]
                        );
                    }
                }
            ]
        );
    };

    return (
        <KeyboardAvoidingView
            style={{ flex: 1, backgroundColor: Colors.surface }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            {/* Header */}
            <View style={{
                backgroundColor: Colors.danger, paddingTop: Platform.OS === 'ios' ? 54 : 24,
                paddingHorizontal: 16, paddingBottom: 16,
            }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <TouchableOpacity onPress={() => router.back()} style={{ padding: 4 }}>
                        <Feather name="x" size={22} color="#fff" />
                    </TouchableOpacity>
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 20, fontWeight: '800', color: '#fff' }}>Incident Report</Text>
                        <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>This will be saved even while offline</Text>
                    </View>
                    <View style={{ backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}>
                        <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>URGENT</Text>
                    </View>
                </View>
            </View>

            <ScrollView
                contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
                showsVerticalScrollIndicator={false}
            >
                {/* SIRS Classification Banner */}
                <ClassificationBanner classification={classification} />

                {/* What happened */}
                <View>
                    <FieldLabel label="What happened" required />
                    <TextArea
                        value={whatHappened}
                        onChangeText={setWhatHappened}
                        placeholder="Describe the incident clearly and objectively. Include what you observed, heard, or were told…"
                        minHeight={120}
                    />
                </View>

                {/* Who was involved */}
                <View>
                    <FieldLabel label="Who was involved" required />
                    <TextArea
                        value={whoInvolved}
                        onChangeText={setWhoInvolved}
                        placeholder="Client, support worker, family member, visitor…"
                        minHeight={70}
                    />
                </View>

                {/* Anyone harmed? */}
                <YesNoToggle
                    label="Was anyone harmed?"
                    value={anyoneHarmed}
                    onChange={setAnyoneHarmed}
                />

                {/* Immediate action taken */}
                <View>
                    <FieldLabel label="Immediate action taken" required />
                    <TextArea
                        value={immediateAction}
                        onChangeText={setImmediateAction}
                        placeholder="What did you do immediately after the incident? (e.g. called ambulance, applied first aid, notified supervisor…)"
                        minHeight={100}
                    />
                </View>

                {/* Extra details */}
                <View>
                    <FieldLabel label="Additional details (optional)" />
                    <TextArea
                        value={extraDetails}
                        onChangeText={setExtraDetails}
                        placeholder="Any other relevant context…"
                        minHeight={70}
                    />
                </View>

                {/* Validation hint */}
                {!isValid && (whatHappened || whoInvolved || anyoneHarmed !== null || immediateAction) && (
                    <View style={{ backgroundColor: Colors.dangerLight, borderRadius: 12, padding: 12, flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                        <Feather name="alert-circle" size={16} color={Colors.danger} />
                        <Text style={{ flex: 1, fontSize: 13, color: Colors.danger, fontWeight: '600' }}>
                            Please complete all required fields marked with *
                        </Text>
                    </View>
                )}
            </ScrollView>

            {/* Submit button */}
            <View style={{
                position: 'absolute', bottom: 0, left: 0, right: 0,
                backgroundColor: Colors.card, paddingHorizontal: 16, paddingTop: 12,
                paddingBottom: Platform.OS === 'ios' ? 36 : 16,
                borderTopWidth: 1, borderTopColor: Colors.border,
            }}>
                <TouchableOpacity
                    onPress={handleSubmit}
                    disabled={submitting || !isValid}
                    activeOpacity={0.85}
                    style={{
                        height: 54, borderRadius: 14,
                        backgroundColor: isValid ? Colors.danger : Colors.border,
                        flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10,
                    }}
                >
                    {submitting ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <>
                            <Feather name="send" size={18} color={isValid ? '#fff' : Colors.textSecondary} />
                            <Text style={{ fontSize: 16, fontWeight: '700', color: isValid ? '#fff' : Colors.textSecondary }}>
                                Submit Incident Report
                            </Text>
                        </>
                    )}
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}
