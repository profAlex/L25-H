import { Injectable } from '@nestjs/common';
import { SQLCommentViewDto } from '../../api/view-dto/comments.view-dto';
import { GetCommentsQueryParams } from '../../api/input-dto/get-comments-query-params.input-dto';
import { PaginatedViewDto } from '../../../../../core/dto/base.paginated.view-dto';
import { DataSource, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Comment } from '../../domain/type-orm-comment.entity';

export interface SQLcommentQueryRawDto {
    id: string;
    content: string;
    userId: string;
    userLogin: string | null; // Защищает от NULL
    createdAt: Date | string; // Защищает от объекта Date
    likesCount: number | string; // Защищает от строк из COUNT()
    dislikesCount: number | string; // Защищает от строк из COUNT()
    myStatus: string;
}

@Injectable()
export class CommentsQueryRepository {
    constructor(
        private readonly dataSource: DataSource,
        @InjectRepository(Comment)
        private readonly commentRepository: Repository<Comment>,
    ) {}

    // async SQLgetCommentById(
    //     commentId: string,
    //     userId?: string | undefined,
    // ): Promise<SQLCommentViewDto | null> {
    //     // {
    //     //     "id": "string",
    //     //     "content": "string",
    //     //     "commentatorInfo": {
    //     //         "userId": "string",
    //     //         "userLogin": "string"
    //     //     },
    //     //     "createdAt": "2026-09-25T19:08:52.356Z",
    //     //     "likesInfo": {
    //     //         "likesCount": 0,
    //     //         "dislikesCount": 0,
    //     //         "myStatus": "None"
    //     //     }
    //     // }
    //
    //     const commentInfoQuery = `
    //         SELECT c.id,
    //                c.content,
    //                c.user_id                  AS "userId",
    //                u.login                    AS "userLogin",
    //                c.created_at               AS "createdAt",
    //                c.likes_count              AS "likesCount",
    //                c.dislikes_count           AS "dislikesCount",
    //                COALESCE(l.status, 'None') AS "myStatus"
    //         FROM public.comments c
    //                  -- Пользователя и лайки соединяем через LEFT JOIN (юзер может быть удален, а лайка может не быть)
    //                  LEFT JOIN public.users u ON c.user_id = u.id AND u.deleted_at IS NULL
    //                  LEFT JOIN public.comment_likes l ON c.id = l.comment_id AND l.user_id = $1
    //
    //             -- Пост и Блог проверяем строго через INNER JOIN
    //                  INNER JOIN public.posts p ON c.post_id = p.id
    //                  INNER JOIN public.blogs b ON p.blog_id = b.id
    //         WHERE c.id = $2
    //           -- Вся цепочка родительских объектов должна быть не удалена, чтобы гарантировать lazy cascade soft deletion
    //           AND c.deleted_at IS NULL
    //           AND p.deleted_at IS NULL
    //           AND b.deleted_at IS NULL;
    //     `;
    //
    //     const [commentRow] = await this.dataSource.query<
    //         SQLcommentQueryRawDto[]
    //     >(commentInfoQuery, [userId ?? null, commentId]);
    //
    //     if (!commentRow) {
    //         return null;
    //     }
    //
    //     return SQLCommentViewDto.mapSQLRowToView(commentRow);
    // }

    async SQLgetCommentById(
        commentId: string,
        userId?: string | undefined,
    ): Promise<SQLCommentViewDto | null> {
        // {
        //     "id": "string",
        //     "content": "string",
        //     "commentatorInfo": {
        //         "userId": "string",
        //         "userLogin": "string"
        //     },
        //     "createdAt": "2026-09-25T19:08:52.356Z",
        //     "likesInfo": {
        //         "likesCount": 0,
        //         "dislikesCount": 0,
        //         "myStatus": "None"
        //     }
        // }

        const queryBuilder = this.commentRepository.createQueryBuilder('c');

        // соединяем с юзером (автором комментария)
        queryBuilder.leftJoin('users', 'u', 'c.user_id = u.id AND u.deleted_at IS NULL')
        queryBuilder.leftJoin('comment_likes', 'cl', 'cl.comment_id = c.id AND cl.user_id = :sentUserId',
            { sentUserId: userId ?? null });

        queryBuilder.innerJoin('posts', 'p', 'c.post_id = p.id AND p.deleted_at IS NULL');
        queryBuilder.innerJoin('blogs', 'b', 'p.blog_id = b.id AND b.deleted_at IS NULL');

        queryBuilder.where('c.deleted_at IS NULL');
        queryBuilder.andWhere('c.id = :sentCommentId', {sentCommentId: commentId});
        // queryBuilder.andWhere('u.deleted_at IS NULL');

        queryBuilder.select([
            'c.id AS "id"',
            'c.content AS "content"',
            'c.user_id AS "userId"',
            'u.login AS "userLogin"',
            'c.created_at AS "createdAt"',
            'c.likes_count AS "likesCount"',
            'c.dislikes_count AS "dislikesCount"',
            'COALESCE(cl.status, \'None\') AS "myStatus"',
        ]);

        const commentRow = await queryBuilder.getRawOne();

        if (!commentRow) {
            return null;
        }

        return SQLCommentViewDto.mapSQLRowToView(commentRow);
    }


    // async SQLgetCommentsByPostId({
    //     postId,
    //     query,
    //     userId,
    // }: {
    //     postId: string;
    //     query: GetCommentsQueryParams;
    //     userId?: string | undefined;
    // }): Promise<PaginatedViewDto<SQLCommentViewDto>> {
    //     // ITEMS VIEW STRUCTURE
    //     /*
    //     {
    //         "pagesCount": 0,
    //         "page": 0,
    //         "pageSize": 0,
    //         "totalCount": 0,
    //         "items": [
    //             {
    //                 "id": "string",
    //                 "content": "string",
    //                 "commentatorInfo": {
    //                     "userId": "string",
    //                     "userLogin": "string"
    //                 },
    //                 "createdAt": "2026-10-01T20:37:02.725Z",
    //                 "likesInfo": {
    //                     "likesCount": 0,
    //                     "dislikesCount": 0,
    //                     "myStatus": "None"
    //                 }
    //             }
    //         ]
    //     }
    //     */
    //
    //     const { sortBy, sortDirection, pageNumber, pageSize } = query;
    //
    //     const sortingMap: Record<string, string> = {
    //         id: 'c.id',
    //         content: 'c.content',
    //         createdAt: 'c.created_at',
    //     };
    //
    //     const sortingClause = sortingMap[sortBy] || 'c.created_at';
    //     const directionClause =
    //         sortDirection?.trim().toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    //     const limit = pageSize;
    //     const offset = query.calculateSkip();
    //
    //     const commentInfoQuery = `
    //         SELECT c.id,
    //                c.content,
    //                c.user_id                   AS "userId",
    //                u.login                     AS "userLogin",
    //                c.created_at                AS "createdAt",
    //                c.likes_count               AS "likesCount",
    //                c.dislikes_count            AS "dislikesCount",
    //                COALESCE(cl.status, 'None') AS "myStatus"
    //         FROM comments c
    //                  LEFT JOIN users u ON u.id = c.user_id
    //                  LEFT JOIN comment_likes cl ON c.id = cl.comment_id AND cl.user_id = $1
    //                  INNER JOIN public.posts p ON p.id = c.post_id
    //                  INNER JOIN public.blogs b ON b.id = p.blog_id
    //         WHERE c.post_id = $2
    //           AND c.deleted_at IS NULL
    //           AND p.deleted_at IS NULL
    //           AND b.deleted_at IS NULL
    //         ORDER BY ${sortingClause} ${directionClause}
    //         LIMIT $3 OFFSET $4;
    //     `;
    //
    //     const countQuery = `
    //         SELECT COUNT(*)::int AS "totalCount"
    //         FROM public.comments c
    //                  INNER JOIN public.posts p ON p.id = c.post_id
    //                  INNER JOIN public.blogs b ON b.id = p.blog_id
    //         WHERE c.deleted_at IS NULL
    //           AND p.deleted_at IS NULL
    //           AND b.deleted_at IS NULL
    //           AND c.post_id = $1;
    //     `;
    //
    //     const [commentRows, countResult] = await Promise.all([
    //         this.dataSource.query<SQLcommentQueryRawDto[]>(commentInfoQuery, [
    //             userId ?? null,
    //             postId,
    //             limit,
    //             offset,
    //         ]),
    //         this.dataSource.query<{ totalCount: number }[]>(countQuery, [
    //             postId,
    //         ]),
    //     ]);
    //
    //     const totalCount = countResult[0]?.totalCount ?? 0;
    //
    //     // сразу возвращаем пустой результат и не делаем 2-й запрос если постов нет
    //     if (!commentRows.length) {
    //         return PaginatedViewDto.mapToView<SQLCommentViewDto>({
    //             items: [],
    //             page: pageNumber,
    //             size: pageSize,
    //             totalCount: totalCount,
    //         });
    //     }
    //
    //     return PaginatedViewDto.mapToView<SQLCommentViewDto>({
    //         items: commentRows.map((comment) =>
    //             SQLCommentViewDto.mapSQLRowToView(comment),
    //         ),
    //         page: pageNumber,
    //         size: pageSize,
    //         totalCount: totalCount,
    //     });
    // }


    async SQLgetCommentsByPostId({
                                     postId,
                                     query,
                                     userId,
                                 }: {
        postId: string;
        query: GetCommentsQueryParams;
        userId?: string | undefined;
    }): Promise<PaginatedViewDto<SQLCommentViewDto>> {
        const { sortBy, sortDirection, pageNumber, pageSize } = query;

        const queryBuilder = this.commentRepository.createQueryBuilder('c');

        // джоины
        queryBuilder.leftJoin('users', 'u', 'u.id = c.user_id');
        queryBuilder.leftJoin(
            'comment_likes',
            'cl',
            'cl.comment_id = c.id AND cl.user_id = :sentUserId',
            { sentUserId: userId ?? null },
        );
        queryBuilder.innerJoin('c.post', 'p');
        queryBuilder.innerJoin('p.blog', 'b');

        queryBuilder.where('c.deleted_at IS NULL');
        queryBuilder.andWhere('p.deleted_at IS NULL');
        queryBuilder.andWhere('b.deleted_at IS NULL');
        queryBuilder.andWhere('c.post_id = :postId', { postId });

        // считаем общее количество СТРОГО ДО сортировки, офсетов и лимитов
        const totalCount = await queryBuilder.getCount();

        // сортировка
        const sortingMap: Record<string, string> = {
            id: 'c.id',
            content: 'c.content',
            createdAt: 'c.created_at',
        };

        const sortByColumn = sortingMap[sortBy] || 'c.created_at';
        const directionClause =
            sortDirection?.trim().toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

        queryBuilder.orderBy(sortByColumn, directionClause);

        // пагинация как и в методе SQLgetPostsByBlogId
        const skip = query.calculateSkip();
        queryBuilder.offset(skip);
        queryBuilder.limit(pageSize);

        // выбор полей с маппингом в плоские camelCase ключи (чеез getRawMany)
        queryBuilder.select([
            'c.id AS "id"',
            'c.content AS "content"',
            'c.user_id AS "userId"',
            'u.login AS "userLogin"',
            'c.created_at AS "createdAt"',
            'c.likes_count AS "likesCount"',
            'c.dislikes_count AS "dislikesCount"',
            'COALESCE(cl.status, \'None\') AS "myStatus"',
        ]);

        const commentRows = await queryBuilder.getRawMany();

        // если комментариев нет — сразу отдаем пустой результат
        if (!commentRows.length) {
            return PaginatedViewDto.mapToView<SQLCommentViewDto>({
                items: [],
                page: pageNumber,
                size: pageSize,
                totalCount: totalCount,
            });
        }

        // возвращаем смаппленные элементы
        return PaginatedViewDto.mapToView<SQLCommentViewDto>({
            items: commentRows.map((comment) =>
                SQLCommentViewDto.mapSQLRowToView(comment),
            ),
            page: pageNumber,
            size: pageSize,
            totalCount: totalCount,
        });
    }
}
