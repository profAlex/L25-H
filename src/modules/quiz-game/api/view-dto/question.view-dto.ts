import { SQLQuestion } from '../../domain/domain-sql-question.entity';

export interface SQLRawQuestionData {
    id: string;
    body: string;
    correctAnswers: string[];
    published: boolean;
    createdAt: string | Date;
    updatedAt: string | Date;
}

export class SQLQuestionViewDto {
    // {
    //     "id": "string",
    //     "body": "string",
    //     "correctAnswers": [
    //         "string"
    //     ],
    //     "published": false,
    //     "createdAt": "2026-12-15T06:07:48.579Z",
    //     "updatedAt": "2026-12-15T06:07:48.579Z"
    // }
    id: string;
    body: string;
    correctAnswers: string[];
    published: boolean;
    createdAt: string;
    updatedAt: string;

    constructor(data: SQLQuestion) {
        this.id = data.id;
        this.body = data.body;
        this.correctAnswers = [...data.correctAnswers];
        this.published = data.published;
        this.createdAt = SQLQuestionViewDto.toSafeIsoString(data.createdAt);
        this.updatedAt = SQLQuestionViewDto.toSafeIsoString(data.updatedAt);
    }

    private static toSafeIsoString(val: any): string {
        if(val instanceof Date && !isNaN(val.getTime())) {
            return val.toISOString();
        }
        if(val){
            const parsed = new Date(val);
            if(!isNaN(parsed.getTime())) {
                return parsed.toISOString();
            }
        }
        // защита от ситуации когда дата null/undefined или кривая строка
        return new Date().toISOString();
    }

    static mapFromDbRaw(raw: SQLRawQuestionData): SQLQuestionViewDto {
        // Создаем пустой объект БЕЗ вызова constructor(blog)
        const dto = Object.create(SQLQuestionViewDto.prototype) as SQLQuestionViewDto;

        dto.id = raw.id;
        dto.body = raw.body;
        dto.correctAnswers = [...raw.correctAnswers];
        dto.published = raw.published;
        dto.createdAt = SQLQuestionViewDto.toSafeIsoString(raw.createdAt);
        dto.updatedAt = SQLQuestionViewDto.toSafeIsoString(raw.updatedAt);

        return dto;
    }

    static mapToView(question: SQLQuestion): SQLQuestionViewDto {
        return new SQLQuestionViewDto(question);
    }
}