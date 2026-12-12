/**
 * @description Идентификатор курсора в формате base64: created_at + id
 */
export type PaginationCursorEntry = string | undefined;

export type ParsedCursorPaginationData = {
  /**
   * @example 1
   */
  id?: number;
  /**
   * @example '2026-11-28T15:23:00+01:00'
   */
  createdAt?: string;
};

/**
 * @description Идентификатор курсора в формате base64: created_at + id
 */
export type PaginationCursorOutput =
  | Required<ParsedCursorPaginationData>
  | undefined;
