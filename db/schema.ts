import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const schema = appSchema({
    version: 1,
    tables: [
        tableSchema({
            name: 'visits',
            columns: [
                { name: 'client_id', type: 'string' },
                { name: 'client_name', type: 'string' },
                { name: 'client_address', type: 'string', isOptional: true },
                { name: 'scheduled_start', type: 'number' },
                { name: 'scheduled_end', type: 'number' },
                { name: 'service_type', type: 'string' },
                { name: 'status', type: 'string' }, // upcoming/active/completed
                { name: 'check_in_time', type: 'number', isOptional: true },
                { name: 'check_in_lat', type: 'number', isOptional: true },
                { name: 'check_in_lng', type: 'number', isOptional: true },
                { name: 'check_out_time', type: 'number', isOptional: true },
                { name: 'check_out_lat', type: 'number', isOptional: true },
                { name: 'check_out_lng', type: 'number', isOptional: true },
                { name: 'is_synced', type: 'boolean' },
                { name: 'synced_at', type: 'number', isOptional: true },
                { name: 'server_id', type: 'string', isOptional: true },
            ],
        }),
        tableSchema({
            name: 'visit_notes',
            columns: [
                { name: 'visit_id', type: 'string', isIndexed: true },
                { name: 'raw_transcript', type: 'string', isOptional: true },
                { name: 'mood', type: 'string', isOptional: true },
                { name: 'nutrition', type: 'string', isOptional: true },
                { name: 'pain', type: 'string', isOptional: true },
                { name: 'skin_integrity', type: 'string', isOptional: true },
                { name: 'mobility', type: 'string', isOptional: true },
                { name: 'medication_administered', type: 'string', isOptional: true },
                { name: 'behaviour', type: 'string', isOptional: true },
                { name: 'social_engagement', type: 'string', isOptional: true },
                { name: 'environment', type: 'string', isOptional: true },
                { name: 'general_observations', type: 'string', isOptional: true },
                { name: 'worker_concerns', type: 'string', isOptional: true },
                { name: 'is_finalised', type: 'boolean' },
                { name: 'is_synced', type: 'boolean' },
                { name: 'created_at', type: 'number' },
            ],
        }),
        tableSchema({
            name: 'medications',
            columns: [
                { name: 'visit_id', type: 'string', isIndexed: true },
                { name: 'name', type: 'string' },
                { name: 'dose', type: 'string' },
                { name: 'status', type: 'string' }, // pending/administered/refused/unavailable/missed
                { name: 'reason', type: 'string', isOptional: true },
                { name: 'actioned_at', type: 'number', isOptional: true },
                { name: 'is_synced', type: 'boolean' },
            ],
        }),
        tableSchema({
            name: 'incidents',
            columns: [
                { name: 'visit_id', type: 'string', isIndexed: true },
                { name: 'what_happened', type: 'string' },
                { name: 'who_involved', type: 'string' },
                { name: 'anyone_harmed', type: 'boolean' },
                { name: 'immediate_action', type: 'string' },
                { name: 'classification', type: 'string' }, // p1/p2/not_sirs/pending
                { name: 'classification_reason', type: 'string', isOptional: true },
                { name: 'status', type: 'string' },
                { name: 'submitted_at', type: 'number', isOptional: true },
                { name: 'is_synced', type: 'boolean' },
            ],
        }),
        tableSchema({
            name: 'sync_queue',
            columns: [
                { name: 'entity_type', type: 'string' },
                { name: 'entity_id', type: 'string' },
                { name: 'operation', type: 'string' }, // create/update
                { name: 'payload', type: 'string' }, // JSON string
                { name: 'created_at', type: 'number' },
                { name: 'attempts', type: 'number' },
            ],
        }),
    ],
});
