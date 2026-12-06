import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { Blog } from '../../blogs/domain/type-orm-blog.entity';
import { BaseDBEntity } from '../../../../core/postgres_db_entities/baseDBEntity';
import { SQLPost } from './sql-post.entitry';

@Entity('posts')
export class Post extends BaseDBEntity {
    @Column({ type: 'uuid', nullable: false })
    @Index()
    blog_id: string;

    @Column({ type: 'varchar', length: 512, nullable: false })
    title: string;

    @Column({ type: 'varchar', length: 1024, nullable: false })
    short_description: string;

    @Column({ type: 'text', nullable: false })
    content: string;

    @Column({ type: 'int', default: 0, nullable: false })
    likes_count: number = 0;

    @Column({ type: 'int', default: 0, nullable: false })
    dislikes_count: number = 0;

    @ManyToOne(() => Blog, (blog) => blog.posts, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'blog_id', referencedColumnName: 'id' })
    blog: Blog;


    static fromDomainToEntity(domainPost: SQLPost): Post {
        const entity = new Post();

        if (domainPost.id) {
            entity.id = domainPost.id;
        }

        entity.blog_id = domainPost.blogId;
        entity.title = domainPost.title;
        entity.short_description = domainPost.shortDescription;
        entity.content = domainPost.content;
        entity.likes_count = domainPost.likesCount ?? 0;
        entity.dislikes_count = domainPost.dislikesCount ?? 0;

        if (domainPost.createdAt) entity.created_at = new Date(domainPost.createdAt);
        if (domainPost.updatedAt) entity.updated_at = new Date(domainPost.updatedAt);
        entity.deleted_at = domainPost.deletedAt ? new Date(domainPost.deletedAt) : null;

        return entity;
    }


    toDomain(): SQLPost {
        return SQLPost.reconstructInstance({
            id: this.id,
            blog_id: this.blog_id,
            title: this.title,
            short_description: this.short_description,
            content: this.content,
            likes_count: this.likes_count,
            dislikes_count: this.dislikes_count,
            created_at: this.created_at,
            updated_at: this.updated_at,
            deleted_at: this.deleted_at,
        });
    }
}


// -- auto-generated definition
// create table posts
// (
//     id                uuid                     default uuid_generate_v4() not null
// constraint "PK_2829ac61eff60fcec60d7274b9e"
// primary key,
//     created_at        timestamp with time zone default now()              not null,
//     updated_at        timestamp with time zone default now()              not null,
//     deleted_at        timestamp with time zone,
//     version           integer                  default 1                  not null,
//     blog_id           uuid                                                not null
// constraint "FK_7689491fe4377a8090576a799a0"
// references blogs
// on delete cascade,
//     title             varchar(512)                                        not null,
//     short_description varchar(1024)                                       not null,
//     content           text                                                not null,
//     likes_count       integer                  default 0                  not null,
//     dislikes_count    integer                  default 0                  not null
// );
//
// alter table posts
// owner to neondb_owner