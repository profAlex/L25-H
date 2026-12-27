import { TypeOrmModule } from '@nestjs/typeorm';
import { Module } from '@nestjs/common';
import { SaQuizGameController } from './api/sa-quiz-game.controller';
import { Question } from './domain/type-orm-question.entity';
import { CreateQuestionCommandHandler } from './application/usecases/create-question.usecase';
import { GetQuestionByIdQueryHandler } from './application/usecases/get-question-by-id.usecase';
import { QuestionsCommandRepository } from './infrastructure/questions.command-repository';
import { QuestionsQueryRepository } from './infrastructure/query/questions.query-repository';
import { GetAllQuestionsQueryHandler } from './application/usecases/get-all-questions.usecase';
import { DeleteQuestionByIdCommandHandler } from './application/usecases/delete-question-by-id.usecase';
import { UpdateQuestionByIdCommandHandler } from './application/usecases/update-question-by-id.usecase';

@Module({
    imports: [TypeOrmModule.forFeature([Question])],

    controllers: [SaQuizGameController, /*QuizGameController*/],
    providers: [
        UpdateQuestionByIdCommandHandler,
        DeleteQuestionByIdCommandHandler,
        GetAllQuestionsQueryHandler,
        CreateQuestionCommandHandler,
        GetQuestionByIdQueryHandler,
        QuestionsCommandRepository,
        QuestionsQueryRepository,
    ],
    exports: [],
})
export class QuizGameModule {}
