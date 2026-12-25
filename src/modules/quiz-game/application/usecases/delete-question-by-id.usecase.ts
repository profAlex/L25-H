import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { QuestionsCommandRepository } from '../../infrastructure/questions.command-repository';
import { DeleteBlogByIdCommand } from '../../../bloggers-platform/blogs/application/usecases/delete-blog-by-id.usecase';
import { DomainException } from '../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';

export class DeleteQuestionByIdCommand extends Command<void>{
    constructor(
        public readonly questionId: string,
    ) {
        super();
    }
}

@CommandHandler(DeleteQuestionByIdCommand)
export class DeleteQuestionByIdCommandHandler implements ICommandHandler<DeleteQuestionByIdCommand>
{
    constructor(
        private readonly questionsCommandRepository: QuestionsCommandRepository,

    ) {}

    async execute(command: DeleteQuestionByIdCommand): Promise<void> {
        const { questionId } = command;

        // находим доменную сущность в CommandRepository
        const question = await this.questionsCommandRepository.SQLfindQuestionById(questionId);

        if (!questionId) {
            throw new DomainException({
                code: DomainExceptionCode.QuestionNotFound,
                message: `Question with id ${questionId} not found`,
            });
        }

        // вызываем доменный метод у самой сущности (изменяет поля deletedAt)
        question.makeDeleted();

        // сохраняем измененную сущность обратно в БД
        await this.questionsCommandRepository.SQLsaveUpdate(question);
    }
}