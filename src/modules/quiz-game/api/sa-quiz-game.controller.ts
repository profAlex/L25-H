import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
    Body,
    Controller, Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    Post, Put,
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
import { createUuidPipe } from '../../../core/exceptions/custom-uuid-pipe.exception';
import { DeleteBlogByIdCommand } from '../../bloggers-platform/blogs/application/usecases/delete-blog-by-id.usecase';
import { DeleteQuestionByIdCommand } from '../application/usecases/delete-question-by-id.usecase';
import { UpdateQuestionByIdCommand } from '../application/usecases/update-question-by-id.usecase';
import { UpdateQuestionInputDto } from '../domain/domain-sql-question.entity';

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
        // console.log('что пришло внутрь контроллера: ', queryParams);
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


    // Deletes question record specified by id
    @UseGuards(BasicAuthGuard)
    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async deleteQuestionById(@Param('id', createUuidPipe('id')) id: string): Promise<void> {
        return this.commandBus.execute<void>(
            new DeleteQuestionByIdCommand(id)
        );
    }

    // Update existing question by user id and blog id with SQLUpdatePostInputDto
    @UseGuards(BasicAuthGuard)
    @Put(':questionId')
    @HttpCode(HttpStatus.NO_CONTENT)
    async updateQuestionById(
        @Param('questionId', createUuidPipe('id')) questionId: string,
        @Body() body: UpdateQuestionInputDto,
    ): Promise<void> {
        return this.commandBus.execute<void>(
            new UpdateQuestionByIdCommand(questionId, body),
        );
    }
}
