import { BaseQueryParams } from '../../../../core/dto/base.query-params.input-dto';
import { ApiProperty } from '@nestjs/swagger';
import { QuestionsSortBy } from './questions-sort-by';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export enum PublishedStatus {
    AllAvailable = 'all',
    Published = 'published',
    NotPublished = 'notPublished',
}

export class GetQuestionsQueryParamsInputDto extends BaseQueryParams {
    @ApiProperty({ required: false })
    // это также на случай ?bodySearchTerm или ?bodySearchTerm=
    // сначала проверим тип, а потом решим, нужно ли ещё и обрезать пробелы или же скипнуть целиком (передать в IsOptional)
    @Transform(({ value }) => {
        if (typeof value !== 'string') {
            return value;
        }
        const trimmed = value.trim();
        return trimmed === '' ? undefined : trimmed;
    })
    // ОДНАКО! если параметр вообще не пришел, т.е. его даже не распарсило, то Transform выше даже и не вызовется, поэтому для таких случаев нужны проверки ниже
    // также нижние проверки нужны когда пришел мусор в типа ?publishedStatus=qwerty
    // для @IsOptional() значения undefined или null - это ок, остальные проверки пропустятся и запишется з
    // начения undefined или null соответственно, в противном случае будут выполнятся ижеследующие проверки
    @IsOptional()
    @IsString()
    bodySearchTerm: string;

    @ApiProperty({
        required: false,
        enum: PublishedStatus,
        default: PublishedStatus.AllAvailable,
    })
    @Transform(({ value }) => {
        if (typeof value === 'string') {
            const trimmed = value.trim();
            return trimmed === '' ? PublishedStatus.AllAvailable : trimmed;
        }
        return value ?? PublishedStatus.AllAvailable;
    })
    @IsOptional()
    @IsEnum(PublishedStatus)
    publishedStatus: PublishedStatus = PublishedStatus.AllAvailable;

    @ApiProperty({
        required: false,
        enum: QuestionsSortBy,
        default: QuestionsSortBy.CreatedAt,
    })
    @Transform(({ value }) => {
        if (typeof value === 'string') {
            const trimmed = value.trim();
            return trimmed === '' ? undefined : trimmed;
        }
        return value ?? QuestionsSortBy.CreatedAt;
    })
    @IsOptional()
    @IsEnum(QuestionsSortBy)
    sortBy: QuestionsSortBy = QuestionsSortBy.CreatedAt;
}
