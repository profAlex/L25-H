import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CreateBlogInputDto } from '../../../bloggers-platform/blogs/api/input-dto/blogs.input-dto';
import { BlogsCommandRepository } from '../../../bloggers-platform/blogs/infrastructure/blogs.command-repository';
import { SQLBlog } from '../../../bloggers-platform/blogs/domain/sql-blog.entity';
import { CreateQuestionInputDto } from '../../api/input-dto/create-question.input-dto';
import { SQLQuestion } from '../../domain/domain-sql-question.entity';
import { QuestionsCommandRepository } from '../../infrastructure/questions.command-repository';

export class CreateQuestionCommand extends Command<string> {
    constructor (
        public readonly questionInputDto: CreateQuestionInputDto,
    ) {
        super();
    }
}

@CommandHandler(CreateQuestionCommand)
export class CreateQuestionCommandHandler implements ICommandHandler<CreateQuestionCommand> {
    constructor(
        private questionsCommandRepository: QuestionsCommandRepository,
    ) {}

    async execute(command: CreateQuestionCommand): Promise<string> {
        const { body, correctAnswers } = command.questionInputDto;

        // создаем чистую доменную сущность
        const newQuestion = SQLQuestion.createInstance({
            body: body,
            correctAnswers: correctAnswers
        });

        // сохраняем в PostgreSQL через Command-репозиторий
        const createdQuestionId = await this.questionsCommandRepository.SQLsaveCreate(newQuestion);

        return createdQuestionId;
    }
}