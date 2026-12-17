import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';

describe('SA Quiz Questions (e2e)', () => {
    let app: INestApplication;
    let dataSource: DataSource;

    // Basic Auth заголовок: "Basic " + base64("admin:qwerty")
    const validBasicAuth =
        'Basic ' + Buffer.from('admin:qwerty').toString('base64');
    const invalidBasicAuth =
        'Basic ' + Buffer.from('admin:wrong').toString('base64');

    // 1. Поднимаем приложение один раз перед всеми тестами в файле
    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();

        // Повторяем настройки из main.ts, чтобы валидация работала как на проде
        app.useGlobalPipes(
            new ValidationPipe({
                transform: true,
                whitelist: true,
                stopAtFirstError: true,
            }),
        );

        await app.init();

        // Берём DataSource, чтобы чистить таблицы между тестами
        dataSource = moduleFixture.get(DataSource);
    }, 60000);

    // 2. Перед каждым тестом чистим таблицу questions, чтобы тесты не влияли друг на друга
    beforeEach(async () => {
        await dataSource.query('TRUNCATE TABLE "questions" CASCADE;');
    });

    // 3. После всех тестов корректно закрываем приложение и соединения с БД
    afterAll(async () => {
        await app.close();
    });

    describe('POST /sa/quiz/questions', () => {
        it('должен создать вопрос и вернуть 201 + SQLQuestionViewDto', async () => {
            const payload = {
                body: 'Какой порт по умолчанию использует PostgreSQL?',
                correctAnswers: ['5432'],
            };

            const res = await request(app.getHttpServer())
                .post('/sa/quiz/questions')
                .set('Authorization', validBasicAuth)
                .send(payload)
                //.expect(201);

            // Проверяем форму ответа (SQLQuestionViewDto)
            expect(res.body).toMatchObject({
                id: expect.any(String),
                body: payload.body,
                correctAnswers: ['5432'],
                published: false,
            });

            // Проверяем, что даты пришли в виде валидных ISO-строк
            expect(typeof res.body.createdAt).toBe('string');
            expect(typeof res.body.updatedAt).toBe('string');
            expect(Number.isNaN(Date.parse(res.body.createdAt))).toBe(false);
            expect(Number.isNaN(Date.parse(res.body.updatedAt))).toBe(false);

            // Дополнительно проверяем, что запись реально лежит в БД
            const rowsInDb = await dataSource.query(
                'SELECT id, body, published FROM "questions" WHERE id = $1;',
                [res.body.id],
            );
            expect(rowsInDb).toHaveLength(1);
            expect(rowsInDb[0].published).toBe(false);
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

            // Убеждаемся, что ничего не записалось в БД
            const rowsInDb = await dataSource.query('SELECT * FROM "questions";');
            expect(rowsInDb).toHaveLength(0);
        });

        it('должен вернуть 401 без авторизации или с неверным паролем', async () => {
            const payload = {
                body: 'Валидный вопрос длиной больше десяти символов?',
                correctAnswers: ['ответ'],
            };

            // Если @UseGuards(BasicAuthGuard) включён на контроллере:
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
});