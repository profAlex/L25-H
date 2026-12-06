import { Injectable } from '@nestjs/common';
import { LikeStatus } from '../../../../core/enums/like-status.enum';
import { DataSource, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Post } from '../../posts/domain/type-orm-post.entity';

function isLikeStatus(val: any): val is LikeStatus {
    return Object.values(LikeStatus).includes(val);
}

@Injectable()
export class PostLikesCommandRepository {
    constructor(
        private readonly dataSource: DataSource,
        @InjectRepository(Post)
        private readonly postRepository: Repository<Post>,
    ) {}

    // async SQLgetLikeByPostIdAndUserId(
    //     postId: string,
    //     userId: string,
    // ): Promise<LikeStatus | null> {
    //     const query = `
    //         SELECT pl.status AS "status"
    //         FROM post_likes pl
    //                  INNER JOIN posts p ON p.id = pl.post_id
    //                  INNER JOIN blogs b ON b.id = p.blog_id
    //         WHERE pl.post_id = $1
    //           AND pl.user_id = $2
    //           AND p.deleted_at IS NULL
    //           AND b.deleted_at IS NULL
    //         LIMIT 1;
    //     `;
    //
    //     const [result] = await this.dataSource.query<{ status: string }[]>(query, [
    //         postId,
    //         userId,
    //     ]);
    //
    //     // console.warn('<-- postLikeStatus.status value is: ', result?.status);
    //
    //     if (!result || !isLikeStatus(result.status)) {
    //         return null;
    //     }
    //
    //     return result.status;
    // }


    async SQLgetLikeByPostIdAndUserId(
        postId: string,
        userId: string,
    ): Promise<LikeStatus | null> {

        const queryBuilder = this.postRepository.createQueryBuilder('p');

        queryBuilder.where('p.id = :sentPostId AND p.deleted_at IS NULL', { sentPostId: postId });
        queryBuilder.innerJoin('post_likes', 'pl', 'pl.post_id = p.id AND pl.user_id = :sentUserId', { sentUserId: userId });
        queryBuilder.innerJoin('p.blog', 'b', 'p.blog_id = b.id AND b.deleted_at IS NULL');

        queryBuilder.select([
            'pl.status AS "status"',
        ]);

        const postLikeStatus = await queryBuilder.getRawOne();

        if (!postLikeStatus || !isLikeStatus(postLikeStatus.status)) {
            return null;
        }

        return postLikeStatus.status;
    }

    // для этого метода приходится оставить сырой SQL
    // изза разницы в поведении insert и select построителей typeORM для таблиц не имеющих typeORM-entity класса
    // 1. post_likes' для операторов SELECT (внутри QueryBuilder) воспринимает эту строку
    // буквально как имя таблицы в базе данных и проблем это не вызывает
    // 2. а вот у строителя вставки (QueryBuilder.insert()) логика устроена совсем иначе.
    // когда вызывается метод .into(target), TypeORM требует, чтобы target был классом сущности
    // (Decorated Entity), и эта команда принципиально не умеет принимать туда сырое строковое
    // имя таблицы вроде 'post_likes'.
    // поэтому если мы работаем с сырой таблицей - для вставки нам придется использовать сырой SQL через dataSource
    async SQLupdateLikeStatus(
        postId: string,
        userId: string,
        status: LikeStatus,
    ): Promise<void> {
        const query = `
            INSERT INTO post_likes (post_id, user_id, status, added_at)
            VALUES ($1, $2, $3, NOW())
            ON CONFLICT (post_id,
                user_id) DO UPDATE SET /*comment_id = EXCLUDED.comment_id,
                                       user_id    = EXCLUDED.user_id,*/
                status = EXCLUDED.status,
                added_at = NOW();
        `;

        const queryParams = [postId, userId, status];

        await this.dataSource.query(query, queryParams);
    }


    // async SQLupdateLikeStatus(
    //     postId: string,
    //     userId: string,
    //     status: LikeStatus,
    // ): Promise<void> {
    //     await this.postRepository.createQueryBuilder()
    //         .insert()
    //         .into('post_likes')
    //         .values({
    //             postId: postId,
    //             userId: userId,
    //             status: status,
    //             addedAt: new Date(),
    //         })
    //         .orUpdate(['status', 'added_at'], ['post_id', 'user_id'])
    //         // 1-й аргумент: какие колонки обновлять при конфликте
    //         // 2-й аргумент: поля составного первичного ключа (конфликт по ним)
    //         .execute();
    // }
}
