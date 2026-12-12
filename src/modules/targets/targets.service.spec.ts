import { createTestingModule } from 'src/helpers/create-testing-module';
import { TargetsService } from 'src/modules/targets/targets.service';
import { TargetsRepository } from 'src/modules/targets/targets.repository';

import { TargetStatus } from 'src/modules/targets/targets.types';
import { BadRequestException } from '@nestjs/common';
import { DbService } from 'src/modules/db/db.service';
import { ConfigService } from '@nestjs/config';
import { CreateTargetPayload } from './targets.service.types';

describe('TargetsService', () => {
  let service: TargetsService;

  beforeAll(() => {
    jest.useFakeTimers();
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  beforeEach(async () => {
    const module = await createTestingModule({
      providers: [
        TargetsService,
        {
          provide: TargetsRepository,
          useValue: { createTarget: () => [], getAllByUserId: () => [] },
        },
        { provide: DbService, useValue: { getPoolClient: () => {} } },
        { provide: ConfigService, useValue: { getOrThrow: () => 20 } },
      ],
    }).compile();

    service = module.get(TargetsService);
  });

  it('сервис создается', () => {
    expect(service).toBeDefined();
  });

  it('мапит TargetRaw в CreatedTargetResponseDto', () => {
    const targetRaw = {
      id: 1,
      user_id: '108266036103493388680',
      title: 'Составить план питания',
      description: 'Расписать план питания и составить список продуктов',
      status: TargetStatus.Created,
      should_be_completed_at: '2026-02-14T10:45:30.000Z',
      completed_at: '',
      cancelled_at: '',
      created_at: '2026-01-01T10:45:30.000Z',
      updated_at: '2026-01-01T10:45:30.000Z',
      result_comment: null,
      can_assign_reward: null,
      steps: [],
      rewards: [],
    };

    expect(service.toCreatedResponse(targetRaw)).toEqual({
      id: targetRaw.id,
      userId: targetRaw.user_id,
      title: targetRaw.title,
      description: targetRaw.description,
      status: targetRaw.status,
      shouldBeCompletedAt: targetRaw.should_be_completed_at,
    });
  });

  describe('create', () => {
    const valid: CreateTargetPayload = {
      title: 'Test',
      description: 'Desc',
      shouldBeCompletedAt: '2022-01-01T00:00:00.000Z',
      userId: 'user-1',
      userTimezone: 'Europe/Moscow',
    };

    it('Валидация пройдена, если shouldBeCompletedAt больше текущей даты', async () => {
      jest.setSystemTime(new Date(2025, 1, 2));

      const result = await service.create({
        ...valid,
        shouldBeCompletedAt: '2025-02-03T20:00:00.000Z',
      });

      expect(result).toEqual([]);
    });

    it('Ошибка валидации, если shouldBeCompletedAt меньше текущей даты', async () => {
      jest.setSystemTime(new Date(2025, 1, 2));

      await expect(
        service.create({
          ...valid,
          shouldBeCompletedAt: '2025-02-01T20:00:00.000Z',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('Ошибка валидации, если shouldBeCompletedAt равен текущей дате', async () => {
      jest.setSystemTime(new Date(2026, 1, 2));

      await expect(
        service.create({
          ...valid,
          shouldBeCompletedAt: '2026-01-02T20:00:00.000Z',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});
