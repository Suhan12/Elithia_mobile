import { Database, Q } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
import Incident from './models/Incident';
import Medication from './models/Medication';
import SyncQueue from './models/SyncQueue';
import Visit from './models/Visit';
import VisitNote from './models/VisitNote';
import { schema } from './schema';

let database: Database | null = null;

try {
    const adapter = new SQLiteAdapter({
        schema,
        jsi: true,
        onSetUpError: error => {
            console.error('WatermelonDB Setup Error', error);
        }
    });

    database = new Database({
        adapter,
        modelClasses: [
            Visit,
            VisitNote,
            Medication,
            Incident,
            SyncQueue,
        ],
    });
} catch (e) {
    console.warn('[DB] WatermelonDB unavailable in this environment. Using in-memory fallback.', e);
}

export { database };

// ─── READ Helpers ─────────────────────────────────────────────────────────────

export const getVisitsForToday = async () => {
    if (!database) return [];
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfDay = startOfDay + 24 * 60 * 60 * 1000;
    return await database.get<Visit>('visits').query(
        Q.where('scheduled_start', Q.between(startOfDay, endOfDay))
    ).fetch();
};

export const getVisitById = async (id: string) => {
    if (!database) return null;
    try {
        return await database.get<Visit>('visits').find(id);
    } catch (e) {
        return null;
    }
};

export const getVisitNote = async (visitId: string) => {
    if (!database) return null;
    const notes = await database.get<VisitNote>('visit_notes').query(
        Q.where('visit_id', visitId)
    ).fetch();
    return notes.length > 0 ? notes[0] : null;
};

export const getMedicationsForVisit = async (visitId: string) => {
    if (!database) return [];
    return await database.get<Medication>('medications').query(
        Q.where('visit_id', visitId)
    ).fetch();
};

export const getIncidentsForVisit = async (visitId: string) => {
    if (!database) return [];
    return await database.get<Incident>('incidents').query(
        Q.where('visit_id', visitId)
    ).fetch();
};

export const getPendingSyncItems = async () => {
    if (!database) return [];
    return await database.get<SyncQueue>('sync_queue').query().fetch();
};

// ─── WRITE Helpers ─────────────────────────────────────────────────────────────

/**
 * Check in to a visit — sets status to 'active' and records GPS coords + time.
 */
export const checkInVisit = async (
    visitId: string,
    lat: number,
    lng: number
) => {
    if (!database) throw new Error('DB unavailable');
    const visit = await database.get<Visit>('visits').find(visitId);
    await database.write(async () => {
        await visit.update(v => {
            v.status = 'active';
            (v as any)._raw.check_in_time = Date.now();
            (v as any)._raw.check_in_lat = lat;
            (v as any)._raw.check_in_lng = lng;
            (v as any)._raw.is_synced = false;
        });
        // Queue for sync
        await database!.get<SyncQueue>('sync_queue').create(q => {
            (q as any)._raw.entity_type = 'visit';
            (q as any)._raw.entity_id = visitId;
            (q as any)._raw.operation = 'check_in';
            (q as any)._raw.payload = JSON.stringify({ lat, lng, time: Date.now() });
            (q as any)._raw.created_at = Date.now();
            (q as any)._raw.attempts = 0;
        });
    });
};

/**
 * Check out of a visit — marks completed, records GPS + time.
 */
export const checkOutVisit = async (
    visitId: string,
    lat: number,
    lng: number
) => {
    if (!database) throw new Error('DB unavailable');
    const visit = await database.get<Visit>('visits').find(visitId);
    await database.write(async () => {
        await visit.update(v => {
            v.status = 'completed';
            (v as any)._raw.check_out_time = Date.now();
            (v as any)._raw.check_out_lat = lat;
            (v as any)._raw.check_out_lng = lng;
            (v as any)._raw.is_synced = false;
        });
        await database!.get<SyncQueue>('sync_queue').create(q => {
            (q as any)._raw.entity_type = 'visit';
            (q as any)._raw.entity_id = visitId;
            (q as any)._raw.operation = 'check_out';
            (q as any)._raw.payload = JSON.stringify({ lat, lng, time: Date.now() });
            (q as any)._raw.created_at = Date.now();
            (q as any)._raw.attempts = 0;
        });
    });
};

/**
 * Create or update the visit note for a visit.
 */
export const upsertVisitNote = async (
    visitId: string,
    fields: Partial<{
        rawTranscript: string;
        mood: string;
        nutrition: string;
        pain: string;
        skinIntegrity: string;
        mobility: string;
        medicationAdministered: string;
        behaviour: string;
        socialEngagement: string;
        environment: string;
        generalObservations: string;
        workerConcerns: string;
        isFinalised: boolean;
    }>
) => {
    if (!database) throw new Error('DB unavailable');
    const existing = await getVisitNote(visitId);
    await database.write(async () => {
        if (existing) {
            await existing.update(n => {
                if (fields.rawTranscript !== undefined) (n as any)._raw.raw_transcript = fields.rawTranscript;
                if (fields.mood !== undefined) (n as any)._raw.mood = fields.mood;
                if (fields.nutrition !== undefined) (n as any)._raw.nutrition = fields.nutrition;
                if (fields.pain !== undefined) (n as any)._raw.pain = fields.pain;
                if (fields.skinIntegrity !== undefined) (n as any)._raw.skin_integrity = fields.skinIntegrity;
                if (fields.mobility !== undefined) (n as any)._raw.mobility = fields.mobility;
                if (fields.medicationAdministered !== undefined) (n as any)._raw.medication_administered = fields.medicationAdministered;
                if (fields.behaviour !== undefined) (n as any)._raw.behaviour = fields.behaviour;
                if (fields.socialEngagement !== undefined) (n as any)._raw.social_engagement = fields.socialEngagement;
                if (fields.environment !== undefined) (n as any)._raw.environment = fields.environment;
                if (fields.generalObservations !== undefined) (n as any)._raw.general_observations = fields.generalObservations;
                if (fields.workerConcerns !== undefined) (n as any)._raw.worker_concerns = fields.workerConcerns;
                if (fields.isFinalised !== undefined) (n as any)._raw.is_finalised = fields.isFinalised ? 1 : 0;
                (n as any)._raw.is_synced = false;
            });
        } else {
            await database!.get<VisitNote>('visit_notes').create(n => {
                (n as any)._raw.visit_id = visitId;
                (n as any)._raw.raw_transcript = fields.rawTranscript ?? '';
                (n as any)._raw.mood = fields.mood ?? '';
                (n as any)._raw.nutrition = fields.nutrition ?? '';
                (n as any)._raw.pain = fields.pain ?? '';
                (n as any)._raw.skin_integrity = fields.skinIntegrity ?? '';
                (n as any)._raw.mobility = fields.mobility ?? '';
                (n as any)._raw.medication_administered = fields.medicationAdministered ?? '';
                (n as any)._raw.behaviour = fields.behaviour ?? '';
                (n as any)._raw.social_engagement = fields.socialEngagement ?? '';
                (n as any)._raw.environment = fields.environment ?? '';
                (n as any)._raw.general_observations = fields.generalObservations ?? '';
                (n as any)._raw.worker_concerns = fields.workerConcerns ?? '';
                (n as any)._raw.is_finalised = fields.isFinalised ? 1 : 0;
                (n as any)._raw.is_synced = false;
                (n as any)._raw.created_at = Date.now();
            });
        }
        // Queue for sync
        await database!.get<SyncQueue>('sync_queue').create(q => {
            (q as any)._raw.entity_type = 'visit_note';
            (q as any)._raw.entity_id = visitId;
            (q as any)._raw.operation = 'upsert';
            (q as any)._raw.payload = JSON.stringify(fields);
            (q as any)._raw.created_at = Date.now();
            (q as any)._raw.attempts = 0;
        });
    });
};

/**
 * Update a single medication's status.
 */
export const updateMedicationStatus = async (
    medicationId: string,
    status: 'administered' | 'refused' | 'unavailable' | 'missed',
    reason?: string
) => {
    if (!database) throw new Error('DB unavailable');
    const med = await database.get<Medication>('medications').find(medicationId);
    await database.write(async () => {
        await med.update(m => {
            (m as any)._raw.status = status;
            (m as any)._raw.reason = reason ?? '';
            (m as any)._raw.actioned_at = Date.now();
            (m as any)._raw.is_synced = false;
        });
        await database!.get<SyncQueue>('sync_queue').create(q => {
            (q as any)._raw.entity_type = 'medication';
            (q as any)._raw.entity_id = medicationId;
            (q as any)._raw.operation = 'update';
            (q as any)._raw.payload = JSON.stringify({ status, reason });
            (q as any)._raw.created_at = Date.now();
            (q as any)._raw.attempts = 0;
        });
    });
};

/**
 * Create a new incident report.
 */
export const createIncident = async (incidentData: {
    visitId: string;
    whatHappened: string;
    whoInvolved: string;
    anyoneHarmed: boolean;
    immediateAction: string;
    classification: 'p1' | 'p2' | 'not_sirs' | 'pending';
    classificationReason?: string;
}) => {
    if (!database) throw new Error('DB unavailable');
    let createdId = '';
    await database.write(async () => {
        const incident = await database!.get<Incident>('incidents').create(i => {
            (i as any)._raw.visit_id = incidentData.visitId;
            (i as any)._raw.what_happened = incidentData.whatHappened;
            (i as any)._raw.who_involved = incidentData.whoInvolved;
            (i as any)._raw.anyone_harmed = incidentData.anyoneHarmed ? 1 : 0;
            (i as any)._raw.immediate_action = incidentData.immediateAction;
            (i as any)._raw.classification = incidentData.classification;
            (i as any)._raw.classification_reason = incidentData.classificationReason ?? '';
            (i as any)._raw.status = 'submitted';
            (i as any)._raw.submitted_at = Date.now();
            (i as any)._raw.is_synced = false;
        });
        createdId = incident.id;
        await database!.get<SyncQueue>('sync_queue').create(q => {
            (q as any)._raw.entity_type = 'incident';
            (q as any)._raw.entity_id = createdId;
            (q as any)._raw.operation = 'create';
            (q as any)._raw.payload = JSON.stringify(incidentData);
            (q as any)._raw.created_at = Date.now();
            (q as any)._raw.attempts = 0;
        });
    });
    return createdId;
};
