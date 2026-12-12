import { ApiProperty } from '@nestjs/swagger';

/**
 * @description Идентификатор курсора в формате base64: created_at + id
 */
export type PaginationCursor = string | null;

export class PageInfoDto {
  @ApiProperty({ example: true, description: 'Есть ли следующая страница' })
  hasNextPage: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'Курсор следующей страницы: JSON с createdAt и id в Base64; null для пустой страницы',
  })
  cursor: PaginationCursor;
}

export type CursorPageResponse<Response extends Record<string, any>> = {
  pages: Response;
  pageInfo: PageInfoDto;
};
