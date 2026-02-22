import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
import { schema } from './schema';
import Visit from './models/Visit';
import VisitNote from './models/VisitNote';
import Medication from './models/Medication';
import Incident from './models/Incident';
import SyncQueue from './models/SyncQueue';
import { Q } from '@nozbe/watermelondb';

const adapter = new SQLiteAdapter({
    schema,
    jsi: true, // Optional, but usually recommended
    onSetUpError: error => {
        // Database failed to load
        console.error('WatermelonDB Setup Error', error);
    }
});

export const database = new Database({
    adapter,
    modelClasses: [
        Visit,
        VisitNote,
        Medication,
        Incident,
        SyncQueue,
    ],
});

// Helper functions as requested
export const getVisitsForToday = async () => {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfDay = startOfDay + 24 * 60 * 60 * 1000;

    return await database.get<Visit>('visits').query(
        Q.where('scheduled_start', Q.between(startOfDay, endOfDay)),
        Q.sortBy('scheduled_start', Q.asc)
    ).fetch();
};

export const observeVisitsForToday = () => {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfDay = startOfDay + 24 * 60 * 60 * 1000;

    return database.get<Visit>('visits').query(
        Q.where('scheduled_start', Q.between(startOfDay, endOfDay)),
        Q.sortBy('scheduled_start', Q.asc)
    ).observe();
};

export const getVisitById = async (id: string) => {
    try {
        return await database.get<Visit>('visits').find(id);
    } catch (e) {
        return null;
    }
};

export const getVisitNote = async (visitId: string) => {
    const notes = await database.get<VisitNote>('visit_notes').query(
        Q.where('visit_id', visitId)
    ).fetch();
    return notes.length > 0 ? notes[0] : null;
};

export const getMedicationsForVisit = async (visitId: string) => {
    return await database.get<Medication>('medications').query(
        Q.where('visit_id', visitId)
    ).fetch();
};
