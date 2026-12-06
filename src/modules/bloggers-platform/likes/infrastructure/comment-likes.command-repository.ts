import { Injectable } from '@nestjs/common';
import { LikeStatus } from '../../../../core/enums/like-status.enum';
import { DataSource, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Comment } from '../../comments/domain/type-orm-comment.entity';

function isLikeStatus(val: any): val is LikeStatus {
    return Object.values(LikeStatus).includes(val);
}

export type CounterDirection = 1 | -1;

@Injectable()
export class CommentLikesCommandRepository {
    constructor(
        // @InjectModel(CommentLike.name)
        // private CommentLikeModel: CommentLikeModelType,
        private readonly dataSource: DataSource,
        @InjectRepository(Comment)
        private readonly commentRepository: Repository<Comment>,
    ) {}

    // async save(commentLike: CommentLikeDocument): Promise<void> {
    //     await commentLike.save();
    // }
    //
    // async findSingleCommentLikeByCommentIdAndUserId({
    //     commentId,
    //     userId,
    // }: {
    //     commentId: string;
    //     userId: string;
    // }): Promise<CommentLikeDocument | null> {
    //     return this.CommentLikeModel.findOne({
    //         commentId,
    //         userId,
    //     });
    // }

    async SQLupdateLikeStatus(
        commentId: string,
        userId: string,
        status: LikeStatus,
    ): Promise<void> {
        const query = `
            INSERT INTO comment_likes (comment_id, user_id, status, added_at)
            VALUES ($1, $2, $3, NOW())
            ON CONFLICT (comment_id,
                user_id) DO UPDATE SET /*comment_id = EXCLUDED.comment_id,
                                       user_id    = EXCLUDED.user_id,*/
                                       status   = EXCLUDED.status,
                                       added_at = NOW();
        `;

        const queryParams = [commentId, userId, status];

        // console.log("query formed successfully");

        await this.dataSource.query(query, queryParams);
    }


    // async SQLupdateLikeStatus(
    //     commentId: string,
    //     userId: string,
    //     status: LikeStatus,
    // ): Promise<void> {
    //     await this.commentRepository.createQueryBuilder()
    //         .insert()
    //         .into('comment_likes')
    //         .values({
    //             commentId: commentId,
    //             userId: userId,
    //             status: status,
    //             addedAt: new Date(),
    //         })
    //         .orUpdate(['status', 'added_at'], ['comment_id', 'user_id'])
    //         // 1-й аргумент: какие колонки обновлять при конфликте
    //         // 2-й аргумент: поля составного первичного ключа (конфликт по ним)
    //         .execute();
    // }


    // async SQLgetLikeByCommentIdAndUserId({
    //     commentId,
    //     userId,
    // }: {
    //     commentId: string;
    //     userId: string;
    // }): Promise<LikeStatus | null> {
    //     const query = `
    //         SELECT status
    //         FROM comment_likes cl
    //                  INNER JOIN comments c ON (cl.comment_id = c.id)
    //                  INNER JOIN posts p ON (c.post_id = p.id)
    //                  INNER JOIN blogs b ON (p.blog_id = b.id)
    //         WHERE cl.comment_id = $1
    //           AND cl.user_id = $2
    //           AND c.deleted_at IS NULL
    //           AND p.deleted_at IS NULL
    //           AND b.deleted_at IS NULL;
    //     `;
    //
    //     const [commentLikeStatus] =
    //         await this.dataSource.query<{ status: string }[]>(query, [commentId, userId]);
    //
    //     if (!commentLikeStatus || !isLikeStatus(commentLikeStatus.status)) {
    //         return null;
    //     }
    //
    //     return commentLikeStatus.status;
    // }

    async SQLgetLikeByCommentIdAndUserId({
        commentId,
        userId,
    }: {
        commentId: string;
        userId: string;
    }): Promise<LikeStatus | null> {

        const queryBuilder = this.commentRepository.createQueryBuilder('c');

        queryBuilder.where('c.id = :sentCommentId AND c.deleted_at IS NULL', { sentCommentId: commentId });
        queryBuilder.innerJoin('comment_likes', 'cl', 'cl.comment_id = c.id AND cl.user_id = :sentUserId', { sentUserId: userId });
        queryBuilder.innerJoin('posts', 'p', 'c.post_id = p.id AND p.deleted_at IS NULL');
        queryBuilder.innerJoin('blogs', 'b', 'p.blog_id = b.id AND b.deleted_at IS NULL');

        queryBuilder.select([
            'cl.status AS "status"',
        ]);

        const commentLikeStatus = await queryBuilder.getRawOne();

        if (!commentLikeStatus || !isLikeStatus(commentLikeStatus.status)) {
            return null;
        }

        return commentLikeStatus.status;
    }
}
