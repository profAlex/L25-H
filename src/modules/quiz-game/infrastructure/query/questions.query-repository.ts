import { Question } from '../../domain/type-orm-question.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Blog } from '../../../bloggers-platform/blogs/domain/type-orm-blog.entity';
import {
    SQLQuestionViewDto,
    SQLRawQuestionData,
} from '../../api/view-dto/question.view-dto';
import {
    GetQuestionsQueryParamsInputDto,
    PublishedStatus,
} from '../../api/input-dto/get-questions-query-params.input-dto';
import { PaginatedQuestionViewDto } from '../../api/view-dto/paginated-question.view-dto';
import { QuestionsSortBy } from '../../api/input-dto/questions-sort-by';

@Injectable()
export class QuestionsQueryRepository {
    constructor(
        @InjectRepository(Question)
        private readonly questionRepository: Repository<Question>,
    ) {}

    async SQLgetQuestionById(
        questionId: string,
    ): Promise<SQLQuestionViewDto | null> {
        const queryBuilder = this.questionRepository.createQueryBuilder('q');

        const questionRow = await queryBuilder
            .where('q.deleted_at IS NULL')
            .andWhere('q.id = :passedQuestionId', {
                passedQuestionId: questionId,
            })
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

    async SQLgetAllQuestions(
        queryParams: GetQuestionsQueryParamsInputDto,
    ): Promise<PaginatedQuestionViewDto> {
        const {
            pageNumber,
            pageSize,
            sortDirection,
            bodySearchTerm,
            publishedStatus,
            sortBy,
        } = queryParams;

        const queryBuilder = this.questionRepository.createQueryBuilder('q');

        // место для джоинов
        queryBuilder.where('q.deleted_at IS NULL')

        const totalCount = await queryBuilder.getCount();

        // это для упорядочивания по полям/колонкам
        const columnSortingMap: Record<QuestionsSortBy, string> = {
            [QuestionsSortBy.Body]: 'q.body',
            [QuestionsSortBy.Published]: 'q.published',
            [QuestionsSortBy.CreatedAt]: 'q.created_at',
            [QuestionsSortBy.UpdatedAt]: 'q.updated_at',
        };

        const sortByColumn = columnSortingMap[sortBy] || 'q.created_at';

        const sortByDirection = sortDirection && sortDirection.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
        queryBuilder.orderBy(sortByColumn, sortByDirection);

        // это для пагинации
        const skip = queryParams.calculateSkip();
        // queryBuilder.skip(skip).take(pageSize);
        queryBuilder.offset(skip);
        queryBuilder.limit(pageSize);

        // для выборки по условию published
        const publishedSearchMap: Record<PublishedStatus, string> = {
            [PublishedStatus.AllAvailable]: '(q.published = false OR q.published = true)',
            [PublishedStatus.Published]: 'q.published = true',
            [PublishedStatus.NotPublished]: 'q.published = false',
        };

        const searchByPublished = publishedSearchMap[publishedStatus] || 'q.published = false OR q.published = true';
        queryBuilder.andWhere(searchByPublished);
        queryBuilder.andWhere('q.body ILIKE :sentBodySearchTerm', {sentBodySearchTerm: `%${bodySearchTerm}%`});

        queryBuilder.select([
            'q.id AS "id"',
            'q.body AS "body"',
            'q.correct_answers AS "correctAnswers"',
            'q.published AS "published"',
            'q.created_at AS "createdAt"',
            'q.updated_at AS "updatedAt"',
        ]);

        const questionRows = await queryBuilder.getRawMany();

        if(!questionRows.length) {
            return PaginatedQuestionViewDto.mapToView({
                items:[],
                size: pageSize,
                page: pageNumber,
                totalCount: totalCount,
            });
        }

        const mappedQuestionsView = questionRows.map((row:any) => SQLQuestionViewDto.mapToView(row));
        return PaginatedQuestionViewDto.mapToView({
            items:mappedQuestionsView,
            size: pageSize,
            page: pageNumber,
            totalCount: totalCount,
        });
    }


    async SQLgetAllQuestions(
        queryParams: GetQuestionsQueryParamsInputDto,
    ): Promise<PaginatedQuestionViewDto> {
        const {
            pageNumber,
            pageSize,
            sortDirection,
            bodySearchTerm,
            publishedStatus,
            sortBy,
        } = queryParams;

        const queryBuilder = this.questionRepository.createQueryBuilder('q');

        queryBuilder.where('q.deleted_at IS NULL');

        // фильтры
        if (publishedStatus === PublishedStatus.Published) {
            queryBuilder.andWhere('q.published = :published', { published: true });
        } else if (publishedStatus === PublishedStatus.NotPublished) {
            queryBuilder.andWhere('q.published = :published', { published: false });
        }

        if (bodySearchTerm) {
            const escapedTerm = bodySearchTerm.replace(/[%_\\]/g, '\\$&');
            queryBuilder.andWhere('q.body ILIKE :sentBodySearchTerm', {
                sentBodySearchTerm: `%${escapedTerm}%`,
            });
        }

        // считаем totalCount уже с учётом фильтров
        const totalCount = await queryBuilder.getCount();

        // 3. Сортировка + tie-breaker для стабильной пагинации
        const columnSortingMap: Record<QuestionsSortBy, string> = {
            [QuestionsSortBy.Body]: 'q.body',
            [QuestionsSortBy.Published]: 'q.published',
            [QuestionsSortBy.CreatedAt]: 'q.created_at',
            [QuestionsSortBy.UpdatedAt]: 'q.updated_at',
        };

        const sortByColumn = columnSortingMap[sortBy] ?? 'q.created_at';
        const sortByDirection: 'ASC' | 'DESC' =
            sortDirection?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

        queryBuilder
            .orderBy(sortByColumn, sortByDirection)
            .addOrderBy('q.id', 'ASC');

        // 4. Пагинация и выборка нужных колонок
        const skip = queryParams.calculateSkip();
        queryBuilder.offset(skip).limit(pageSize);

        queryBuilder.select([
            'q.id AS "id"',
            'q.body AS "body"',
            'q.correct_answers AS "correctAnswers"',
            'q.published AS "published"',
            'q.created_at AS "createdAt"',
            'q.updated_at AS "updatedAt"',
        ]);

        const questionRows = await queryBuilder.getRawMany<SQLRawQuestionData>();

        const mappedQuestionsView = questionRows.map((row) =>
            SQLQuestionViewDto.mapFromDbRaw(row),
        );

        return PaginatedQuestionViewDto.mapToView({
            items: mappedQuestionsView,
            size: pageSize,
            page: pageNumber,
            totalCount,
        });
    }
}
