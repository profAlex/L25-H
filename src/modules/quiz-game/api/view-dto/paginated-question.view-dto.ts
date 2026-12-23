import { SQLQuestionViewDto } from './question.view-dto';
import { ApiProperty } from '@nestjs/swagger';

export class PaginatedQuestionViewDto{
    @ApiProperty({
        type: () => Object, // ленивый резолвер для Swagger
        isArray: true,
    })
    items: SQLQuestionViewDto[] | [];
    pagesCount: number;
    page: number;
    pageSize: number;
    totalCount: number;

    constructor(data: {
        items: SQLQuestionViewDto[] | [];
        size: number; // размер страницы, т.е. количество записей которое надо отразить на странице, pageSize
        page: number; // номер страницы
        totalCount: number;
    }) {
        this.items = data.items;
        this.pagesCount = Math.ceil(data.totalCount / data.size) || 0;
        this.page = data.page;
        this.pageSize = data.size;
        this.totalCount = data.totalCount;
    }

    public static mapToView(data: {
        items: SQLQuestionViewDto[] | [];
        size: number; // размер страницы, т.е. количество записей которое надо отразить на странице, pageSize
        page: number; // номер страницы
        totalCount: number;
    }): PaginatedQuestionViewDto {
        return new PaginatedQuestionViewDto(data);
    }
}