import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { of } from 'rxjs';
import { createTestingApp } from 'src/helpers/create-testing-app';
import { AUTH_MICROSERVICE } from 'src/modules/microservices/auth/tokens';
import { TargetsModule } from 'src/modules/targets/targets.module';
import { TargetsRepository } from 'src/modules/targets/targets.repository';
import { UsersModule } from 'src/modules/users/users.module';
import { UsersRepository } from 'src/modules/users/users.repository';
import { Provider } from 'src/modules/users/users.types';
import { createTargetFactory } from './factories';
import { createUserFactory } from './factories/users.factory';
import { setupTestDatabase } from './utils/setupTestDatabase';

import { dayjs } from 'src/helpers/dayjs';

describe('Targets (e2e) - курсорная пагинация /GET targets/get-all-own', () => {
  let app: INestApplication;
  const targetsByIdDate: Record<string, number> = {};
  const targetCreatedAtDays = [1, 2, 3, 4, 5, 5];

  const currentUser = { subjectId: '1', name: 'Test User' };

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  const database = setupTestDatabase(['targets', 'users']);

  beforeEach(async () => {
    app = await createTestingApp(
      {
        modules: [UsersModule, TargetsModule],
        providers: [
          {
            provide: AUTH_MICROSERVICE,
            useValue: {
              send: () => of([currentUser]),
              emit: () => {},
              connect: () => undefined,
              close: () => undefined,
            },
          },
        ],
      },
      { useRealDbService: true },
    );

    const createUser = createUserFactory(app.get(UsersRepository));
    const createTarget = createTargetFactory(app.get(TargetsRepository));
    const [user] = await createUser({
      name: currentUser.name,
      provider: Provider.GOOGLE,
      subjectId: currentUser.subjectId,
    });

    for (const day of targetCreatedAtDays) {
      const [target] = await createTarget({
        userId: user.id,
        title: `Цель за ${day} января`,
        description: 'Проверка курсорной пагинации',
        shouldBeCompletedAt: '2027-02-14',
      });

      // Также добавляем микросекунды .123456, чтобы проверить, что не происходит пропуска записей
      // Например: Бд отдает запись с .123456, а pg обрезает до миллисекунд .123
      // Следубший курсор отправит .123 и БД может пропустить записи типа .123455
      const dateTime = `2026-12-0${day}T12:00:00.123456Z`;

      await database.postgresClient!.query(
        'UPDATE targets SET created_at = $1 WHERE id = $2',
        [dateTime, target.id],
      );

      const date = dayjs(dateTime).format('YYYY-MM-DD');

      targetsByIdDate[`${target.id}-${date}`] = target.id;
    }
  });

  it('возвращает первую страницу без передачи курсора c детерминированным порядком', async () => {
    await request(app.getHttpServer())
      .get('/targets/get-all-own')
      .query({ limit: 2 })
      .set('x-user-timezone', 'Europe/Moscow')
      .expect(200)
      .expect(({ body }) => {
        expect(body.pages.map((target: { id: number }) => target.id)).toEqual([
          targetsByIdDate[`6-2026-12-05`],
          targetsByIdDate[`5-2026-12-05`],
        ]);
        expect(body.pageInfo).toEqual({
          hasNextPage: true,
          cursor: expect.any(String),
        });
      });
  });

  it('возвращает вторую страницу по курсору первой страницы', async () => {
    const firstPage = await request(app.getHttpServer())
      .get('/targets/get-all-own')
      .query({ limit: 2 })
      .set('x-user-timezone', 'Europe/Moscow')
      .expect(200);

    await request(app.getHttpServer())
      .get('/targets/get-all-own')
      .query({
        limit: 2,
        cursor: firstPage.body.pageInfo.cursor,
      })
      .set('x-user-timezone', 'Europe/Moscow')
      .expect(200)
      .expect(({ body }) => {
        expect(body.pages.map((target: { id: number }) => target.id)).toEqual([
          targetsByIdDate[`4-2026-12-04`],
          targetsByIdDate[`3-2026-12-03`],
        ]);
        expect(body.pageInfo).toEqual({
          hasNextPage: true,
          cursor: expect.any(String),
        });
      });
  });

  it('возвращает последнюю страницу с остатком записей', async () => {
    const firstPage = await request(app.getHttpServer())
      .get('/targets/get-all-own')
      .query({ limit: 3 })
      .set('x-user-timezone', 'Europe/Moscow')
      .expect(200);

    const secondPage = await request(app.getHttpServer())
      .get('/targets/get-all-own')
      .query({
        limit: 2,
        cursor: firstPage.body.pageInfo.cursor,
      })
      .set('x-user-timezone', 'Europe/Moscow')
      .expect(200);

    await request(app.getHttpServer())
      .get('/targets/get-all-own')
      .query({
        limit: 2,
        cursor: secondPage.body.pageInfo.cursor,
      })
      .set('x-user-timezone', 'Europe/Moscow')
      .expect(200)
      .expect(({ body }) => {
        expect(body.pages.map((target: { id: number }) => target.id)).toEqual([
          targetsByIdDate[`1-2026-12-01`],
        ]);
        expect(body.pageInfo).toEqual({
          hasNextPage: false,
          cursor: expect.any(String),
        });
      });
  });
});
