import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm'

/** 站点作者信息，单行表，固定 id = 1，数据来自 src/content/profile.json */
@Entity({ name: 'blog_profile' })
export class BlogProfile {
  @PrimaryColumn({ type: 'smallint' })
  id: number

  @Column({ type: 'varchar', length: 64 })
  name: string

  @Column({ type: 'varchar', length: 255, default: '' })
  bio: string

  @Column({ name: 'job_title', type: 'varchar', length: 64, default: '' })
  jobTitle: string

  @Column({ type: 'varchar', length: 512, default: '' })
  avatar: string

  @Column({ type: 'varchar', length: 512, default: '' })
  juejin: string

  @Column({ name: 'article_count', type: 'int', default: 0 })
  articleCount: number

  @Column({ type: 'int', default: 0 })
  followers: number

  @Column({ name: 'total_views', type: 'int', default: 0 })
  totalViews: number

  @Column({ name: 'total_likes', type: 'int', default: 0 })
  totalLikes: number

  /** 作者信息更新时间，YYYY-MM-DD */
  @Column({ name: 'updated_at', type: 'varchar', length: 10, default: '' })
  updatedAt: string

  @UpdateDateColumn({ name: 'synced_at', type: 'timestamptz' })
  syncedAt: Date
}
