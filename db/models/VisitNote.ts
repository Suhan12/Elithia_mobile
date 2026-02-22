import { Model } from '@nozbe/watermelondb';
import { field, date, relation, readonly } from '@nozbe/watermelondb/decorators';
import Visit from './Visit';

export default class VisitNote extends Model {
    static table = 'visit_notes';

    static associations = {
        visits: { type: 'belongs_to', key: 'visit_id' },
    } as const;

    @relation('visits', 'visit_id') visit!: Visit;

    @field('raw_transcript') rawTranscript?: string;
    @field('mood') mood?: string;
    @field('nutrition') nutrition?: string;
    @field('pain') pain?: string;
    @field('skin_integrity') skinIntegrity?: string;
    @field('mobility') mobility?: string;
    @field('medication_administered') medicationAdministered?: string;
    @field('behaviour') behaviour?: string;
    @field('social_engagement') socialEngagement?: string;
    @field('environment') environment?: string;
    @field('general_observations') generalObservations?: string;
    @field('worker_concerns') workerConcerns?: string;

    @field('is_finalised') isFinalised!: boolean;
    @field('is_synced') isSynced!: boolean;

    @readonly @date('created_at') createdAt!: number;
}
