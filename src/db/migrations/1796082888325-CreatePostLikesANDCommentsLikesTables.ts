import { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePostLikesANDCommentsLikesTables1796081064789 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Создаем ENUM, если его еще нет
        await queryRunner.query(`
            CREATE TYPE like_status_enum AS ENUM ('None', 'Like', 'Dislike');
        `);

        // Создаем таблицу
        await queryRunner.query(`
            CREATE TABLE public.post_likes (
                                               post_id UUID NOT NULL,
                                               user_id UUID NOT NULL,
                                               status like_status_enum NOT NULL DEFAULT 'None',
                                               added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                                               PRIMARY KEY (post_id, user_id),
                                               CONSTRAINT fk_post_likes_post FOREIGN KEY (post_id) REFERENCES public.posts (id) ON DELETE CASCADE,
                                               CONSTRAINT fk_post_likes_user FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
            );
        `);

        // Создаем частичный индекс
        await queryRunner.query(`
            CREATE INDEX idx_post_likes_newest
                ON public.post_likes (post_id, added_at DESC)
                WHERE status = 'Like';
        `);

        // Создаем таблицу лайков комментариев
        // (тип like_status_enum уже создан в предыдущей миграции для постов)
        await queryRunner.query(`
            CREATE TABLE public.comment_likes (
                comment_id UUID NOT NULL,
                user_id UUID NOT NULL,
                status like_status_enum NOT NULL DEFAULT 'None',
                added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                
                PRIMARY KEY (comment_id, user_id),
                
                CONSTRAINT fk_comment_likes_comment 
                    FOREIGN KEY (comment_id) 
                    REFERENCES public.comments (id) 
                    ON DELETE CASCADE,
                    
                CONSTRAINT fk_comment_likes_user 
                    FOREIGN KEY (user_id) 
                    REFERENCES public.users (id) 
                    ON DELETE CASCADE
            );
        `);

        // Опциональный индекс для оптимизации выборок (если потребуется сортировать/фильтровать лайки комментариев)
        await queryRunner.query(`
            CREATE INDEX idx_comment_likes_newest
            ON public.comment_likes (comment_id, added_at DESC)
            WHERE status = 'Like';
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX IF EXISTS public.idx_comment_likes_newest;`);
        await queryRunner.query(`DROP TABLE IF EXISTS public.comment_likes;`);

        await queryRunner.query(`DROP INDEX IF EXISTS public.idx_post_likes_newest;`);
        await queryRunner.query(`DROP TABLE IF EXISTS public.post_likes;`);
        await queryRunner.query(`DROP TYPE IF EXISTS like_status_enum;`);
    }

}
