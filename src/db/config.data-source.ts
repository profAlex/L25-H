// ниже - TLDR почему именно так
// более подробно - в конце файла,

// т.к. оказывается совершенно невозможным прицепить уже созданный класс AppConfig
// вместе с его уже разработанными проверками подцепляемыми .env файлов,
// видимо изза того что вся обвязка, которая тянется за модулем ConfigModule и
// классом ConfigService - мы создаем минимальную обвязку, необходимую
// для осуществления выбора необходимого файла с переменными окружения
// и для проверок наличия переменных внутри него
import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { join } from 'path';
import { Blog } from '../modules/bloggers-platform/blogs/domain/type-orm-blog.entity';
import { Post } from '../modules/bloggers-platform/posts/domain/type-orm-post.entity';
import { User } from '../modules/user-accounts/domain/type-orm-user.entity';
import { UserSession } from '../modules/authorisation/domain/type-orm-session.entity';

const rootDir = process.cwd();
const nodeEnv = process.env.NODE_ENV;

const envFiles = [
    process.env.ENV_FILE_PATH ? process.env.ENV_FILE_PATH.trim() : null,
    nodeEnv ? join(rootDir, 'src', 'env', `.env.${nodeEnv}.local`) : null,
    nodeEnv ? join(rootDir, 'src', 'env', `.env.${nodeEnv}`) : null,
    join(rootDir, '.env.production'),
    join(rootDir, '.env'),
].filter(Boolean);

for (const envPath of envFiles) {
    if (envPath) {
        config({ path: envPath });
    }
}

if (!process.env.POSTGRES_URI) {
    throw new Error('Ошибка конфигурации: POSTGRES_URI не задан в .env');
}

const dataSource = new DataSource({
    url: process.env.POSTGRES_URI,
    type: 'postgres',
    ssl: { rejectUnauthorized: false },
    synchronize: false,
    migrations: [join(rootDir, 'src', 'db', 'migrations', '**/*{.ts,.js}')],
    entities: [join(rootDir, 'src', '**', '*.entity{.ts,.js}')],
    // entities: [Blog, Post, User, UserSession],
});

// // для отладки и проверки что энтити цепляет и находит
// dataSource.initialize().then(() => {
//     console.log('📌 TypeORM нашла энтити:', dataSource.entityMetadatas.map(e => e.name));
//     process.exit(0);
// }).catch(err => {
//     console.error('❌ Ошибка инициализации DataSource:', err);
//     process.exit(1);
// });

export default dataSource;
// В чем была проблема с typeorm-ts-node-esm?
//
// 1. Пакет typeorm-ts-node-esm — это отдельная маленькая утилита, созданная разработчиками
// TypeORM давным-давно, когда в экосистеме Node.js только зарождалась поддержка ECMAScript Modules (ESM).
//
//     Проблема «черного ящика»: Эта утилита является жестко зашитой оберткой. Она пытается
//     сама управлять тем, как запускать ts-node и передавать аргументы в Node.js. Из-за этого
//     она «слепа» к специфичным настройкам конкретного tsconfig.json и особенностям вашего окружения
//     (например, к тому, как ваш терминал обрабатывает пути или как сторонние утилиты вроде
//     dotenvx выводят свои логи).
//
//     Смешение контекстов (CJS и ESM): Под капотом typeorm-ts-node-esm часто пыталась
//     подгрузить ESM-модули через механизмы CommonJS-загрузчика (или наоборот), из-за чего Node.js
//     падал на этапе компиляции кода (SyntaxError: Invalid or unexpected token), натыкаясь
//     на несовместимость синтаксиса или мусор в потоке вывода.
//
// 2. Как сработал нативный флаг --import ts-node/esm?
// В современных версиях Node.js (начиная с Node v18.19+ и v20+) появился мощный стандартный
// флаг --import (или --require для старого CommonJS):
// node --import ts-node/esm ./node_modules/typeorm/cli.js migration:generate ...
//
// Произошло следующее:
//
//     Нативный старт Node.js: Мы передали управление напрямую в официальный движок Node.js,
//     исключив любые посредники в виде устаревших утилит-оберток.
//
//     Перехват на лету (--import): Флаг --import говорит Node.js: «Перед тем как начать
//     выполнять основной скрипт TypeORM CLI, возьми модуль ts-node/esm и подключи его в память».
//
//     Честная трансляция TypeScript: Пакет ts-node/esm регистрирует в Node.js официальный
//     хук разрешения модулей (module loader hook). Когда Node.js натыкается на ваш файл
//     config.data-source.ts (написанный на TypeScript), хук перехватывает его, на лету
//     компилирует в чистый JavaScript с учетом вашего tsconfig.json и отдает движку Node.js
//     уже готовый код без синтаксических ошибок.