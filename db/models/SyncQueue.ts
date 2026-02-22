import { Model } from '@nozbe/watermelondb';
import { field, date } from '@nozbe/watermelondb/decorators';

export default class SyncQueue extends Model {
    static table = 'sync_queue';

    @field('entity_type') entityType!: string;
    @field('entity_id') entityId!: string;
    @field('operation') operation!: 'create' | 'update';
    @field('payload') payload!: string; // JSON string
    @date('created_at') createdAt!: number;
    @field('attempts') attempts!: number;
}
