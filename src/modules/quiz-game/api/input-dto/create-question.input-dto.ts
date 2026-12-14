import { ArrayNotEmpty, IsArray, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateQuestionInputDto {
    @ApiProperty()
    @IsString()
    @Transform(({ value }) =>
        typeof value === 'string' ? value.trim() : value,
    )
    @IsNotEmpty()
    @MaxLength(500)
    @MinLength(10)
    body: string = '';

    @ApiProperty({ type: [String] })
    @IsArray()
    @ArrayNotEmpty()
    @IsString({ each: true })
    @Transform(({ value }) =>
        Array.isArray(value)
            ? value.map((item) => (typeof item === 'string' ? item.trim() : item))
            : value,
    )
    correct_answers: string[] = [];
}
