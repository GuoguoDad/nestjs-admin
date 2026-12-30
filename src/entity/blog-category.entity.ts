import { Column, CreateDateColumn, Entity, Index, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm'
import { BlogPost } from './blog-post.entity'

@Entity({ name: 'blog_categories' })
export class BlogCategory {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Index('uk_blog_categories_name', { unique: true })
  @Column({ type: 'varchar', length: 64 })
  name: string

  @Column({ type: 'int', default: 0 })
  sort: number

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date

  @OneToMany(() => BlogPost, (post) => post.category)
  posts: BlogPost[]
}
