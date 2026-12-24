import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { PaginatedQuestionViewDto } from '../../api/view-dto/paginated-question.view-dto';
import { QuestionsQueryRepository } from '../../infrastructure/query/questions.query-repository';
import { GetQuestionsQueryParamsInputDto } from '../../api/input-dto/get-questions-query-params.input-dto';

export class GetAllQuestionsQuery extends Query<PaginatedQuestionViewDto> {
    constructor(public readonly queryParams: GetQuestionsQueryParamsInputDto) {
        super();
    }
}

@QueryHandler(GetAllQuestionsQuery)
export class GetAllQuestionsQueryHandler
    implements IQueryHandler<GetAllQuestionsQuery>
{
    constructor(
        private readonly questionsQueryRepository: QuestionsQueryRepository,
    ) {}

    async execute(query: GetAllQuestionsQuery): Promise<PaginatedQuestionViewDto> {

        return this.questionsQueryRepository.SQLgetAllQuestions(query.queryParams);
    }
}