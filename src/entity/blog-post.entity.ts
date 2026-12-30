import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'
import { BlogCategory } from './blog-category.entity'
import { BlogTag } from './blog-tag.entity'

/** 博客文章：一篇 Markdown 对应一行，正文存 markdown 字段 */
@Entity({ name: 'blog_posts' })
@Index('idx_blog_posts_date', ['date', 'slug'])
export class BlogPost {
  @PrimaryGeneratedColumn('uuid')
  id: string

  /** 文章唯一英文标识，用于 /posts/:slug 路由 */
  @Index('uk_blog_posts_slug', { unique: true })
  @Column({ type: 'varchar', length: 128 })
  slug: string

  @Column({ type: 'varchar', length: 255 })
  title: string

  /** 发布日期，YYYY-MM-DD，保留字符串便于前端直接展示与字典序排序 */
  @Column({ type: 'varchar', length: 10 })
  date: string

  /** 最后更新日期，YYYY-MM-DD */
  @Column({ type: 'varchar', length: 10 })
  updated: string

  @Column({ name: 'category_id', type: 'uuid' })
  categoryId: string

  @ManyToOne(() => BlogCategory, (category) => category.posts, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'category_id' })
  category: BlogCategory

  /** 摘要 */
  @Column({ type: 'text' })
  brief: string

  /** 封面图（frontmatter 的 cover，可为空） */
  @Column({ type: 'varchar', length: 512, default: '' })
  cover: string

  /** 卡片缩略图：cover 为空时取正文第一张图 */
  @Column({ type: 'varchar', length: 512, default: '' })
  thumbnail: string

  /** 正文 Markdown 原文 */
  @Column({ type: 'text' })
  markdown: string

  /** 预计阅读时长（分钟） */
  @Column({ name: 'reading_time', type: 'int', default: 1 })
  readingTime: number

  @Column({ type: 'int', default: 0 })
  views: number

  @Column({ type: 'int', default: 0 })
  likes: number

  @Column({ type: 'int', default: 0 })
  collects: number

  @Column({ type: 'int', default: 0 })
  comments: number

  /** 原文链接（掘金） */
  @Column({ type: 'varchar', length: 512, default: '' })
  source: string

  /** 无封面时前端使用的渐变下标 */
  @Column({ name: 'gradient_index', type: 'int', default: 0 })
  gradientIndex: number

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date

  @ManyToMany(() => BlogTag, (tag) => tag.posts)
  @JoinTable({
    name: 'blog_post_tags',
    joinColumn: { name: 'post_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'tag_id', referencedColumnName: 'id' },
  })
  tags: BlogTag[]
}
