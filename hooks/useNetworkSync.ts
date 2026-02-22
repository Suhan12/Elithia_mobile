import NetInfo from '@react-native-community/netinfo';
import { useCallback, useEffect, useRef, useState } from 'react';
import { database, getPendingSyncItems } from '../db';
import { api } from '../services/api';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

interface SyncState {
    status: SyncStatus;
    pendingCount: number;
    lastSyncedAt: Date | null;
    errorMessage: string | null;
}

const RETRY_DELAYS = [2000, 5000, 15000, 30000]; // exponential back-off

export function useNetworkSync(): SyncState {
    const [syncState, setSyncState] = useState<SyncState>({
        status: 'idle',
        pendingCount: 0,
        lastSyncedAt: null,
        errorMessage: null,
    });

    const isSyncingRef = useRef(false);
    const retryCountRef = useRef(0);
    const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Count pending items and keep state updated
    const refreshPendingCount = useCallback(async () => {
        try {
            const items = await getPendingSyncItems();
            setSyncState(prev => ({ ...prev, pendingCount: items.length }));
        } catch {
            // DB unavailable
        }
    }, []);

    // Core flush function: processes one item at a time from sync_queue
    const flushQueue = useCallback(async () => {
        if (isSyncingRef.current || !database) return;
        isSyncingRef.current = true;

        try {
            const items = await getPendingSyncItems();
            if (items.length === 0) {
                setSyncState(prev => ({
                    ...prev,
                    status: 'synced',
                    pendingCount: 0,
                    lastSyncedAt: new Date(),
                    errorMessage: null,
                }));
                isSyncingRef.current = false;
                retryCountRef.current = 0;
                return;
            }

            setSyncState(prev => ({ ...prev, status: 'syncing', pendingCount: items.length }));

            let allSucceeded = true;

            for (const item of items) {
                try {
                    const payload = JSON.parse((item as any)._raw.payload ?? '{}');
                    const entityType = (item as any)._raw.entity_type;
                    const entityId = (item as any)._raw.entity_id;
                    const operation = (item as any)._raw.operation;

                    // Map entity type + operation → API endpoint
                    if (entityType === 'visit' && operation === 'check_in') {
                        await api.post(`/visits/${entityId}/check-in`, payload);
                    } else if (entityType === 'visit' && operation === 'check_out') {
                        await api.post(`/visits/${entityId}/check-out`, payload);
                    } else if (entityType === 'visit_note' && operation === 'upsert') {
                        await api.put(`/visits/${entityId}/note`, payload);
                    } else if (entityType === 'medication' && operation === 'update') {
                        await api.put(`/medications/${entityId}`, payload);
                    } else if (entityType === 'incident' && operation === 'create') {
                        await api.post('/incidents', payload);
                    }

                    // Success: delete item from queue and mark records as synced
                    await database.write(async () => {
                        await item.destroyPermanently();
                        // Mark the actual record as synced
                        try {
                            if (entityType === 'visit') {
                                const visit = await database.get('visits').find(entityId);
                                await (visit as any).update((v: any) => { v._raw.is_synced = true; });
                            } else if (entityType === 'visit_note') {
                                const notes = await database.get('visit_notes').query().fetch();
                                const note = notes.find((n: any) => n._raw.visit_id === entityId);
                                if (note) await (note as any).update((n: any) => { n._raw.is_synced = true; });
                            } else if (entityType === 'medication') {
                                const med = await database.get('medications').find(entityId);
                                await (med as any).update((m: any) => { m._raw.is_synced = true; });
                            } else if (entityType === 'incident') {
                                const incident = await database.get('incidents').find(entityId);
                                await (incident as any).update((i: any) => { i._raw.is_synced = true; });
                            }
                        } catch { /* record may not exist locally */ }
                    });
                } catch (err: any) {
                    // Mark retry attempts on the queue item
                    allSucceeded = false;
                    try {
                        await database.write(async () => {
                            await item.update((q: any) => {
                                q._raw.attempts = (q._raw.attempts || 0) + 1;
                            });
                        });
                    } catch { /* ignore */ }
                }
            }

            const remaining = await getPendingSyncItems();

            if (allSucceeded || remaining.length === 0) {
                setSyncState(prev => ({
                    ...prev,
                    status: 'synced',
                    pendingCount: remaining.length,
                    lastSyncedAt: new Date(),
                    errorMessage: null,
                }));
                retryCountRef.current = 0;
            } else {
                // Some failed — schedule retry with backoff
                const delay = RETRY_DELAYS[Math.min(retryCountRef.current, RETRY_DELAYS.length - 1)];
                retryCountRef.current++;
                setSyncState(prev => ({
                    ...prev,
                    status: 'error',
                    pendingCount: remaining.length,
                    errorMessage: `${remaining.length} item(s) failed to sync. Retrying in ${delay / 1000}s…`,
                }));
                retryTimerRef.current = setTimeout(() => {
                    isSyncingRef.current = false;
                    flushQueue();
                }, delay);
            }
        } catch (e: any) {
            setSyncState(prev => ({
                ...prev,
                status: 'error',
                errorMessage: 'Sync failed. Will retry when connection improves.',
            }));
        } finally {
            if (!retryTimerRef.current) {
                isSyncingRef.current = false;
            }
        }
    }, []);

    // Listen for network changes
    useEffect(() => {
        refreshPendingCount();

        const unsubscribe = NetInfo.addEventListener(state => {
            const isConnected = !!state.isConnected && !!state.isInternetReachable;

            if (!isConnected) {
                setSyncState(prev => ({ ...prev, status: 'offline' }));
                // Cancel any pending retry
                if (retryTimerRef.current) {
                    clearTimeout(retryTimerRef.current);
                    retryTimerRef.current = null;
                    isSyncingRef.current = false;
                }
            } else if (isConnected) {
                // Just came online — flush immediately
                if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
                retryTimerRef.current = null;
                isSyncingRef.current = false;
                setSyncState(prev => ({ ...prev, status: 'idle' }));
                flushQueue();
            }
        });

        // Initial flush on mount
        flushQueue();

        return () => {
            unsubscribe();
            if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
        };
    }, [flushQueue, refreshPendingCount]);

    return syncState;
}
