/**
 * @description Идентификатор курсора в формате base64: created_at + id
 */
export type PaginationCursor = string | null;

export type CursorPageResponse<Response extends Record<string, any>> = {
  pages: Response;
  pageInfo: {
    hasNextPage: boolean;
    cursor: PaginationCursor;
  };
};
