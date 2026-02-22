import { Model } from '@nozbe/watermelondb';
import { field, date, readonly, relation, children } from '@nozbe/watermelondb/decorators';

export default class Visit extends Model {
    static table = 'visits';

    static associations = {
        visit_notes: { type: 'has_many', foreignKey: 'visit_id' },
        medications: { type: 'has_many', foreignKey: 'visit_id' },
        incidents: { type: 'has_many', foreignKey: 'visit_id' },
    } as const;

    @field('client_id') clientId!: string;
    @field('client_name') clientName!: string;
    @field('client_address') clientAddress?: string;
    @date('scheduled_start') scheduledStart!: number;
    @date('scheduled_end') scheduledEnd!: number;
    @field('service_type') serviceType!: string;
    @field('status') status!: 'upcoming' | 'active' | 'completed';
    @date('check_in_time') checkInTime?: number;
    @field('check_in_lat') checkInLat?: number;
    @field('check_in_lng') checkInLng?: number;
    @date('check_out_time') checkOutTime?: number;
    @field('check_out_lat') checkOutLat?: number;
    @field('check_out_lng') checkOutLng?: number;
    @field('is_synced') isSynced!: boolean;
    @date('synced_at') syncedAt?: number;
    @field('server_id') serverId?: string;

    @children('visit_notes') notes!: any;
    @children('medications') medications!: any;
    @children('incidents') incidents!: any;
}
