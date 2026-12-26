import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { pipesSetup } from '../src/setup/pipes.setup';


describe('SA Quiz Questions (e2e)', () => {
    let app: INestApplication;
    let dataSource: DataSource;

    const validBasicAuth =
        'Basic ' + Buffer.from('admin:qwerty').toString('base64');
    const invalidBasicAuth =
        'Basic ' + Buffer.from('admin:wrong').toString('base64');

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        pipesSetup(app);

        await app.init();

        dataSource = moduleFixture.get(DataSource);

        if (!dataSource?.isInitialized || !app.getHttpServer()) {
            throw new Error('DataSource or HTTP server is not initialized correctly');
        }
    }, 60000);

    beforeEach(async () => {
        await dataSource.query('TRUNCATE TABLE "questions" CASCADE;');
    });

    afterAll(async () => {
        if (app) {
            await app.close();
        }
    });

    describe('POST /sa/quiz/questions', () => {
        it('должен создать вопрос, вернуть 201 + SQLQuestionViewDto и применить трансформации (transform: true)', async () => {
            const payload = {
                body: 'Какой порт по умолчанию использует PostgreSQL?',
                correctAnswers: ['5432'],
            };

            const res = await request(app.getHttpServer())
                .post('/sa/quiz/questions')
                .set('Authorization', validBasicAuth)
                .send(payload)
                .expect(201);

            expect(res.body).toMatchObject({
                id: expect.any(String),
                body: payload.body,
                correctAnswers: ['5432'],
                published: false,
            });

            expect(typeof res.body.createdAt).toBe('string');
            expect(typeof res.body.updatedAt).toBe('string');
            expect(Number.isNaN(Date.parse(res.body.createdAt))).toBe(false);
            expect(Number.isNaN(Date.parse(res.body.updatedAt))).toBe(false);

            const rowsInDb = await dataSource.query(
                'SELECT id, body, published FROM "questions" WHERE id = $1;',
                [res.body.id],
            );
            expect(rowsInDb).toHaveLength(1);
            expect(rowsInDb[0].published).toBe(false);
        });

        it('должен вырезать лишние поля из тела запроса (проверка whitelist: true)', async () => {
            const payload = {
                body: 'Какой порт по умолчанию использует PostgreSQL?',
                correctAnswers: ['5432'],
                hacked: true,
                published: true,
            };

            const res = await request(app.getHttpServer())
                .post('/sa/quiz/questions')
                .set('Authorization', validBasicAuth)
                .send(payload)
                .expect(201);

            expect(res.body).not.toHaveProperty('hacked');
            expect(res.body.published).toBe(false);
        });

        it('должен вернуть 400 в формате exceptionFactory (проверка DomainException / errorFormatter)', async () => {
            const res = await request(app.getHttpServer())
                .post('/sa/quiz/questions')
                .set('Authorization', validBasicAuth)
                .send({
                    body: 'Короткий',
                    correctAnswers: ['ответ'],
                })
                .expect(400);

            expect(res.body).toMatchObject({
                errorsMessages: expect.arrayContaining([
                    expect.objectContaining ({
                        field: 'body',
                        message: 'body must be longer than or equal to 10 characters',
                    }),
                ])
            });
            expect(res.body).not.toHaveProperty('statusCode');

            const rowsInDb = await dataSource.query('SELECT * FROM "questions";');
            expect(rowsInDb).toHaveLength(0);
        });

        it('должен вернуть 400, если body короче 10 символов или correctAnswers пустой', async () => {
            await request(app.getHttpServer())
                .post('/sa/quiz/questions')
                .set('Authorization', validBasicAuth)
                .send({
                    body: 'Короткий',
                    correctAnswers: ['ответ'],
                })
                .expect(400);

            await request(app.getHttpServer())
                .post('/sa/quiz/questions')
                .set('Authorization', validBasicAuth)
                .send({
                    body: 'Валидный вопрос длиной больше десяти символов?',
                    correctAnswers: [],
                })
                .expect(400);

            const rowsInDb = await dataSource.query('SELECT * FROM "questions";');
            expect(rowsInDb).toHaveLength(0);
        });

        it('должен вернуть 401 без авторизации или с неверным паролем', async () => {
            const payload = {
                body: 'Валидный вопрос длиной больше десяти символов?',
                correctAnswers: ['ответ'],
            };

            await request(app.getHttpServer())
                .post('/sa/quiz/questions')
                .send(payload)
                .expect(401);

            await request(app.getHttpServer())
                .post('/sa/quiz/questions')
                .set('Authorization', invalidBasicAuth)
                .send(payload)
                .expect(401);
        });
    });


    describe('GET /sa/quiz/questions', () => {
        // Сид: 3 вопроса (1 опубликуем напрямую в БД, 2 оставим неопубликованными)
        async function seedQuestions() {
            const first = await request(app.getHttpServer())
                .post('/sa/quiz/questions')
                .set('Authorization', validBasicAuth)
                .send({
                    body: 'Какой порт по умолчанию использует PostgreSQL?',
                    correctAnswers: ['5432'],
                })
                .expect(201);

            const second = await request(app.getHttpServer())
                .post('/sa/quiz/questions')
                .set('Authorization', validBasicAuth)
                .send({
                    body: 'Что делает оператор ILIKE в PostgreSQL?',
                    correctAnswers: ['поиск без учёта регистра'],
                })
                .expect(201);

            const third = await request(app.getHttpServer())
                .post('/sa/quiz/questions')
                .set('Authorization', validBasicAuth)
                .send({
                    body: 'Какой тип данных подходит для бинарного JSON в Postgres?',
                    correctAnswers: ['jsonb'],
                })
                .expect(201);

            await dataSource.query(
                'UPDATE "questions" SET "published" = true WHERE "id" = $1;',
                [first.body.id],
            );

            return {
                publishedId: first.body.id as string,
                unpublishedIds: [second.body.id, third.body.id] as string[],
            };
        }

        it('должен вернуть 401 без авторизации', async () => {
            await request(app.getHttpServer())
                .get('/sa/quiz/questions')
                .expect(401);
        });

        it('должен вернуть список с дефолтной пагинацией и pagesCount', async () => {
            await seedQuestions();

            const res = await request(app.getHttpServer())
                .get('/sa/quiz/questions')
                .set('Authorization', validBasicAuth)
                .expect(200);

            // console.log(res.body);

            expect(res.body).toMatchObject({
                page: 1,
                pageSize: 10,
                totalCount: 3,
                pagesCount: 1,
                items: expect.any(Array),
            });
            expect(res.body.items).toHaveLength(3);
            expect(res.body.items[0]).toMatchObject({
                id: expect.any(String),
                body: expect.any(String),
                correctAnswers: expect.any(Array),
                published: expect.any(Boolean),
                createdAt: expect.any(String),
                updatedAt: expect.any(String),
            });
        });

        it('должен фильтровать по publishedStatus (published / notPublished / all) и пересчитывать totalCount', async () => {
            const { publishedId } = await seedQuestions();

            const publishedRes = await request(app.getHttpServer())
                .get('/sa/quiz/questions?publishedStatus=published')
                .set('Authorization', validBasicAuth)
                .expect(200);

            expect(publishedRes.body.totalCount).toBe(1);
            expect(publishedRes.body.pagesCount).toBe(1);
            expect(publishedRes.body.items).toHaveLength(1);
            expect(publishedRes.body.items[0].id).toBe(publishedId);

            const notPublishedRes = await request(app.getHttpServer())
                .get('/sa/quiz/questions?publishedStatus=notPublished')
                .set('Authorization', validBasicAuth)
                .expect(200);

            expect(notPublishedRes.body.totalCount).toBe(2);
            expect(notPublishedRes.body.items).toHaveLength(2);
            expect(
                notPublishedRes.body.items.every((q: { published: boolean }) => !q.published),
            ).toBe(true);

            const allRes = await request(app.getHttpServer())
                .get('/sa/quiz/questions?publishedStatus=all')
                .set('Authorization', validBasicAuth)
                .expect(200);

            expect(allRes.body.totalCount).toBe(3);
            expect(allRes.body.items).toHaveLength(3);
        });

        it('должен искать по bodySearchTerm без учёта регистра и игнорировать пустой параметр', async () => {
            await seedQuestions();

            const emptyTermRes = await request(app.getHttpServer())
                .get('/sa/quiz/questions?bodySearchTerm=')
                .set('Authorization', validBasicAuth)
                .expect(200);

            expect(emptyTermRes.body.totalCount).toBe(3);

            const searchRes = await request(app.getHttpServer())
                .get('/sa/quiz/questions?bodySearchTerm=postgresql')
                .set('Authorization', validBasicAuth)
                .expect(200);

            expect(searchRes.body.totalCount).toBe(2);
            expect(searchRes.body.items).toHaveLength(2);
        });

        it('должен корректно применять pageNumber, pageSize и sortDirection', async () => {
            await seedQuestions();

            const pageRes = await request(app.getHttpServer())
                .get('/sa/quiz/questions?pageNumber=2&pageSize=2&sortBy=body&sortDirection=asc')
                .set('Authorization', validBasicAuth)
                .expect(200);

            expect(pageRes.body).toMatchObject({
                page: 2,
                pageSize: 2,
                totalCount: 3,
                pagesCount: 2,
            });
            expect(pageRes.body.items).toHaveLength(1);
        });

        it('должен вернуть 400 при невалидном publishedStatus', async () => {
            const res = await request(app.getHttpServer())
                .get('/sa/quiz/questions?publishedStatus=invalid')
                .set('Authorization', validBasicAuth)
                .expect(400);

            expect(res.body).toMatchObject({
                errorsMessages: expect.arrayContaining([
                    expect.objectContaining({
                        field: 'publishedStatus',
                    }),
                ]),
            });
        });
    });

    describe('DELETE /sa/quiz/questions/:id', () => {
        const nonExistentUuid = '550e8400-e29b-41d4-a716-446655440000';

        async function createQuestion() {
            const res = await request(app.getHttpServer())
                .post('/sa/quiz/questions')
                .set('Authorization', validBasicAuth)
                .send({
                    body: 'Какой порт по умолчанию использует PostgreSQL?',
                    correctAnswers: ['5432'],
                })
                .expect(201);

            return res.body.id as string;
        }

        it('должен вернуть 401 без авторизации или с неверным паролем', async () => {
            const id = await createQuestion();

            await request(app.getHttpServer())
                .delete(`/sa/quiz/questions/${id}`)
                .expect(401);

            await request(app.getHttpServer())
                .delete(`/sa/quiz/questions/${id}`)
                .set('Authorization', invalidBasicAuth)
                .expect(401);
        });

        it('должен вернуть 400 в формате errorsMessages при невалидном UUID', async () => {
            const res = await request(app.getHttpServer())
                .delete('/sa/quiz/questions/not-a-uuid')
                .set('Authorization', validBasicAuth)
                .expect(400);

            expect(res.body).toMatchObject({
                errorsMessages: [
                    {
                        field: 'id',
                        message: 'Validation failed (uuid is expected)',
                    },
                ],
            });
        });

        it('должен вернуть 404, если вопрос с валидным UUID не найден', async () => {
            await request(app.getHttpServer())
                .delete(`/sa/quiz/questions/${nonExistentUuid}`)
                .set('Authorization', validBasicAuth)
                .expect(404);
        });

        it('должен выполнить soft-delete (204), проставить deleted_at и скрыть вопрос из GET списка', async () => {
            const id = await createQuestion();

            await request(app.getHttpServer())
                .delete(`/sa/quiz/questions/${id}`)
                .set('Authorization', validBasicAuth)
                .expect(204);

            // Строка остаётся в таблице, но получает deleted_at
            const rows = await dataSource.query(
                'SELECT id, deleted_at, updated_at FROM "questions" WHERE id = $1;',
                [id],
            );

            console.log("question.id inside test: ", rows[0].deleted_at);
            expect(rows).toHaveLength(1);
            expect(rows[0].deleted_at).not.toBeNull();

            // В списке админки удалённый вопрос не должен возвращаться и учитываться в totalCount
            const listRes = await request(app.getHttpServer())
                .get('/sa/quiz/questions')
                .set('Authorization', validBasicAuth)
                .expect(200);

            expect(listRes.body.totalCount).toBe(0);
            expect(listRes.body.items).toHaveLength(0);
        });

        it('должен вести себя предсказуемо при повторном DELETE по уже удалённому вопросу', async () => {
            const id = await createQuestion();

            await request(app.getHttpServer())
                .delete(`/sa/quiz/questions/${id}`)
                .set('Authorization', validBasicAuth)
                .expect(204);

            const secondRes = await request(app.getHttpServer())
                .delete(`/sa/quiz/questions/${id}`)
                .set('Authorization', validBasicAuth);

            // Сейчас SQLfindQuestionById делает обычный findOneBy({ id }), поэтому повторный DELETE вернёт 404.
            // Если позже переведёшь репозиторий на фильтр deleted_at IS NULL — поведение останется тем же.
            expect(secondRes.status).toBe(404);
        });
    });
});