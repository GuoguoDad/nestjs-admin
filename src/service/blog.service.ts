import { Inject, Injectable, NotFoundException } from '@nestjs/common'
import { Repository } from 'typeorm'
import { BlogPost } from '../entity/blog-post.entity'
import { BlogProfile } from '../entity/blog-profile.entity'
import { QueryPostsReq } from '../dto/request/blog.req'
import {
  ArchiveYearVO,
  BlogArchiveVO,
  BlogMetaVO,
  PostDetailResultVO,
  PostDetailVO,
  PostListVO,
  PostSummaryVO,
  ProfileVO,
  TagCountVO,
} from '../dto/response/blog.vo'

const DEFAULT_PAGE_SIZE = 9
const MAX_PAGE_SIZE = 50

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&')
}

function toPositiveInt(value: string | undefined, fallback: number, max: number): number {
  const parsed = Number.parseInt(value || '', 10)
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback
  return Math.min(parsed, max)
}

/** 实体 -> 列表项 VO（不包含 markdown 正文，减小列表响应体积） */
export function toPostSummary(post: BlogPost): PostSummaryVO {
  return {
    slug: post.slug,
    title: post.title,
    date: post.date || '',
    updated: post.updated || post.date || '',
    category: post.category?.name || '未分类',
    tags: (post.tags || []).map((tag) => tag.name).sort((a, b) => a.localeCompare(b)),
    brief: post.brief || '',
    cover: post.cover || '',
    thumbnail: post.thumbnail || '',
    readingTime: post.readingTime || 1,
    views: post.views || 0,
    likes: post.likes || 0,
    collects: post.collects || 0,
    comments: post.comments || 0,
    source: post.source || '',
    gradientIndex: post.gradientIndex || 0,
  }
}

/** 实体 -> 详情 VO（带 markdown 正文） */
export function toPostDetail(post: BlogPost): PostDetailVO {
  return { ...toPostSummary(post), markdown: post.markdown || '' }
}

function toProfileVO(profile: BlogProfile | null): ProfileVO {
  return {
    name: profile?.name || '',
    bio: profile?.bio || '',
    jobTitle: profile?.jobTitle || '',
    avatar: profile?.avatar || '',
    juejin: profile?.juejin || '',
    articleCount: profile?.articleCount || 0,
    followers: profile?.followers || 0,
    totalViews: profile?.totalViews || 0,
    totalLikes: profile?.totalLikes || 0,
    updatedAt: profile?.updatedAt || '',
  }
}

@Injectable()
export class BlogService {
  constructor(
    @Inject('BlogPostRepository')
    private readonly postRepository: Repository<BlogPost>,
    @Inject('BlogProfileRepository')
    private readonly profileRepository: Repository<BlogProfile>,
  ) {}

  /** 文章列表：关键词 + 分类 + 标签 + 分页，按发布日期倒序、slug 升序 */
  async findPosts(query: QueryPostsReq): Promise<PostListVO> {
    const page = toPositiveInt(query.page, 1, 100000)
    const pageSize = toPositiveInt(query.pageSize, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE)
    const keyword = (query.q || '').trim()
    const category = (query.category || '').trim()
    const tag = (query.tag || '').trim()

    const qb = this.postRepository
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.category', 'category')
      .leftJoinAndSelect('post.tags', 'tags')

    if (category) {
      qb.andWhere('category.name = :category', { category })
    }

    if (tag) {
      qb.andWhere(
        `EXISTS (
          SELECT 1 FROM blog_post_tags bpt
          INNER JOIN blog_tags bt ON bt.id = bpt.tag_id
          WHERE bpt.post_id = post.id AND bt.name = :tag
        )`,
        { tag },
      )
    }

    if (keyword) {
      const like = `%${escapeLike(keyword)}%`
      qb.andWhere(
        `(
          post.title ILIKE :like ESCAPE '\\'
          OR post.brief ILIKE :like ESCAPE '\\'
          OR category.name ILIKE :like ESCAPE '\\'
          OR EXISTS (
            SELECT 1 FROM blog_post_tags bpt2
            INNER JOIN blog_tags bt2 ON bt2.id = bpt2.tag_id
            WHERE bpt2.post_id = post.id AND bt2.name ILIKE :like ESCAPE '\\'
          )
        )`,
        { like },
      )
    }

    qb.orderBy('post.date', 'DESC')
      .addOrderBy('post.slug', 'ASC')
      .skip((page - 1) * pageSize)
      .take(pageSize)

    const [rows, total] = await qb.getManyAndCount()

    return {
      list: rows.map(toPostSummary),
      total,
      page,
      pageSize,
      hasMore: page * pageSize < total,
    }
  }

  /** 文章详情：带上一篇（更新）/下一篇（更早） */
  async findPostBySlug(slug: string): Promise<PostDetailResultVO> {
    const post = await this.postRepository
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.category', 'category')
      .leftJoinAndSelect('post.tags', 'tags')
      .where('post.slug = :slug', { slug })
      .getOne()

    if (!post) {
      throw new NotFoundException('文章不存在或已下线')
    }

    const [prev, next] = await Promise.all([this.findNeighbor(post, 'prev'), this.findNeighbor(post, 'next')])

    return {
      post: toPostDetail(post),
      prev: prev ? toPostSummary(prev) : null,
      next: next ? toPostSummary(next) : null,
    }
  }

  /**
   * 相邻文章：
   * prev = 比当前更新的一篇（date 更大，或同日期 slug 更小）
   * next = 比当前更早的一篇（date 更小，或同日期 slug 更大）
   */
  private async findNeighbor(post: BlogPost, direction: 'prev' | 'next'): Promise<BlogPost | null> {
    const qb = this.postRepository
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.category', 'category')
      .leftJoinAndSelect('post.tags', 'tags')

    if (direction === 'prev') {
      qb.where('(post.date > :date OR (post.date = :date AND post.slug < :slug))', {
        date: post.date,
        slug: post.slug,
      })
        .orderBy('post.date', 'ASC')
        .addOrderBy('post.slug', 'DESC')
    } else {
      qb.where('(post.date < :date OR (post.date = :date AND post.slug > :slug))', {
        date: post.date,
        slug: post.slug,
      })
        .orderBy('post.date', 'DESC')
        .addOrderBy('post.slug', 'ASC')
    }

    return qb.getOne()
  }

  /** 站点元信息：总数、最近更新、作者信息、分类/标签及文章数 */
  async getMeta(): Promise<BlogMetaVO> {
    const [total, latestRaw, categories, tags, profile] = await Promise.all([
      this.postRepository.count(),
      this.postRepository.createQueryBuilder('post').select('MAX(post.updated)', 'latest').getRawOne(),
      this.countCategories(),
      this.countTags(),
      this.getProfile(),
    ])

    return {
      total,
      latestUpdated: latestRaw?.latest || '',
      profile,
      categories,
      tags,
    }
  }

  /** 归档：按年份分组，倒序 */
  async getArchive(): Promise<BlogArchiveVO> {
    const posts = await this.postRepository.find({
      relations: { category: true, tags: true },
      order: { date: 'DESC', slug: 'ASC' },
    })

    const groups = new Map<string, PostSummaryVO[]>()
    for (const post of posts) {
      const year = (post.date || '').slice(0, 4) || '未标注'
      const summary = toPostSummary(post)
      const list = groups.get(year)
      if (list) list.push(summary)
      else groups.set(year, [summary])
    }

    const years: ArchiveYearVO[] = [...groups.entries()]
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .map(([year, items]) => ({ year, posts: items }))

    return { total: posts.length, years }
  }

  /** 作者信息 */
  async getProfile(): Promise<ProfileVO> {
    const profile = await this.profileRepository.findOne({ where: { id: 1 } })
    return toProfileVO(profile)
  }

  private async countCategories(): Promise<TagCountVO[]> {
    const rows = await this.postRepository
      .createQueryBuilder('post')
      .innerJoin('post.category', 'category')
      .select('category.name', 'name')
      .addSelect('COUNT(post.id)', 'post_count')
      .groupBy('category.name')
      .orderBy('post_count', 'DESC')
      .addOrderBy('category.name', 'ASC')
      .getRawMany<{ name: string; post_count: string }>()

    return rows.map((row) => ({ name: row.name, count: Number(row.post_count) || 0 }))
  }

  private async countTags(): Promise<TagCountVO[]> {
    const rows = await this.postRepository
      .createQueryBuilder('post')
      .innerJoin('post.tags', 'tag')
      .select('tag.name', 'name')
      .addSelect('COUNT(DISTINCT post.id)', 'post_count')
      .groupBy('tag.name')
      .orderBy('post_count', 'DESC')
      .addOrderBy('tag.name', 'ASC')
      .getRawMany<{ name: string; post_count: string }>()

    return rows.map((row) => ({ name: row.name, count: Number(row.post_count) || 0 }))
  }
}
