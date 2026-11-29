import { BadRequestException } from '@nestjs/common';
import { CursorPaginationPipe } from './cursor-pagination.pipe';

describe('CursorPaginationPipe', () => {
  let pipe: CursorPaginationPipe;
  const createdAt = '2026-11-28T15:23:00+01:00';
  const encode = (value: unknown): string =>
    Buffer.from(JSON.stringify(value)).toString('base64');

  beforeEach(() => {
    pipe = new CursorPaginationPipe();
  });

  it('возвращает undefined, если курсор не передан', async () => {
    await expect(pipe.transform(undefined)).resolves.toBeUndefined();
  });

  it.each(['1', '0', '0042'])(
    'декодирует курсор и преобразует id %p в число',
    async (id) => {
      await expect(pipe.transform(encode({ id, createdAt }))).resolves.toEqual({
        id: Number(id),
        createdAt,
      });
    },
  );

  it.each([null, ''])('отклоняет пустой курсор %p', async (value) => {
    await expect(pipe.transform(value as string)).rejects.toThrow(
      new BadRequestException(`Невалидные данные курсора: ${value}`),
    );
  });

  it.each([
    ['некорректный base64', '%%%'],
    ['некорректный JSON', Buffer.from('{').toString('base64')],
  ])('отклоняет %s', async (_description, value) => {
    const result = pipe.transform(value);

    await expect(result).rejects.toBeInstanceOf(BadRequestException);
    await expect(result).rejects.toThrow('Ошибка парсинга данных курсора:');
  });

  it.each([null, false, 0, ''])(
    'возвращает undefined для декодированного значения %p',
    async (value) => {
      await expect(pipe.transform(encode(value))).resolves.toBeUndefined();
    },
  );

  it.each([[], [{ id: '1', createdAt }], 'cursor', 1, true])(
    'отклоняет декодированное значение неверного формата %p',
    async (value) => {
      const result = pipe.transform(encode(value));

      await expect(result).rejects.toBeInstanceOf(BadRequestException);
      await expect(result).rejects.toThrow('Невалидный формат данных курсора:');
    },
  );

  it.each([{}, { extra: 'value' }])(
    'отклоняет объект без полей курсора: %p',
    async (value) => {
      await expect(pipe.transform(encode(value))).rejects.toThrow(
        new BadRequestException('Курсор должен содержать id и createdAt'),
      );
    },
  );

  it.each([
    { id: '1' },
    { createdAt },
    { id: null, createdAt },
    { id: '1', createdAt: null },
    { id: '', createdAt },
    { id: 'abc', createdAt },
    { id: 1, createdAt },
    { id: {}, createdAt },
    { id: [], createdAt },
    { id: '1', createdAt: '' },
    { id: '1', createdAt: 'not-a-date' },
    { id: '1', createdAt: 123 },
    { id: '1', createdAt: {} },
    { id: '1', createdAt: [] },
  ])('отклоняет невалидные поля курсора: %p', async (value) => {
    const result = pipe.transform(encode(value));

    await expect(result).rejects.toBeInstanceOf(BadRequestException);
    await expect(result).rejects.toThrow('Ошибка валидации данных курсора:');
  });
});
