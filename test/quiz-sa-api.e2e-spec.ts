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


    // перенести в другой спек для проверки эндпоинта ГЕТ
    // describe('GET /sa/quiz/questions (transform: true)', () => {
    //     beforeEach(async () => {
    //         await request(app.getHttpServer())
    //             .post('/sa/quiz/questions')
    //             .set('Authorization', validBasicAuth)
    //             .send({
    //                 body: 'Какой порт по умолчанию использует PostgreSQL?',
    //                 correctAnswers: ['5432'],
    //             })
    //             .expect(201);
    //     });
    //
    //     it('должен применить дефолты query-параметров и нормализовать пустой bodySearchTerm', async () => {
    //         const res = await request(app.getHttpServer())
    //             .get('/sa/quiz/questions?bodySearchTerm=&pageNumber=1&pageSize=10')
    //             .set('Authorization', validBasicAuth)
    //             .expect(200);
    //
    //         expect(res.body).toMatchObject({
    //             page: 1,
    //             pageSize: 10,
    //             totalCount: 1,
    //             items: expect.any(Array),
    //         });
    //         expect(res.body.items).toHaveLength(1);
    //     });
    // });
});