import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BasicAuthGuard } from '../../authorisation/guards/basic/basic.auth-guard';
import { CreateQuestionInputDto } from './input-dto/create-question.input-dto';
import { Question } from '../domain/type-orm-question.entity';

@ApiTags('Quiz SA API endpoints')
@Controller('sa/quiz/questions')
export class SaQuizGameController{
    constructor(private readonly queryBus: QueryBus,
                private readonly commandBus: CommandBus,) {}

    // @UseGuards(BasicAuthGuard)
    @Get()
    @HttpCode(HttpStatus.OK)
    async getAllQuestions(){}

    @UseGuards(BasicAuthGuard)
    @Post()
    @HttpCode(HttpStatus.CREATED)
    async createNewQuestion(body: CreateQuestionInputDto){

        const questionId = await this.commandBus.execute<string>(new CreateQuestionCommand(body));

        return this.queryBus.execute<Question>(new GetQuestionByIdQuery(questionId));
    }
}