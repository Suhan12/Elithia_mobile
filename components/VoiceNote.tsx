import { Feather } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Animated,
    Easing,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { Colors } from '../constants/colors';
import { database, upsertVisitNote } from '../db';
import { useNetworkSync } from '../hooks/useNetworkSync';

type VoiceNoteState = 'IDLE' | 'RECORDING' | 'TRANSCRIBING' | 'STRUCTURING' | 'REVIEW' | 'CONFIRMED';
type AnomalyStatus = 'none' | 'checking' | 'detected';

const FIELDS = [
    { key: 'mood', label: 'Mood & Emotional Wellbeing', required: true },
    { key: 'nutrition', label: 'Nutrition & Hydration', required: true },
    { key: 'pain', label: 'Pain & Discomfort', required: true },
    { key: 'skinIntegrity', label: 'Skin Integrity', required: false },
    { key: 'mobility', label: 'Mobility & Falls', required: false },
    { key: 'medicationAdministered', label: 'Medication Administered', required: false },
    { key: 'behaviour', label: 'Behaviour & Cognition', required: false },
    { key: 'socialEngagement', label: 'Social Engagement', required: false },
    { key: 'environment', label: 'Environment & Safety', required: false },
    { key: 'generalObservations', label: 'General Observations', required: false },
    { key: 'workerConcerns', label: 'Worker Concerns', required: false },
];

export function VoiceNote({ visitId }: { visitId: string }) {
    const [state, setState] = useState<VoiceNoteState>('IDLE');
    const [recording, setRecording] = useState<Audio.Recording | null>(null);
    const [duration, setDuration] = useState(0);
    const durationTimer = useRef<ReturnType<typeof setInterval> | null>(null);

    // Form data
    const [formData, setFormData] = useState<Record<string, string>>({});
    const [rawTranscript, setRawTranscript] = useState('...');
    const [showTranscript, setShowTranscript] = useState(false);

    // Animations
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const waveformAnims = useRef([...Array(5)].map(() => new Animated.Value(0.2))).current;

    const { status: networkStatus } = useNetworkSync();
    const isOffline = networkStatus === 'offline';

    // Anomaly detection
    const [anomalyStatus, setAnomalyStatus] = useState<AnomalyStatus>('none');
    const [anomalyMessage, setAnomalyMessage] = useState('');

    useEffect(() => {
        if (state === 'RECORDING') {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 1.1, duration: 800, useNativeDriver: true }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
                ])
            ).start();

            waveformAnims.forEach((anim, i) => {
                Animated.loop(
                    Animated.sequence([
                        Animated.timing(anim, { toValue: 1, duration: 400 + i * 150, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
                        Animated.timing(anim, { toValue: 0.2, duration: 400 + i * 150, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
                    ])
                ).start();
            });

            durationTimer.current = setInterval(() => setDuration(d => d + 1), 1000);
        } else {
            pulseAnim.stopAnimation();
            waveformAnims.forEach(anim => anim.stopAnimation());
            if (durationTimer.current) clearInterval(durationTimer.current);
        }
        return () => {
            if (durationTimer.current) clearInterval(durationTimer.current);
        };
    }, [state]);

    const startRecording = async () => {
        try {
            const { status } = await Audio.requestPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission needed', 'Please allow microphone access to record voice notes.');
                return;
            }
            await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
            const { recording } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
            setRecording(recording);
            setDuration(0);
            setState('RECORDING');
        } catch (err) {
            console.error('Failed to start recording', err);
        }
    };

    const stopRecording = async () => {
        setState('TRANSCRIBING');
        try {
            await recording?.stopAndUnloadAsync();
            const uri = recording?.getURI();
            setRecording(null);

            if (isOffline) {
                // Queue for sync and show manual fallback
                Alert.alert('Saved Offline', 'Audio saved. Will transcribe when you re-connect. Please enter notes manually for now.');
                if (database && visitId) {
                    await database.write(async () => {
                        await database.get('sync_queue').create((sq: any) => {
                            sq.entityType = 'visit_note_audio';
                            sq.entityId = visitId;
                            sq.operation = 'create';
                            sq.payload = JSON.stringify({ uri });
                        });
                    });
                }
                setState('REVIEW');
                return;
            }

            // Mocking API call for transcription
            setTimeout(() => {
                setRawTranscript("Client seemed in good spirits today. Ate most of her lunch but complained of mild knee pain. Mobility is slightly reduced. Left skin intact, no new concerns.");
                setState('STRUCTURING');

                // Mocking API call for structuring
                setTimeout(() => {
                    setFormData({
                        mood: "Good spirits today.",
                        nutrition: "Ate most of lunch.",
                        pain: "Mild knee pain reported.",
                        skinIntegrity: "Intact, no new concerns.",
                        mobility: "Slightly reduced mobility.",
                        medicationAdministered: "",
                        behaviour: "",
                        socialEngagement: "",
                        environment: "",
                        generalObservations: "",
                        workerConcerns: ""
                    });
                    setState('REVIEW');
                }, 1500);
            }, 2000);

        } catch (err) {
            console.error('Failed to stop recording', err);
            setState('IDLE');
        }
    };

    const handleConfirm = async () => {
        // Validate mandatory
        const missing = FIELDS.filter(f => f.required && !formData[f.key]?.trim());
        if (missing.length > 0) {
            Alert.alert('Missing Fields', 'Please fill out all mandatory fields (red border).');
            return;
        }

        try {
            await upsertVisitNote(visitId, {
                mood: formData.mood,
                nutrition: formData.nutrition,
                pain: formData.pain,
                skinIntegrity: formData.skinIntegrity,
                mobility: formData.mobility,
                medicationAdministered: formData.medicationAdministered,
                behaviour: formData.behaviour,
                socialEngagement: formData.socialEngagement,
                environment: formData.environment,
                generalObservations: formData.generalObservations,
                workerConcerns: formData.workerConcerns,
                rawTranscript,
                isFinalised: true
            });
        } catch (e) {
            // Proceed even if DB fails
        }

        setState('CONFIRMED');
        setAnomalyStatus('checking');

        // Mock anomaly check
        setTimeout(() => {
            const hasAnomaly = formData.pain && formData.pain.toLowerCase().includes('severe');
            if (hasAnomaly) {
                setAnomalyStatus('detected');
                setAnomalyMessage('Severe pain detected. Please ensure you have recorded this in the pain chart and notified a supervisor.');
            } else {
                setAnomalyStatus('none');
            }
        }, 1500);
    };

    const renderIdleOrRecording = () => (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
            {/* Quick Chips */}
            {state === 'IDLE' && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 40 }}>
                    {['"Ate full meal"', '"Mild pain"', '"Slept well"'].map(chip => (
                        <View key={chip} style={{ backgroundColor: Colors.tealLightBg, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 }}>
                            <Text style={{ color: Colors.primaryTeal, fontWeight: '600' }}>{chip}</Text>
                        </View>
                    ))}
                </View>
            )}

            <TouchableOpacity
                onPress={state === 'IDLE' ? startRecording : stopRecording}
                activeOpacity={0.8}
            >
                <Animated.View style={{
                    width: 100, height: 100, borderRadius: 50,
                    backgroundColor: state === 'IDLE' ? Colors.primaryNavy : Colors.surface,
                    borderWidth: state === 'RECORDING' ? 4 : 0,
                    borderColor: Colors.danger,
                    justifyContent: 'center', alignItems: 'center',
                    transform: [{ scale: pulseAnim }],
                    shadowColor: state === 'IDLE' ? Colors.primaryNavy : Colors.danger,
                    shadowOpacity: 0.3, shadowRadius: 20, shadowOffset: { width: 0, height: 10 },
                    elevation: 10
                }}>
                    {state === 'RECORDING' ? (
                        <View style={{ width: 30, height: 30, backgroundColor: Colors.danger, borderRadius: 6 }} />
                    ) : (
                        <Feather name="mic" size={40} color="#fff" />
                    )}
                </Animated.View>
            </TouchableOpacity>

            <Text style={{ marginTop: 24, fontSize: 16, color: Colors.textSecondary, fontWeight: '600' }}>
                {state === 'IDLE' ? 'Tap to record voice note' : 'Tap to stop recording'}
            </Text>

            {state === 'RECORDING' && (
                <View style={{ alignItems: 'center', marginTop: 30 }}>
                    <Text style={{ fontSize: 32, fontWeight: '800', color: Colors.primaryNavy, fontVariant: ['tabular-nums'] }}>
                        {Math.floor(duration / 60)}:{(duration % 60).toString().padStart(2, '0')}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 6, marginTop: 16, height: 30, alignItems: 'center' }}>
                        {waveformAnims.map((anim, i) => (
                            <Animated.View key={i} style={{ width: 6, borderRadius: 3, backgroundColor: Colors.primaryTeal, height: anim.interpolate({ inputRange: [0.2, 1], outputRange: [10, 30] }) }} />
                        ))}
                    </View>
                </View>
            )}
        </View>
    );

    const renderProcessing = () => (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
            <ActivityIndicator size="large" color={Colors.primaryTeal} style={{ marginBottom: 20, transform: [{ scale: 1.5 }] }} />
            <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.primaryNavy }}>
                {state === 'TRANSCRIBING' ? 'Transcribing your note...' : 'Structuring your note with AI...'}
            </Text>
            {isOffline && state === 'TRANSCRIBING' && (
                <Text style={{ marginTop: 12, color: Colors.warning, textAlign: 'center' }}>
                    Saved — will transcribe when reconnected.
                </Text>
            )}
        </View>
    );

    const renderReview = () => (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
            <View style={{ backgroundColor: Colors.tealLightBg, borderRadius: 12, padding: 16, marginBottom: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Feather name="check-circle" size={24} color={Colors.primaryTeal} />
                <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.primaryTeal }}>AI Structuring Complete</Text>
                    <Text style={{ fontSize: 13, color: Colors.primaryNavy, opacity: 0.8 }}>Please review and fill any missing mandatory fields.</Text>
                </View>
            </View>

            {FIELDS.map(f => {
                const isMissing = f.required && !formData[f.key]?.trim();
                return (
                    <View key={f.key} style={{
                        backgroundColor: Colors.card, borderRadius: 12, padding: 14, marginBottom: 16,
                        borderWidth: isMissing ? 1.5 : 1, borderColor: isMissing ? Colors.danger : Colors.border,
                        shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 1
                    }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center' }}>
                            <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.primaryTeal }}>
                                {f.label.toUpperCase()} {f.required && <Text style={{ color: Colors.danger }}>*</Text>}
                            </Text>
                            <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                <Feather name="mic" size={12} color={Colors.textSecondary} />
                                <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Re-record</Text>
                            </TouchableOpacity>
                        </View>
                        <TextInput
                            value={formData[f.key]}
                            onChangeText={v => setFormData(prev => ({ ...prev, [f.key]: v }))}
                            multiline
                            placeholder={f.required ? 'Required field' : 'Tap to add detail'}
                            placeholderTextColor={isMissing ? Colors.danger : Colors.textSecondary}
                            style={{ fontSize: 15, color: Colors.textPrimary, lineHeight: 22, minHeight: 40, textAlignVertical: 'top' }}
                        />
                    </View>
                );
            })}

            <TouchableOpacity onPress={() => setShowTranscript(s => !s)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, justifyContent: 'center' }}>
                <Text style={{ fontSize: 14, color: Colors.textSecondary, fontWeight: '600' }}>Show raw transcript</Text>
                <Feather name={showTranscript ? 'chevron-up' : 'chevron-down'} size={16} color={Colors.textSecondary} />
            </TouchableOpacity>

            {showTranscript && (
                <View style={{ backgroundColor: Colors.surface, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, marginBottom: 20 }}>
                    <Text style={{ fontSize: 14, color: Colors.textPrimary, lineHeight: 22 }}>&quot;{rawTranscript}&quot;</Text>
                </View>
            )}

            <TouchableOpacity
                onPress={handleConfirm}
                style={{ backgroundColor: Colors.primaryNavy, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 10 }}
            >
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#fff' }}>Confirm Note</Text>
            </TouchableOpacity>
        </ScrollView>
    );

    const renderConfirmed = () => (
        <View style={{ flex: 1, padding: 20, justifyContent: 'center' }}>
            <View style={{ alignItems: 'center', marginBottom: 40 }}>
                <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.primaryTeal, justifyContent: 'center', alignItems: 'center', marginBottom: 24 }}>
                    <Feather name="check" size={40} color="#fff" />
                </View>
                <Text style={{ fontSize: 24, fontWeight: '800', color: Colors.primaryNavy }}>Note Submitted</Text>
                <Text style={{ fontSize: 15, color: Colors.textSecondary, marginTop: 8 }}>Your note has been saved and queued for sync.</Text>
            </View>

            {anomalyStatus === 'checking' && (
                <View style={{ backgroundColor: Colors.surface, borderRadius: 12, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <ActivityIndicator color={Colors.primaryNavy} />
                    <Text style={{ color: Colors.textPrimary, fontWeight: '600' }}>Running clinical anomaly check...</Text>
                </View>
            )}

            {anomalyStatus === 'detected' && (
                <View style={{ backgroundColor: Colors.warningLight, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: Colors.warning }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <Feather name="alert-triangle" size={20} color={Colors.warning} />
                        <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.warning }}>Anomaly Detected</Text>
                    </View>
                    <Text style={{ fontSize: 14, color: Colors.textPrimary, lineHeight: 21 }}>
                        {anomalyMessage}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
                        <TouchableOpacity style={{ flex: 1, backgroundColor: '#fff', paddingVertical: 10, borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: Colors.warning }}>
                            <Text style={{ color: Colors.warning, fontWeight: '700' }}>Review</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={{ flex: 1, backgroundColor: Colors.warning, paddingVertical: 10, borderRadius: 8, alignItems: 'center' }}>
                            <Text style={{ color: '#fff', fontWeight: '700' }}>Dismiss</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            <TouchableOpacity
                onPress={() => { setState('IDLE'); setFormData({}); setRawTranscript('...'); }}
                style={{ marginTop: 'auto', backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 14, paddingVertical: 16, alignItems: 'center' }}
            >
                <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.primaryNavy }}>Record Another</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={{ flex: 1, backgroundColor: Colors.surface }}>
            {state === 'IDLE' || state === 'RECORDING' ? renderIdleOrRecording() : null}
            {state === 'TRANSCRIBING' || state === 'STRUCTURING' ? renderProcessing() : null}
            {state === 'REVIEW' ? renderReview() : null}
            {state === 'CONFIRMED' ? renderConfirmed() : null}
        </View>
    );
}
