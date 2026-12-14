import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Quiz SA API endpoints')
@Controller('sa/quiz/questions')
export class SaQuizGameController{
    constructor(private readonly queryBus: QueryBus,
                private readonly commandBus: CommandBus,) {}

    @Get()
    @HttpCode(HttpStatus.OK)
    async getAllQuestions(){}

}