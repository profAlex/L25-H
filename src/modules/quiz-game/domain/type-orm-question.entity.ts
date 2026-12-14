import { BaseDBEntity } from '../../../core/postgres_db_entities/baseDBEntity';
import { Check, Column, Entity } from 'typeorm';
import { SQLQuestion } from './sql-question.entity';

@Entity('questions')
@Check(`char_length("body") >= 10`)
export class Question extends BaseDBEntity {
    @Column({ type: 'varchar', length: 500, nullable: false })
    body: string;

    // @Column({ type: 'text', array: true, nullable: false })
    @Column({ type: 'jsonb', default: '[]', nullable: false })
    correct_answers: string[];

    @Column({ type: 'boolean', default: false, nullable: false })
    published: boolean;


    static fromDomainToEntity(domainQuestion: SQLQuestion) :Question {
        const question = new Question();

        question.body = domainQuestion.body;
        question.correct_answers = [...domainQuestion.correct_answers];
        question.published = domainQuestion.published;

        question.created_at = domainQuestion.created_at ? new Date(domainQuestion.created_at) : new Date();
        question.updated_at = domainQuestion.updated_at ? new Date(domainQuestion.updated_at) : new Date();
        question.deleted_at = domainQuestion.deleted_at ? new Date(domainQuestion.deleted_at) : null;

        return question;
    }

    toDomain():SQLQuestion{
        return SQLQuestion.reconstructInstance({
            id: this.id,
            body: this.body,
            correct_answers: this.correct_answers,
            published: this.published,
            created_at: this.created_at,
            updated_at: this.updated_at,
            deleted_at: this.deleted_at,
        })

    }
}