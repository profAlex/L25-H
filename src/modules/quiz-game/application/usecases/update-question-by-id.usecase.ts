import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CreateQuestionInputDto } from '../../api/input-dto/create-question.input-dto';
import { QuestionsCommandRepository } from '../../infrastructure/questions.command-repository';
import { SQLQuestion, UpdateQuestionInputDto } from '../../domain/domain-sql-question.entity';

export class UpdateQuestionByIdCommand extends Command<void> {
    constructor (
        public readonly questionId: string,
        public readonly updateQuestionInputDto: UpdateQuestionInputDto,
    ) {
        super();
    }
}

@CommandHandler(UpdateQuestionByIdCommand)
export class UpdateQuestionByIdCommandHandler implements ICommandHandler<UpdateQuestionByIdCommand> {
    constructor(
        private questionsCommandRepository: QuestionsCommandRepository,
    ) {}

    async execute(command: UpdateQuestionByIdCommand): Promise<void> {
        const { body, correctAnswers } = command.updateQuestionInputDto;
        const questionId = command.questionId;

        // создаем чистую доменную сущность
        const newQuestion = SQLQuestion.createInstance({
            body: body,
            correctAnswers: correctAnswers
        });


        // сохраняем в PostgreSQL через Command-репозиторий
        const createdQuestionId = await this.questionsCommandRepository.SQLsaveCreate(newQuestion);

    }
}