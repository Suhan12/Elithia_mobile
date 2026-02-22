import { Model } from '@nozbe/watermelondb';
import { field, date, relation } from '@nozbe/watermelondb/decorators';
import Visit from './Visit';

export default class Medication extends Model {
    static table = 'medications';

    static associations = {
        visits: { type: 'belongs_to', key: 'visit_id' },
    } as const;

    @relation('visits', 'visit_id') visit!: Visit;

    @field('name') name!: string;
    @field('dose') dose!: string;
    @field('status') status!: 'pending' | 'administered' | 'refused' | 'unavailable' | 'missed';
    @field('reason') reason?: string;
    @date('actioned_at') actionedAt?: number;
    @field('is_synced') isSynced!: boolean;
}
