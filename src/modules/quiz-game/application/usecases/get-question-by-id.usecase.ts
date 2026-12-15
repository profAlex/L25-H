import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { SQLQuestionViewDto } from '../../api/view-dto/question.view-dto';
import { QuestionsQueryRepository } from '../../infrastructure/query/questions.query-repository';
import { DomainException } from '../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';

export class GetQuestionByIdQuery extends Query<SQLQuestionViewDto> {
    constructor(public readonly questionId: string) {
        super();
    }
}

@QueryHandler(GetQuestionByIdQuery)
export class GetQuestionByIdQueryHandler
    implements IQueryHandler<GetQuestionByIdQuery>
{
    constructor(
        private readonly questionsQueryRepository: QuestionsQueryRepository,
    ) {}

    async execute(query: GetQuestionByIdQuery): Promise<SQLQuestionViewDto> {

        const question = await this.questionsQueryRepository.SQLgetQuestionById(query.questionId);

        if (!question) {
            throw new DomainException({
                code: DomainExceptionCode.QuestionNotFound,
                message: 'Question not found',
            });
        }

        return question;
    }
}