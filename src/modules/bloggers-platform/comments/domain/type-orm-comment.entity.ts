import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseDBEntity } from '../../../../core/postgres_db_entities/baseDBEntity';
import { Post } from '../../posts/domain/type-orm-post.entity';
import { User } from '../../../user-accounts/domain/type-orm-user.entity';
import { SQLBlog } from '../../blogs/domain/sql-blog.entity';
import { SQLComment } from './sql-comment.entity';

@Entity('comments')
export class Comment extends BaseDBEntity {
    @Column({ type: 'varchar', length: 300, nullable: false })
    content: string;

    @Column({ name: 'post_id', type: 'uuid', nullable: false })
    @Index()
    post_id: string;

    @Column({ name: 'user_id', type: 'uuid', nullable: false })
    user_id: string;

    @Column({ name: 'likes_count', type: 'int', default: 0, nullable: false })
    likes_count: number = 0;

    @Column({
        name: 'dislikes_count',
        type: 'int',
        default: 0,
        nullable: false,
    })
    dislikes_count: number = 0;

    // связь с постом
    @ManyToOne(() => Post, /*(post) => post.comments,*/ { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'post_id', referencedColumnName: 'id' })
    post: Post;

    // связь с юзверем
    @ManyToOne(() => User, /*(user) => user.comments,*/ { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id', referencedColumnName: 'id' })
    user: User;

    // id: string;
    // content: string;
    // postId: string;
    // userId: string;
    // likesCount: number;
    // dislikesCount: number;
    // createdAt: Date;
    // updatedAt: Date;
    // deletedAt: Date | null;

    static fromDomainToEntity(domainComment: SQLComment): Comment {
        const entity = new Comment();

        // если у доменной модели уже есть сгенерированный ID (например, при обновлении)
        if (domainComment.id) {
            entity.id = domainComment.id;
        }

        entity.content = domainComment.content;
        entity.post_id = domainComment.postId;
        entity.user_id = domainComment.userId;
        entity.likes_count = domainComment.likesCount;
        entity.dislikes_count = domainComment.dislikesCount;

        // // Даты (если они уже заданы в домене)
        // if (domainComment.createdAt) entity.created_at = new Date(domainComment.createdAt);
        // if (domainComment.updatedAt) entity.updated_at = new Date(domainComment.updatedAt);
        // if (domainComment.deletedAt) entity.deleted_at = new Date(domainComment.deletedAt);

        // если нет (новый объект) — ставим текущую
        entity.created_at = domainComment.createdAt
            ? new Date(domainComment.createdAt)
            : new Date();

        entity.updated_at = domainComment.updatedAt
            ? new Date(domainComment.updatedAt)
            : new Date();

        entity.deleted_at = domainComment.deletedAt
            ? new Date(domainComment.deletedAt)
            : null;

        return entity;
    }

    // SQLRawCommentDto {
    //     id: string;
    //     content: string;
    //     postId: string;
    //     userId: string;
    //     likesCount: number;
    //     dislikesCount: number;
    //     createdAt: Date;
    //     updatedAt: Date;
    //     deletedAt: Date | null;
    // }

    toDomain(): SQLComment {
        return SQLComment.reconstructInstance({
            id: this.id,
            content: this.content,
            postId: this.post_id,
            userId: this.user_id,
            likesCount: this.likes_count,
            dislikesCount: this.dislikes_count,
            createdAt: this.created_at,
            updatedAt: this.updated_at,
            deletedAt: this.deleted_at,
        });
    }
}
