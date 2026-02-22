import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Image,
    Linking,
    Platform,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { MedicationChecklist } from '../../../components/MedicationChecklist';
import { VoiceNote } from '../../../components/VoiceNote';
import { Colors } from '../../../constants/colors';
import { getMedicationsForVisit, getVisitById, getVisitNote } from '../../../db';

type TabName = 'overview' | 'voicenote' | 'meds' | 'photos' | 'checklist';

interface PhotoRecord {
    id: string;
    uri: string;
    timestamp: number;
    category: 'General' | 'Skin Integrity';
    caption: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDuration(ms: number) {
    const totalSecs = Math.floor(ms / 1000);
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function LiveTimer({ checkInTime }: { checkInTime: number }) {
    const [elapsed, setElapsed] = useState(Date.now() - checkInTime);
    useEffect(() => {
        const id = setInterval(() => setElapsed(Date.now() - checkInTime), 1000);
        return () => clearInterval(id);
    }, [checkInTime]);

    return (
        <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.primaryNavy, fontVariant: ['tabular-nums'] }}>
            {formatDuration(elapsed)}
        </Text>
    );
}

// ─── Tab Components ───────────────────────────────────────────────────────────

function OverviewTab({ clientName }: { clientName: string }) {
    const [notesExpanded, setNotesExpanded] = useState(false);

    return (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
            {/* Client Info */}
            <View style={{ backgroundColor: Colors.card, borderRadius: 14, padding: 16, marginBottom: 16, elevation: 1, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } }}>
                <Text style={{ fontSize: 20, fontWeight: '800', color: Colors.primaryNavy }}>{clientName}</Text>
                <Text style={{ fontSize: 13, color: Colors.textSecondary, marginTop: 4 }}>DOB: 12 May 1945 (79) • Female</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
                    <Feather name="map-pin" size={14} color={Colors.textSecondary} />
                    <Text style={{ fontSize: 13, color: Colors.textSecondary }}>892 Oak Avenue, Apt 4B, Springfield</Text>
                </View>
            </View>

            {/* Emergency Contacts */}
            <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textSecondary, letterSpacing: 0.5, marginBottom: 8 }}>EMERGENCY CONTACTS</Text>
                <TouchableOpacity onPress={() => Linking.openURL('tel:0412345678')} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card, borderRadius: 12, padding: 14, marginBottom: 8 }}>
                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.tealLightBg, justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
                        <Feather name="phone" size={16} color={Colors.primaryTeal} />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.textPrimary }}>Sarah Doe</Text>
                        <Text style={{ fontSize: 13, color: Colors.textSecondary }}>Daughter (Primary)</Text>
                    </View>
                </TouchableOpacity>
            </View>

            {/* Allergies & Risks */}
            <View style={{ flexDirection: 'row', gap: 16, marginBottom: 16 }}>
                <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textSecondary, letterSpacing: 0.5, marginBottom: 8 }}>ALLERGIES</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        <View style={{ backgroundColor: Colors.danger, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Penicillin</Text></View>
                        <View style={{ backgroundColor: Colors.danger, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Peanuts</Text></View>
                    </View>
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textSecondary, letterSpacing: 0.5, marginBottom: 8 }}>RISK FLAGS</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        <View style={{ backgroundColor: Colors.warning, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Fall Risk</Text></View>
                    </View>
                </View>
            </View>

            {/* Care Plan Summary */}
            <View style={{ backgroundColor: Colors.tealLightBg, borderRadius: 14, padding: 16, marginBottom: 16 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.primaryTeal, letterSpacing: 0.5, marginBottom: 8 }}>CARE PLAN SUMMARY</Text>
                <Text style={{ fontSize: 14, color: Colors.primaryNavy, lineHeight: 22 }}>
                    Assist with morning shower and dressing. Ensure compression stockings are applied.
                    Prompt for medication with breakfast. Client prefers tea with milk and one sugar.
                </Text>
            </View>

            {/* Last 5 Visits */}
            <View style={{ backgroundColor: Colors.card, borderRadius: 14, overflow: 'hidden' }}>
                <TouchableOpacity onPress={() => setNotesExpanded(!notesExpanded)} style={{ padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.primaryNavy }}>Last 5 Visit Notes</Text>
                    <Feather name={notesExpanded ? 'chevron-up' : 'chevron-down'} size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
                {notesExpanded && (
                    <View style={{ borderTopWidth: 1, borderTopColor: Colors.border }}>
                        {[...Array(5)].map((_, i) => (
                            <View key={i} style={{ padding: 16, borderBottomWidth: i === 4 ? 0 : 1, borderBottomColor: Colors.border }}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                                    <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textPrimary }}>{new Date(Date.now() - 86400000 * (i + 1)).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' })}</Text>
                                    <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Jane Worker</Text>
                                </View>
                                <Text style={{ fontSize: 13, color: Colors.textSecondary, lineHeight: 18 }} numberOfLines={2}>
                                    Good visit. Client was happy and engaged. No issues with medication or mobility...
                                </Text>
                            </View>
                        ))}
                    </View>
                )}
            </View>
        </ScrollView>
    );
}

function PhotosTab({ photos, onAddPhoto, onDeletePhoto, onUpdateCaption }: {
    photos: PhotoRecord[];
    onAddPhoto: (uri: string, category: PhotoRecord['category']) => void;
    onDeletePhoto: (id: string) => void;
    onUpdateCaption: (id: string, caption: string) => void;
}) {
    const [focusedPhoto, setFocusedPhoto] = useState<PhotoRecord | null>(null);

    const takePhoto = async (category: PhotoRecord['category']) => {
        if (photos.length >= 5) {
            Alert.alert('Limit Reached', 'You can attach a maximum of 5 photos per visit.');
            return;
        }
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission Required', 'Please allow camera access.');
            return;
        }
        const result = await ImagePicker.launchCameraAsync({ quality: 0.7, aspect: [4, 3] });
        if (!result.canceled && result.assets[0]) {
            onAddPhoto(result.assets[0].uri, category);
        }
    };

    return (
        <View style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
                    <TouchableOpacity onPress={() => takePhoto('General')} style={{ flex: 1, backgroundColor: Colors.primaryNavy, borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}>
                        <Feather name="camera" size={16} color="#fff" />
                        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12, marginTop: 4 }}>General Photo</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => takePhoto('Skin Integrity')} style={{ flex: 1, backgroundColor: Colors.primaryTeal, borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}>
                        <Feather name="activity" size={16} color="#fff" />
                        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12, marginTop: 4 }}>Skin Integrity</Text>
                    </TouchableOpacity>
                </View>

                {photos.length === 0 ? (
                    <View style={{ alignItems: 'center', paddingVertical: 40 }}>
                        <Feather name="image" size={40} color={Colors.border} />
                        <Text style={{ fontSize: 15, fontWeight: '600', color: Colors.textSecondary, marginTop: 12 }}>No photos captured yet.</Text>
                        <Text style={{ fontSize: 13, color: Colors.textSecondary, marginTop: 4 }}>Max 5 photos per visit.</Text>
                    </View>
                ) : (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                        {photos.map(p => (
                            <TouchableOpacity key={p.id} onPress={() => setFocusedPhoto(p)} style={{ width: '47%', aspectRatio: 0.8, backgroundColor: Colors.card, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: Colors.border }}>
                                <Image source={{ uri: p.uri }} style={{ width: '100%', height: '70%', resizeMode: 'cover' }} />
                                <View style={{ padding: 8 }}>
                                    <Text style={{ fontSize: 10, fontWeight: '800', color: p.category === 'Skin Integrity' ? Colors.primaryTeal : Colors.textSecondary }}>{p.category.toUpperCase()}</Text>
                                    <Text style={{ fontSize: 12, color: Colors.textPrimary, marginTop: 2 }} numberOfLines={2}>{p.caption || 'Tap to add caption...'}</Text>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}
            </ScrollView>

            {/* Photo Edit Modal */}
            {focusedPhoto && (
                <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 100 }}>
                    <View style={{ flex: 1, justifyContent: 'center', padding: 20 }}>
                        <Image source={{ uri: focusedPhoto.uri }} style={{ width: '100%', aspectRatio: 3 / 4, resizeMode: 'contain', borderRadius: 12 }} />
                        <View style={{ backgroundColor: Colors.surface, borderRadius: 12, padding: 16, marginTop: 20 }}>
                            <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.textSecondary, marginBottom: 8 }}>CAPTION ({focusedPhoto.category})</Text>
                            <TextInput
                                value={focusedPhoto.caption}
                                onChangeText={t => onUpdateCaption(focusedPhoto.id, t)}
                                placeholder="Describe this photo..."
                                placeholderTextColor={Colors.textSecondary}
                                style={{ backgroundColor: Colors.card, borderRadius: 8, padding: 12, borderWidth: 1, borderColor: Colors.border, fontSize: 14, color: Colors.textPrimary }}
                            />
                        </View>
                    </View>
                    <View style={{ position: 'absolute', top: Platform.OS === 'ios' ? 50 : 20, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between' }}>
                        <TouchableOpacity onPress={() => setFocusedPhoto(null)} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' }}>
                            <Feather name="x" size={24} color="#fff" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => { onDeletePhoto(focusedPhoto.id); setFocusedPhoto(null); }} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.danger, justifyContent: 'center', alignItems: 'center' }}>
                            <Feather name="trash-2" size={20} color="#fff" />
                        </TouchableOpacity>
                    </View>
                </View>
            )}
        </View>
    );
}

function ChecklistTab({ conditions, onComplete }: { conditions: { label: string; done: boolean; required: boolean }[]; onComplete: () => void }) {
    const allRequiredDone = conditions.filter(c => c.required).every(c => c.done);

    return (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
            <View style={{ backgroundColor: Colors.card, borderRadius: 14, padding: 20, marginBottom: 20, elevation: 1, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } }}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: Colors.primaryNavy, marginBottom: 6 }}>Checkout Readiness</Text>
                <Text style={{ fontSize: 13, color: Colors.textSecondary, marginBottom: 16 }}>Review these requirements before completing the visit.</Text>

                {conditions.map((item, i) => (
                    <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: Colors.border }}>
                        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: item.done ? Colors.tealLightBg : Colors.dangerLight, justifyContent: 'center', alignItems: 'center' }}>
                            <Feather name={item.done ? 'check' : 'x'} size={14} color={item.done ? Colors.primaryTeal : Colors.danger} />
                        </View>
                        <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: Colors.textPrimary }}>
                            {item.label}
                            {!item.required && <Text style={{ color: Colors.textSecondary, fontWeight: '400' }}> (Optional)</Text>}
                        </Text>
                    </View>
                ))}
            </View>

            <TouchableOpacity
                onPress={onComplete}
                disabled={!allRequiredDone}
                style={{
                    backgroundColor: allRequiredDone ? Colors.primaryNavy : Colors.border,
                    borderRadius: 14, height: 54, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10
                }}
            >
                {allRequiredDone && <Feather name="check-circle" size={18} color="#fff" />}
                <Text style={{ fontSize: 16, fontWeight: '700', color: allRequiredDone ? '#fff' : Colors.textSecondary }}>
                    {allRequiredDone ? 'Complete Visit' : 'Resolve red items first'}
                </Text>
            </TouchableOpacity>
        </ScrollView>
    );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

const TABS: { key: TabName; label: string; icon: string }[] = [
    { key: 'overview', label: 'Overview', icon: 'home' },
    { key: 'voicenote', label: 'Voice Note', icon: 'mic' },
    { key: 'meds', label: 'Meds', icon: 'thermometer' },
    { key: 'photos', label: 'Photos', icon: 'camera' },
    { key: 'checklist', label: 'Checklist', icon: 'check-square' },
];

export default function ActiveVisitScreen() {
    const { visitId } = useLocalSearchParams<{ visitId: string }>();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<TabName>('overview');

    // Data
    const [clientName, setClientName] = useState('Loading…');
    const [checkInTime] = useState(Date.now() - 1500000); // mock 25 mins ago
    const [photos, setPhotos] = useState<PhotoRecord[]>([]);

    // Med readiness
    const [pendingMedsCount, setPendingMedsCount] = useState(0);

    // Note readiness
    const [noteFinalised, setNoteFinalised] = useState(false);
    const [hasAnomaly, setHasAnomaly] = useState(false);

    useEffect(() => {
        const load = async () => {
            if (!visitId) return;
            try {
                const dbVisit = await getVisitById(visitId);
                if (dbVisit) setClientName(dbVisit.clientName);

                // Polling for readiness checks (in a real app, use WatermelonDB observables)
                const interval = setInterval(async () => {
                    const meds = await getMedicationsForVisit(visitId);
                    setPendingMedsCount(meds.filter(m => m.status === 'pending').length);
                    const note = await getVisitNote(visitId);
                    setNoteFinalised(!!note && !!note.isFinalised);
                    // Mock anomaly status check based on note content for now
                    if (note && note.pain && note.pain.toLowerCase().includes('severe')) {
                        setHasAnomaly(true); // would track "responded to" status separately
                    } else {
                        setHasAnomaly(false);
                    }
                }, 2000);
                return () => clearInterval(interval);
            } catch {
                setClientName('Jane Worker');
            }
        };
        load();
    }, [visitId]);

    const conditions = [
        { label: 'Visit note submitted', done: noteFinalised, required: true },
        { label: 'Medication checklist complete', done: pendingMedsCount === 0, required: true },
        { label: 'Anomalies responded to', done: !hasAnomaly, required: true },
        { label: 'Skin photo', done: photos.some(p => p.category === 'Skin Integrity'), required: false },
        { label: 'Client signature', done: true, required: false }, // Mock signed
    ];

    const handlePhotoAdd = (uri: string, category: PhotoRecord['category']) => {
        setPhotos(p => [...p, { id: Date.now().toString(), uri, timestamp: Date.now(), category, caption: '' }]);
    };
    const handlePhotoDelete = (id: string) => setPhotos(p => p.filter(x => x.id !== id));
    const handleCaptionUpdate = (id: string, caption: string) => setPhotos(p => p.map(x => x.id === id ? { ...x, caption } : x));

    return (
        <View style={{ flex: 1, backgroundColor: Colors.surface }}>
            {/* ── PERSISTENT TOP BAR ────────────────────────────────────── */}
            <View style={{
                backgroundColor: Colors.surface, paddingTop: Platform.OS === 'ios' ? 54 : 24,
                paddingHorizontal: 16, paddingBottom: 14,
                borderBottomWidth: 1, borderBottomColor: Colors.border,
                flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'
            }}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: Colors.primaryNavy, flex: 1 }} numberOfLines={1}>
                    {clientName}
                </Text>

                <View style={{ flex: 1, alignItems: 'center' }}>
                    <LiveTimer checkInTime={checkInTime} />
                </View>

                <View style={{ flex: 1, alignItems: 'flex-end' }}>
                    <TouchableOpacity
                        onPress={() => router.push(`/report-incident/${visitId}` as any)}
                        style={{ backgroundColor: Colors.danger, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}
                    >
                        <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Flag Incident</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* ── TAB CONTENT ───────────────────────────────────────────── */}
            <View style={{ flex: 1 }}>
                {activeTab === 'overview' && <OverviewTab clientName={clientName} />}
                {activeTab === 'voicenote' && <VoiceNote visitId={visitId ?? ''} />}
                {activeTab === 'meds' && <MedicationChecklist visitId={visitId ?? ''} />}
                {activeTab === 'photos' && <PhotosTab photos={photos} onAddPhoto={handlePhotoAdd} onDeletePhoto={handlePhotoDelete} onUpdateCaption={handleCaptionUpdate} />}
                {activeTab === 'checklist' && <ChecklistTab conditions={conditions} onComplete={() => router.replace(`/visit-summary/${visitId}` as any)} />}
            </View>

            {/* ── BOTTOM TAB BAR ────────────────────────────────────────── */}
            <View style={{
                flexDirection: 'row', backgroundColor: Colors.card,
                borderTopWidth: 1, borderTopColor: Colors.border,
                paddingBottom: Platform.OS === 'ios' ? 24 : 10, paddingTop: 8
            }}>
                {TABS.map(tab => {
                    const isActive = activeTab === tab.key;
                    const isMedsAlert = tab.key === 'meds' && pendingMedsCount > 0;
                    return (
                        <TouchableOpacity
                            key={tab.key}
                            onPress={() => setActiveTab(tab.key)}
                            style={{ flex: 1, alignItems: 'center', paddingVertical: 4, position: 'relative' }}
                        >
                            <View style={{ position: 'relative' }}>
                                <Feather name={tab.icon as any} size={22} color={isActive ? '#2DB99A' : Colors.textSecondary} />
                                {isMedsAlert && (
                                    <View style={{ position: 'absolute', top: -4, right: -4, width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.danger }} />
                                )}
                            </View>
                            <Text style={{ fontSize: 10, fontWeight: '600', marginTop: 4, color: isActive ? '#2DB99A' : Colors.textSecondary }}>
                                {tab.label}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
}
