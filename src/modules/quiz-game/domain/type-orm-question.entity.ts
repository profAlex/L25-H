import { BaseDBEntity } from '../../../core/postgres_db_entities/baseDBEntity';
import { Check, Column, Entity } from 'typeorm';

@Entity('questions')
@Check(`char_length("body") >= 60`)
export class Question extends BaseDBEntity {
    @Column({ type: 'varchar', length: 500, nullable: false })
    body: string;

    // @Column({ type: 'text', array: true, nullable: false })
    @Column({ type: 'jsonb', default: '[]', nullable: false })
    correct_answers: string[];

    @Column({ type: 'boolean', default: false, nullable: false })
    published: boolean;
}