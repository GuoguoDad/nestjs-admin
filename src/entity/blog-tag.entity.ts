import { Column, CreateDateColumn, Entity, Index, ManyToMany, PrimaryGeneratedColumn } from 'typeorm'
import { BlogPost } from './blog-post.entity'

@Entity({ name: 'blog_tags' })
export class BlogTag {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Index('uk_blog_tags_name', { unique: true })
  @Column({ type: 'varchar', length: 64 })
  name: string

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date

  @ManyToMany(() => BlogPost, (post) => post.tags)
  posts: BlogPost[]
}
