import { database } from '../db';
import Visit from '../db/models/Visit';

export const syncTodayVisits = async () => {
    // Fake API delay to simulate network sync
    await new Promise(resolve => setTimeout(resolve, 1500));

    const visitsCollection = database.collections.get<Visit>('visits');
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    const existing = await visitsCollection.query().fetch();
    if (existing.length > 0) return true; // Already seeded for demo purposes

    await database.write(async () => {
        // Create 2 mock visits to match the screenshot spec closely
        await visitsCollection.create(visit => {
            visit.clientId = '1';
            visit.clientName = 'Margaret Thatch';
            visit.clientAddress = '123 Maple Street, Springfield, IL 62704';
            visit.serviceType = 'Personal Care';
            visit.scheduledStart = todayMidnight + 10 * 60 * 60 * 1000; // 10:00 AM
            visit.scheduledEnd = todayMidnight + 11.5 * 60 * 60 * 1000; // 11:30 AM
            visit.status = 'upcoming';
            visit.isSynced = true;
        });

        await visitsCollection.create(visit => {
            visit.clientId = '2';
            visit.clientName = 'John Doe';
            visit.clientAddress = '892 Oak Avenue, Apt 4B';
            visit.serviceType = 'Medication Assist';
            visit.scheduledStart = todayMidnight + 8 * 60 * 60 * 1000; // 8:00 AM
            visit.scheduledEnd = todayMidnight + 8.5 * 60 * 60 * 1000; // 8:30 AM
            visit.status = 'completed';
            visit.isSynced = true;
        });
    });

    return true;
};
