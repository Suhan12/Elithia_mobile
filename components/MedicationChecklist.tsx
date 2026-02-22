import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Colors } from '../constants/colors';
import { getMedicationsForVisit, updateMedicationStatus } from '../db';

export interface MedItem {
    id: string;
    name: string;
    dose: string;
    status: 'pending' | 'administered' | 'refused' | 'unavailable' | 'missed';
    reason?: string;
}

export function MedicationChecklist({ visitId }: { visitId: string }) {
    const [meds, setMeds] = useState<MedItem[]>([]);
    const [activeMed, setActiveMed] = useState<MedItem | null>(null);

    useEffect(() => {
        const load = async () => {
            try {
                const results = await getMedicationsForVisit(visitId);
                setMeds(results.map(m => ({ id: m.id, name: m.name, dose: m.dose, status: m.status, reason: m.reason })));
            } catch {
                // mock
                setMeds([
                    { id: 'm1', name: 'Metformin', dose: '500mg — with food', status: 'pending' },
                    { id: 'm2', name: 'Atorvastatin', dose: '20mg — evening', status: 'pending' },
                ]);
            }
        };
        load();
    }, [visitId]);

    const handleSave = async (id: string, status: MedItem['status'], reason: string) => {
        try {
            await updateMedicationStatus(id, status, reason);
        } catch { /* DB offline okay */ }
        setMeds(prev => prev.map(m => m.id === id ? { ...m, status, reason } : m));
        setActiveMed(null);
    };

    const pendingCount = meds.filter(m => m.status === 'pending').length;

    const MedStatusBadge = ({ status }: { status: MedItem['status'] }) => {
        const cfg: Record<string, { label: string; bg: string; color: string }> = {
            pending: { label: 'Pending', bg: Colors.border, color: Colors.textSecondary },
            administered: { label: 'Given ✓', bg: Colors.tealLightBg, color: Colors.primaryTeal },
            refused: { label: 'Refused', bg: Colors.dangerLight, color: Colors.danger },
            unavailable: { label: 'N/A', bg: Colors.warningLight, color: Colors.warning },
            missed: { label: 'Missed', bg: '#FEF3C7', color: '#92400E' },
        };
        const c = cfg[status] ?? cfg.pending;
        return (
            <View style={{ backgroundColor: c.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: c.color }}>{c.label}</Text>
            </View>
        );
    };

    return (
        <View style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
                {pendingCount > 0 && (
                    <View style={{ backgroundColor: Colors.warningLight, borderRadius: 12, padding: 12, flexDirection: 'row', gap: 8, marginBottom: 16 }}>
                        <Feather name="alert-circle" size={16} color={Colors.warning} />
                        <Text style={{ flex: 1, fontSize: 13, color: Colors.warning, fontWeight: '600' }}>
                            {pendingCount} medication{pendingCount > 1 ? 's' : ''} still requiring action
                        </Text>
                    </View>
                )}
                {meds.length === 0 && (
                    <View style={{ alignItems: 'center', paddingVertical: 48 }}>
                        <Feather name="check-circle" size={40} color={Colors.primaryTeal} />
                        <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.primaryNavy, marginTop: 12 }}>No medications due</Text>
                    </View>
                )}
                {meds.map(med => (
                    <TouchableOpacity
                        key={med.id}
                        onPress={() => setActiveMed(med)}
                        activeOpacity={med.status === 'pending' ? 0.8 : 0.6}
                        style={{
                            backgroundColor: Colors.card, borderRadius: 14, padding: 16, marginBottom: 12,
                            elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
                            borderLeftWidth: 4,
                            borderLeftColor: med.status === 'pending' ? Colors.warning : med.status === 'administered' ? Colors.primaryTeal : Colors.danger,
                        }}
                    >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.textPrimary }}>{med.name}</Text>
                                <Text style={{ fontSize: 13, color: Colors.textSecondary, marginTop: 2 }}>{med.dose}</Text>
                                {med.reason ? (
                                    <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 4, fontStyle: 'italic' }}>
                                        Reason: {med.reason}
                                    </Text>
                                ) : null}
                            </View>
                            <MedStatusBadge status={med.status} />
                        </View>
                        {med.status === 'pending' && (
                            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                                <TouchableOpacity
                                    onPress={() => setActiveMed(med)}
                                    style={{ flex: 1, backgroundColor: Colors.primaryTeal, borderRadius: 10, paddingVertical: 8, alignItems: 'center' }}
                                >
                                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#fff' }}>Action Medication</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {/* Action Sheet Modal */}
            {activeMed && (
                <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 100 }}>
                    <TouchableOpacity
                        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }}
                        activeOpacity={1}
                        onPress={() => setActiveMed(null)}
                    />
                    <MedicationActionSheet
                        med={activeMed}
                        onClose={() => setActiveMed(null)}
                        onSave={handleSave}
                    />
                </View>
            )}
        </View>
    );
}

function MedicationActionSheet({ med, onClose, onSave }: {
    med: MedItem; onClose: () => void; onSave: (id: string, status: MedItem['status'], reason: string) => void;
}) {
    const [selectedStatus, setSelectedStatus] = useState<MedItem['status'] | ''>('');
    const [reason, setReason] = useState('');

    const STATUSES: { key: MedItem['status']; label: string; color: string; bg: string }[] = [
        { key: 'administered', label: '✓  Administered', color: Colors.primaryTeal, bg: Colors.tealLightBg },
        { key: 'refused', label: '✗  Client Refused', color: Colors.danger, bg: Colors.dangerLight },
        { key: 'unavailable', label: '—  Medication Unavailable', color: Colors.warning, bg: Colors.warningLight },
        { key: 'missed', label: '⚠  Missed / Not Given', color: '#92400E', bg: '#FEF3C7' },
    ];

    const requiresReason = ['refused', 'unavailable', 'missed'].includes(selectedStatus);

    return (
        <View style={{
            position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: Colors.card,
            borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40,
            elevation: 20, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 20, shadowOffset: { width: 0, height: -4 },
        }}>
            <View style={{ width: 40, height: 4, backgroundColor: Colors.border, borderRadius: 2, alignSelf: 'center', marginBottom: 20 }} />
            <Text style={{ fontSize: 18, fontWeight: '800', color: Colors.primaryNavy, marginBottom: 4 }}>{med.name}</Text>
            <Text style={{ fontSize: 13, color: Colors.textSecondary, marginBottom: 20 }}>{med.dose}</Text>

            {STATUSES.map(s => (
                <TouchableOpacity
                    key={s.key}
                    onPress={() => setSelectedStatus(s.key)}
                    style={{
                        flexDirection: 'row', alignItems: 'center', gap: 12,
                        backgroundColor: selectedStatus === s.key ? s.bg : Colors.surface,
                        borderWidth: 2, borderColor: selectedStatus === s.key ? s.color : Colors.border,
                        borderRadius: 12, padding: 14, marginBottom: 10,
                    }}
                >
                    <Text style={{ fontSize: 14, fontWeight: '700', color: selectedStatus === s.key ? s.color : Colors.textSecondary }}>{s.label}</Text>
                </TouchableOpacity>
            ))}

            {requiresReason && (
                <View style={{ marginTop: 4, marginBottom: 16 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textSecondary, marginBottom: 8 }}>REASON (required)</Text>
                    <TextInput
                        value={reason} onChangeText={setReason}
                        placeholder="Enter reason…"
                        placeholderTextColor={Colors.textSecondary}
                        multiline
                        style={{
                            backgroundColor: Colors.surface, borderRadius: 10, padding: 12,
                            borderWidth: 1, borderColor: Colors.border, fontSize: 14, color: Colors.textPrimary,
                            minHeight: 70, textAlignVertical: 'top',
                        }}
                    />
                </View>
            )}

            <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
                <TouchableOpacity onPress={onClose} style={{ flex: 1, height: 50, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ fontSize: 15, fontWeight: '600', color: Colors.textSecondary }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => {
                        if (!selectedStatus) { Alert.alert('Select an outcome', 'Please choose what happened with this medication.'); return; }
                        if (requiresReason && !reason.trim()) { Alert.alert('Reason required', 'Please provide a reason for this outcome.'); return; }
                        onSave(med.id, selectedStatus as MedItem['status'], reason);
                    }}
                    style={{ flex: 2, height: 50, borderRadius: 12, backgroundColor: Colors.primaryNavy, justifyContent: 'center', alignItems: 'center' }}
                >
                    <Text style={{ fontSize: 15, fontWeight: '700', color: '#fff' }}>Confirm</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}
