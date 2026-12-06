import { InjectModel } from '@nestjs/mongoose';
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { GetCommentsQueryParams } from '../api/input-dto/get-comments-query-params.input-dto';
import { PaginatedViewDto } from '../../../../core/dto/base.paginated.view-dto';
import { SortDirection } from '../../../../core/dto/base.query-params.input-dto';
import { CreateCommentApiInputDto } from '../api/input-dto/create-comment.api.input-dto';
import { LikeStatus } from '../../../../core/enums/like-status.enum';
import { DataSource, IsNull, Repository } from 'typeorm';
import { CounterDirection } from '../../likes/infrastructure/comment-likes.command-repository';
import { SQLComment } from '../domain/sql-comment.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Comment } from '../domain/type-orm-comment.entity';

export interface SQLRawCommentDto {
    id: string;
    content: string;
    postId: string;
    userId: string;
    likesCount: number;
    dislikesCount: number;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
}

@Injectable()
export class CommentsCommandRepository {
    constructor(
        private readonly dataSource: DataSource,
        @InjectRepository(Comment)
        private readonly commentRepository: Repository<Comment>,
    ) {}

    // async SQLsaveUpdate(comment: SQLComment): Promise<void> {
    //     const query = `
    //         UPDATE comments
    //         SET content    = $2,
    //             updated_at = $3,
    //             deleted_at = $4
    //         WHERE id = $1;
    //     `;
    //     const queryParams = [
    //         comment.id,
    //         comment.content,
    //         comment.updatedAt,
    //         comment.deletedAt,
    //     ];
    //
    //     await this.dataSource.query(query, queryParams);
    // }


    async SQLsaveUpdate(comment: SQLComment): Promise<void> {
        // сначала конвертируем доменную модель в TypeORM сущность
        const commentEntity = Comment.fromDomainToEntity(comment);

        // сохраняем через стандартный .save()
        await this.commentRepository.save(commentEntity);
    }


    // async SQLsaveCreate(comment: SQLComment): Promise<string> {
    //     const query = `
    //         INSERT INTO comments (content, post_id, user_id, likes_count, dislikes_count, created_at, updated_at,
    //                               deleted_at)
    //         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    //         RETURNING id;
    //     `;
    //
    //     const queryParams = [
    //         comment.content,
    //         comment.postId,
    //         comment.userId,
    //         comment.likesCount,
    //         comment.dislikesCount,
    //         comment.createdAt,
    //         comment.updatedAt,
    //         comment.deletedAt,
    //     ];
    //
    //     const [result] = await this.dataSource.query<{ id: string }[]>(
    //         query,
    //         queryParams,
    //     );
    //
    //     return result.id;
    // }


    async SQLsaveCreate(comment: SQLComment): Promise<string> {
        // сначала конвертируем доменную модель в TypeORM сущность
        const commentEntity = Comment.fromDomainToEntity(comment);

        // сохраняем через стандартный .save()
        const newComment = await this.commentRepository.save(commentEntity);

        return newComment.id;
    }


    // async SQLifCommentExists(commentId: string): Promise<boolean> {
    //     const query = `
    //         SELECT EXISTS (SELECT 1
    //                        FROM comments c
    //                                 INNER JOIN posts p ON c.post_id = p.id
    //                                 INNER JOIN blogs b ON p.blog_id = b.id
    //                        WHERE c.id = $1
    //                          AND c.deleted_at IS NULL
    //                          AND p.deleted_at IS NULL
    //                          AND b.deleted_at IS NULL) AS "exists";
    //     `;
    //
    //     const [queryRow] = await this.dataSource.query<{ exists: boolean }[]>(
    //         query,
    //         [commentId]
    //     );
    //
    //     return queryRow?.exists ?? false; // на случай если queryRow вернется как undefined по каким-то причинам
    // }

    async SQLifCommentExists(commentId: string): Promise<boolean> {
        const count = await this.commentRepository
            .createQueryBuilder('c')
            .innerJoin('c.post', 'p', 'p.deleted_at IS NULL')
            .innerJoin('p.blog', 'b', 'b.deleted_at IS NULL')
            .where('c.id = :sentCommentId', { sentCommentId: commentId })
            .andWhere('c.deleted_at IS NULL')
            .getCount();

        return count > 0;
    }

    // async SQLchangeCommentLikesCounter(
    //     commentId: string,
    //     direction: CounterDirection,
    // ): Promise<void> {
    //     const query = `
    //         UPDATE public.comments
    //         SET likes_count = GREATEST(0, likes_count + $2)
    //         WHERE id = $1
    //           AND deleted_at IS NULL;
    //     `;
    //
    //     await this.dataSource.query(query, [commentId, direction]);
    // }

    async SQLchangeCommentLikesCounter(
        commentId: string,
        direction: CounterDirection, // число: 1 или -1
    ): Promise<void> {
        await this.commentRepository
            .createQueryBuilder()
            .update(Comment)
            .set({
                // встроенный SQL-выразитель для безопасной математики
                likes_count: () => `GREATEST(0, likes_count + :sentDirection)`,
            })
            .where('id = :sentCommentId AND deleted_at IS NULL', {
                sentCommentId: commentId,
            })
            .setParameter('sentDirection', direction)
            .execute();
    }

    // async SQLchangeCommentDislikesCounter(
    //     commentId: string,
    //     direction: CounterDirection,
    // ): Promise<void> {
    //     const query = `
    //         UPDATE public.comments
    //         SET dislikes_count = GREATEST(0, dislikes_count + $2)
    //         WHERE id = $1
    //           AND deleted_at IS NULL;
    //     `;
    //
    //     await this.dataSource.query(query, [commentId, direction]);
    // }

    async SQLchangeCommentDislikesCounter(
        commentId: string,
        direction: CounterDirection,
    ): Promise<void> {
        await this.commentRepository
            .createQueryBuilder()
            .update(Comment)
            .set({
                // встроенный SQL-выразитель для безопасной математики
                dislikes_count: () =>
                    `GREATEST(0, dislikes_count + :sentDirection)`,
            })
            .where('id = :sentCommentId AND deleted_at IS NULL', {
                sentCommentId: commentId,
            })
            .setParameter('sentDirection', direction)
            .execute();
    }

    // async SQLswitchToLikeCommentCounter(commentId: string): Promise<void> {
    //     const query = `
    //         UPDATE public.comments
    //         SET dislikes_count = GREATEST(0, dislikes_count - 1),
    //             likes_count    = GREATEST(0, likes_count + 1)
    //         WHERE id = $1
    //           AND deleted_at IS NULL;
    //     `;
    //
    //     await this.dataSource.query(query, [commentId]);
    // }

    async SQLswitchToLikeCommentCounter(commentId: string): Promise<void> {
        await this.commentRepository
            .createQueryBuilder()
            .update(Comment)
            .set({
                dislikes_count: () => `GREATEST(0, dislikes_count - 1)`,
                likes_count: () => `GREATEST(0, likes_count + 1)`,
            })
            .where('id = :sentCommentId AND deleted_at IS NULL', {
                sentCommentId: commentId,
            })
            .execute();
    }

    // async SQLswitchToDislikeCommentCounter(commentId: string): Promise<void> {
    //     const query = `
    //         UPDATE public.comments
    //         SET likes_count    = GREATEST(0, likes_count - 1),
    //             dislikes_count = GREATEST(0, dislikes_count + 1)
    //         WHERE id = $1
    //           AND deleted_at IS NULL;
    //     `;
    //
    //     await this.dataSource.query(query, [commentId]);
    // }

    async SQLswitchToDislikeCommentCounter(commentId: string): Promise<void> {
        await this.commentRepository
            .createQueryBuilder()
            .update(Comment)
            .set({
                dislikes_count: () => `GREATEST(0, dislikes_count + 1)`,
                likes_count: () => `GREATEST(0, likes_count - 1)`,
            })
            .where('id = :sentCommentId AND deleted_at IS NULL', {
                sentCommentId: commentId,
            })
            .execute();
    }

    // async SQLfindCommentById(commentId: string): Promise<SQLComment | null> {
    //     const query = `
    //         SELECT c.id,
    //                c.content,
    //                c.post_id        AS "postId",
    //                c.user_id        AS "userId",
    //                c.likes_count    AS "likesCount",
    //                c.dislikes_count AS "dislikesCount",
    //                c.created_at     AS "createdAt",
    //                c.updated_at     AS "updatedAt",
    //                c.deleted_at     AS "deletedAt"
    //         FROM public.comments c
    //                  INNER JOIN public.posts p ON c.post_id = p.id
    //                  INNER JOIN public.blogs b ON p.blog_id = b.id
    //         WHERE c.id = $1
    //           AND c.deleted_at IS NULL
    //           AND p.deleted_at IS NULL
    //           AND b.deleted_at IS NULL;
    //     `;
    //
    //     const [commentRow] = await this.dataSource.query<SQLRawCommentDto[]>(
    //         query,
    //         [commentId],
    //     );
    //
    //     if (!commentRow) {
    //         return null;
    //     }
    //
    //     return SQLComment.reconstructInstance(commentRow);
    // }

    async SQLfindCommentById(commentId: string): Promise<SQLComment | null> {
        const queryBuilder = this.commentRepository.createQueryBuilder('c');
        queryBuilder.where('c.id = :sentCommentId AND c.deleted_at IS NULL', {
            sentCommentId: commentId,
        });

        // queryBuilder.innerJoin('posts', 'p', 'p.id = c.post_id AND p.deleted_at IS NULL');
        queryBuilder.innerJoin('c.post', 'p', 'p.deleted_at IS NULL');
        // queryBuilder.innerJoin('blogs', 'b', 'b.id = p.blog_id AND b.deleted_at IS NULL');
        queryBuilder.innerJoin('p.blog', 'b', 'b.deleted_at IS NULL');

        queryBuilder.select([
            'c.id             AS "id"',
            'c.content        AS "content"',
            'c.post_id        AS "postId"',
            'c.user_id        AS "userId"',
            'c.likes_count    AS "likesCount"',
            'c.dislikes_count AS "dislikesCount"',
            'c.created_at     AS "createdAt"',
            'c.updated_at     AS "updatedAt"',
            'c.deleted_at     AS "deletedAt"',
        ]);

        const commentRow = await queryBuilder.getRawOne();

        if (!commentRow) {
            return null;
        }

        return SQLComment.reconstructInstance(commentRow);
    }
}
