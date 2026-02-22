import { Model } from '@nozbe/watermelondb';
import { field, date, relation } from '@nozbe/watermelondb/decorators';
import Visit from './Visit';

export default class Incident extends Model {
    static table = 'incidents';

    static associations = {
        visits: { type: 'belongs_to', key: 'visit_id' },
    } as const;

    @relation('visits', 'visit_id') visit!: Visit;

    @field('what_happened') whatHappened!: string;
    @field('who_involved') whoInvolved!: string;
    @field('anyone_harmed') anyoneHarmed!: boolean;
    @field('immediate_action') immediateAction!: string;
    @field('classification') classification!: 'p1' | 'p2' | 'not_sirs' | 'pending';
    @field('classification_reason') classificationReason?: string;
    @field('status') status!: string;
    @date('submitted_at') submittedAt?: number;
    @field('is_synced') isSynced!: boolean;
}
