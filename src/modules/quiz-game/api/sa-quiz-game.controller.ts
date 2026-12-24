import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
    Body,
    Controller,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    Post,
    Query,
    UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateQuestionInputDto } from './input-dto/create-question.input-dto';
import { SQLQuestionViewDto } from './view-dto/question.view-dto';
import { CreateQuestionCommand } from '../application/usecases/create-question.usecase';
import { GetQuestionByIdQuery } from '../application/usecases/get-question-by-id.usecase';
import { BasicAuthGuard } from '../../authorisation/guards/basic/basic.auth-guard';
import { GetQuestionsQueryParamsInputDto } from './input-dto/get-questions-query-params.input-dto';
import { PaginatedQuestionViewDto } from './view-dto/paginated-question.view-dto';
import { GetAllQuestionsQuery } from '../application/usecases/get-all-questions.usecase';

@ApiTags('Quiz SA API endpoints')
@Controller('sa/quiz/questions')
export class SaQuizGameController {
    constructor(
        private readonly queryBus: QueryBus,
        private readonly commandBus: CommandBus,
    ) {}

    // returns all questions with pagination and required search params
    @UseGuards(BasicAuthGuard)
    @Get()
    @HttpCode(HttpStatus.OK)
    async getAllQuestions(
        @Query() queryParams: GetQuestionsQueryParamsInputDto,
    ): Promise<PaginatedQuestionViewDto> {
        console.log("внутри контроллера: ", queryParams);
        return this.queryBus.execute<PaginatedQuestionViewDto>(
            new GetAllQuestionsQuery(queryParams),
        );
    }

    // creates post with admin account
    @UseGuards(BasicAuthGuard)
    @Post()
    @HttpCode(HttpStatus.CREATED)
    async createNewQuestion(
        @Body() body: CreateQuestionInputDto,
    ): Promise<SQLQuestionViewDto> {
        const questionId = await this.commandBus.execute<string>(
            new CreateQuestionCommand(body),
        );

        return this.queryBus.execute<SQLQuestionViewDto>(
            new GetQuestionByIdQuery(questionId),
        );
    }
}
