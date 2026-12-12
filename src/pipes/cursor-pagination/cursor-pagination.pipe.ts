import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import {
  IsDateString,
  IsDefined,
  IsNumber,
  validate,
  ValidateIf,
} from 'class-validator';
import { PaginationCursorEntry, PaginationCursorOutput } from './types';
import { plainToInstance } from 'class-transformer';

const shouldValidateCursor = (data: CursorPaginationDto): boolean =>
  data.createdAt !== undefined || data.id !== undefined;

class CursorPaginationDto {
  @ValidateIf(shouldValidateCursor)
  @IsDefined()
  @IsDateString()
  createdAt: string;

  @ValidateIf(shouldValidateCursor)
  @IsDefined()
  @IsNumber()
  id: string;
}

@Injectable()
export class CursorPaginationPipe implements PipeTransform<
  PaginationCursorEntry,
  Promise<PaginationCursorOutput>
> {
  async transform(value: string | undefined) {
    if (value === undefined) {
      return undefined;
    }

    if (value === null || value === '') {
      throw new BadRequestException(`Невалидные данные курсора: ${value}`);
    }

    let data: PaginationCursorOutput = undefined;

    try {
      data = JSON.parse(atob(value));
    } catch (error: any) {
      throw new BadRequestException(
        `Ошибка парсинга данных курсора: ${error.message}`,
      );
    }

    if (!data) {
      return undefined;
    }

    if (Array.isArray(data) || typeof data !== 'object') {
      throw new BadRequestException(
        `Невалидный формат данных курсора: ${typeof data}`,
      );
    }

    const object = plainToInstance(CursorPaginationDto, data);

    const errors = await validate(object);

    if (errors.length > 0) {
      throw new BadRequestException(
        `Ошибка валидации данных курсора: ${JSON.stringify(errors[0].constraints)}`,
      );
    }

    if (object.id === undefined || object.createdAt === undefined) {
      throw new BadRequestException('Курсор должен содержать id и createdAt');
    }

    return {
      ...object,
      id: +object.id,
    };
  }
}
