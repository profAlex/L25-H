import { Question } from '../../domain/type-orm-question.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Blog } from '../../../bloggers-platform/blogs/domain/type-orm-blog.entity';
import { SQLQuestionViewDto, SQLRawQuestionData } from '../../api/view-dto/question.view-dto';

@Injectable()
export class QuestionsQueryRepository {
    constructor(
        @InjectRepository(Question)
        private readonly questionRepository: Repository<Question>,
    ) {
    }

    async SQLgetQuestionById(questionId: string): Promise<SQLQuestionViewDto | null> {
        const queryBuilder = this.questionRepository.createQueryBuilder('q');

        const questionRow = await queryBuilder
            .where('q.deleted_at IS NULL')
            .andWhere('q.id = :passedQuestionId', {passedQuestionId: questionId})
            .select([
                `q.id AS "id"`,
                `q.body AS "body"`,
                `q.correct_answers AS "correctAnswers"`,
                `q.published AS "published"`,
                `q.created_at AS "createdAt"`,
                `q.updated_at AS "updatedAt"`,
            ])
            .getRawOne<SQLRawQuestionData>();

        if (!questionRow) {
            return null;
        }

        return SQLQuestionViewDto.mapFromDbRaw(questionRow);
    }
}