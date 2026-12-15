import { TypeOrmModule } from '@nestjs/typeorm';
import { Module } from '@nestjs/common';
import { SaQuizGameController } from './api/sa-quiz-game.controller';
import { Question } from './domain/type-orm-question.entity';
import { CreateQuestionCommandHandler } from './application/usecases/create-question.usecase';
import { GetQuestionByIdQueryHandler } from './application/usecases/get-question-by-id.usecase';

@Module({
    imports: [TypeOrmModule.forFeature([Question])],
    controllers: [SaQuizGameController, /*QuizGameController*/],
    providers: [
        // DeleteUserHandler,
        // GetUserByIdOrNotFoundHandler,
        // CreateUserHandler,
        // GetAllUsersQueryHandler,
        // UsersCommandRepository,
        // UsersQueryRepository,
        // CryptoService,
        CreateQuestionCommandHandler,
        GetQuestionByIdQueryHandler,
    ],
    exports: [],
})
export class QuizGameModule {}
