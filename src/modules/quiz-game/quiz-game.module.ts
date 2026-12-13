import { TypeOrmModule } from '@nestjs/typeorm';
import { Module } from '@nestjs/common';
import { SaQuizGameController } from './api/sa-quiz-game.controller';
import { Question } from './domain/type-orm-question.entity';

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
    ],
    exports: [],
})
export class QuizGameModule {}
