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
    @Transform(({value}) => value ?? PublishedStatus.AllAvailable) // независимо от того где находится трансформ - он будет применяться первым
    @IsOptional()
    @IsEnum(PublishedStatus)
    publishedStatus: PublishedStatus;

    @ApiProperty({
        required: false,
        enum: QuestionsSortBy,
        default: QuestionsSortBy.CreatedAt,
    })
    @Transform(({ value }) => value ?? QuestionsSortBy.CreatedAt)
    @IsOptional()
    @IsEnum(QuestionsSortBy)
    sortBy: QuestionsSortBy;
}
