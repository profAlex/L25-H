import { Type } from 'class-transformer';
import {ApiProperty} from "@nestjs/swagger";
import {IsEnum, IsInt, IsOptional, Min} from "class-validator";

// важно делать именно такой тип enum - строковой, где в качестве значения -  тип string
// т.к. это позволяет избежать обратного маппинга при компиляции
// и не будет ломать проверки Object.keys(enumName) по количеству полей (в числовом их будет, в общем случае, в два раза больше)
// и не будет ломать проверки Object.values(enumName) по типу полей (в числовом туда попадут и числа-значения и ключи-строки)
export enum SortDirection {
  Asc = 'asc',
  Desc = 'desc',
}

//базовый класс для query параметров с пагинацией
//значения по-умолчанию применятся автоматически при настройке глобального ValidationPipe в main.ts
export class BaseQueryParams {
  @ApiProperty({ required: false, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageNumber: number = 1;

  @ApiProperty({ required: false, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageSize: number = 10;

  @ApiProperty({ required: false, type: 'string', enum: SortDirection, default: SortDirection.Desc })
  @IsOptional()
  @IsEnum(SortDirection)
  sortDirection: SortDirection = SortDirection.Desc;

  calculateSkip() {
    return (this.pageNumber - 1) * this.pageSize;
  }
}

