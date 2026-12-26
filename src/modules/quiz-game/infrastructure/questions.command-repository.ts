import { Question } from '../domain/type-orm-question.entity';
import { Repository } from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { SQLQuestion } from '../domain/domain-sql-question.entity';

@Injectable()
export class QuestionsCommandRepository {
    constructor(
        @InjectRepository(Question)
        private readonly questionRepository: Repository<Question>
    ){}

    async SQLsaveCreate(question: SQLQuestion): Promise<string> {
        // сначала конвертируем доменную модель в TypeORM сущность
        const questionEntity = Question.fromDomainToEntity(question);

        // сохраняем через стандартный .save()
        const savedEntity = await this.questionRepository.save(questionEntity);

        // возвращаем сгенерированный базой ID (или тот который мы передали внутри доменной сущности)
        return savedEntity.id;
    }

    async SQLfindQuestionById(id: string): Promise<SQLQuestion | null> {

        const questionRow = await this.questionRepository.findOneBy({id: id});

        if (!questionRow) {
            return null;
        }

        // console.log("questionRow", questionRow);
        
        // восстанавливаем полноценный класс SQLQuestion с методами
        return questionRow.toDomain();
    }

    async SQLsaveUpdate(question: SQLQuestion): Promise<void> {
        // сначала конвертируем доменную модель в TypeORM сущность
        const questionEntity = Question.fromDomainToEntity(question);

        // console.log("questionRow after turning it to domain: ", questionEntity);

        // сохраняем через стандартный .save()
        await this.questionRepository.save(questionEntity);
    }
}