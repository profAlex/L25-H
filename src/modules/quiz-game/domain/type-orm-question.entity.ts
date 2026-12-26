import { BaseDBEntity } from '../../../core/postgres_db_entities/baseDBEntity';
import { Check, Column, Entity } from 'typeorm';
import { SQLQuestion } from './domain-sql-question.entity';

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

    static fromDomainToEntity(domainQuestion: SQLQuestion): Question {
        const question = new Question();

        question.id = domainQuestion.id;
        question.body = domainQuestion.body;
        question.correct_answers = [...domainQuestion.correctAnswers];
        question.published = domainQuestion.published;

        question.created_at = domainQuestion.createdAt
            ? new Date(domainQuestion.createdAt)
            : new Date();
        question.updated_at = domainQuestion.updatedAt
            ? new Date(domainQuestion.updatedAt)
            : new Date();
        question.deleted_at = domainQuestion.deletedAt
            ? new Date(domainQuestion.deletedAt)
            : null;

        return question;
    }

    toDomain(): SQLQuestion {
        return SQLQuestion.reconstructInstance({
            id: this.id,
            body: this.body,
            correctAnswers: this.correct_answers,
            published: this.published,
            createdAt: this.created_at,
            updatedAt: this.updated_at,
            deletedAt: this.deleted_at,
        });
    }
}
