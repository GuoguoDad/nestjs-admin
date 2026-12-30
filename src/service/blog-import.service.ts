import { Inject, Injectable } from '@nestjs/common'
import * as fs from 'fs'
import * as path from 'path'
import { DataSource, In } from 'typeorm'
import { BlogCategory } from '../entity/blog-category.entity'
import { BlogPost } from '../entity/blog-post.entity'
import { BlogProfile } from '../entity/blog-profile.entity'
import { BlogTag } from '../entity/blog-tag.entity'
import { BlogImportResultVO } from '../dto/response/blog.vo'

/** 默认内容目录：blog/src/content/posts（src/service 与 dist/service 到仓库根目录层级一致） */
const DEFAULT_CONTENT_DIR = path.resolve(__dirname, '../../../src/content/posts')
const DEFAULT_PROFILE_FILE = path.resolve(__dirname, '../../../src/content/profile.json')

interface ParsedFrontmatter {
  data: Record<string, unknown>
  body: string
}

interface ParsedPost {
  slug: string
  title: string
  date: string
  updated: string
  category: string
  tags: string[]
  brief: string
  cover: string
  thumbnail: string
  markdown: string
  readingTime: number
  views: number
  likes: number
  collects: number
  comments: number
  source: string
  gradientIndex: number
}

interface ProfileJson {
  name?: string
  bio?: string
  jobTitle?: string
  avatar?: string
  juejin?: string
  articleCount?: number
  followers?: number
  totalViews?: number
  totalLikes?: number
  updatedAt?: string
}

function parseValue(raw: string): unknown {
  const value = raw.trim()
  if (value === '') return ''
  if (value.startsWith('[') || value.startsWith('{') || value.startsWith('"')) {
    try {
      return JSON.parse(value)
    } catch {
      /* fallthrough */
    }
  }
  if (value === 'true') return true
  if (value === 'false') return false
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value)
  return value.replace(/^['"]|['"]$/g, '')
}

function parseFrontmatter(raw: string): ParsedFrontmatter {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!match) return { data: {}, body: raw }

  const data: Record<string, unknown> = {}
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue
    const index = line.indexOf(':')
    if (index === -1) continue
    const key = line.slice(0, index).trim()
    const value = line.slice(index + 1)
    data[key] = parseValue(value)
  }
  return { data, body: raw.slice(match[0].length) }
}

const toText = (value: unknown, fallback = ''): string => (typeof value === 'string' && value !== '' ? value : fallback)
const toNumber = (value: unknown): number => Number(value) || 0
const toStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []

/** 去掉 Markdown 标记后的纯文本，用于统计阅读时长与摘要兜底 */
function toPlainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_~|\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function calcReadingTime(markdown: string): number {
  const text = toPlainText(markdown)
  const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length
  const words = (text.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length
  return Math.max(1, Math.round(cjk / 350 + words / 180))
}

function firstImage(markdown: string): string {
  const match = markdown.match(/!\[[^\]]*\]\((\/images\/[^)\s]+)/)
  return match ? match[1] : ''
}

function hashString(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0
  }
  return hash
}

const COVER_GRADIENT_COUNT = 6

/** 解析单个 Markdown 文件（frontmatter + 正文） */
function parsePostFile(filePath: string, raw: string): ParsedPost {
  const { data, body } = parseFrontmatter(raw)
  const fileSlug = path.basename(filePath).replace(/\.md$/, '')
  const slug = toText(data.slug, fileSlug)
  const markdown = body.replace(/\r\n/g, '\n').trim()
  const cover = toText(data.cover)
  const plain = toPlainText(markdown)
  const date = toText(data.date)

  return {
    slug,
    title: toText(data.title, slug),
    date,
    updated: toText(data.updated, date),
    category: toText(data.category, '未分类'),
    tags: toStringArray(data.tags),
    brief: toText(data.brief) || (plain.length > 110 ? `${plain.slice(0, 110)}…` : plain),
    cover,
    thumbnail: cover || firstImage(markdown),
    markdown,
    readingTime: calcReadingTime(markdown),
    views: toNumber(data.views),
    likes: toNumber(data.likes),
    collects: toNumber(data.collects),
    comments: toNumber(data.comments),
    source: toText(data.source),
    gradientIndex: hashString(slug) % COVER_GRADIENT_COUNT,
  }
}

@Injectable()
export class BlogImportService {
  constructor(
    @Inject('CommonDataSource')
    private readonly dataSource: DataSource,
  ) {}

  /**
   * 将 src/content/posts/*.md 与 src/content/profile.json 全量同步到数据库。
   * 以 slug 为唯一键做 upsert，Markdown 中已不存在的文章会被删除，可重复执行。
   */
  async importFromMarkdown(options: { dir?: string; profileFile?: string } = {}): Promise<BlogImportResultVO> {
    const dir = options.dir || process.env.BLOG_CONTENT_DIR || DEFAULT_CONTENT_DIR
    const profileFile = options.profileFile || process.env.BLOG_PROFILE_FILE || DEFAULT_PROFILE_FILE

    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
      throw new Error(`Markdown 目录不存在：${dir}`)
    }

    const files = fs
      .readdirSync(dir)
      .filter((name) => name.endsWith('.md'))
      .sort()
    if (!files.length) {
      throw new Error(`目录下没有 Markdown 文件：${dir}`)
    }

    const posts = files.map((name) =>
      parsePostFile(path.join(dir, name), fs.readFileSync(path.join(dir, name), 'utf8')),
    )

    const seen = new Set<string>()
    for (const post of posts) {
      if (seen.has(post.slug)) throw new Error(`存在重复的 slug：${post.slug}`)
      seen.add(post.slug)
    }

    let profile: ProfileJson | null = null
    if (fs.existsSync(profileFile)) {
      profile = JSON.parse(fs.readFileSync(profileFile, 'utf8')) as ProfileJson
    }

    const categoryNames = [...new Set(posts.map((post) => post.category))]
    const tagNames = [...new Set(posts.flatMap((post) => post.tags))]
    const slugs = posts.map((post) => post.slug)

    const removed = await this.dataSource.transaction(async (manager) => {
      const categoryRepo = manager.getRepository(BlogCategory)
      const tagRepo = manager.getRepository(BlogTag)
      const postRepo = manager.getRepository(BlogPost)
      const profileRepo = manager.getRepository(BlogProfile)

      // 1. 分类
      const categoryMap = new Map<string, BlogCategory>()
      for (const existing of await categoryRepo.find()) categoryMap.set(existing.name, existing)
      for (const name of categoryNames) {
        if (categoryMap.has(name)) continue
        const created = await categoryRepo.save(categoryRepo.create({ name }))
        categoryMap.set(name, created)
      }

      // 2. 标签
      const tagMap = new Map<string, BlogTag>()
      for (const existing of await tagRepo.find()) tagMap.set(existing.name, existing)
      for (const name of tagNames) {
        if (tagMap.has(name)) continue
        const created = await tagRepo.save(tagRepo.create({ name }))
        tagMap.set(name, created)
      }

      // 3. 文章（按 slug upsert，同时刷新多对多标签关系）
      const existingPosts = await postRepo.find({ relations: { tags: true } })
      const existingMap = new Map(existingPosts.map((post) => [post.slug, post]))

      for (const item of posts) {
        const post = existingMap.get(item.slug) || postRepo.create({ slug: item.slug })
        post.title = item.title
        post.date = item.date
        post.updated = item.updated
        post.category = categoryMap.get(item.category)
        post.brief = item.brief
        post.cover = item.cover
        post.thumbnail = item.thumbnail
        post.markdown = item.markdown
        post.readingTime = item.readingTime
        post.views = item.views
        post.likes = item.likes
        post.collects = item.collects
        post.comments = item.comments
        post.source = item.source
        post.gradientIndex = item.gradientIndex
        post.tags = item.tags.map((name) => tagMap.get(name)).filter(Boolean)
        await postRepo.save(post)
      }

      // 4. 删除 Markdown 中已不存在的文章（先清掉关联表，避免外键约束报错）
      const stalePosts = await postRepo
        .createQueryBuilder('post')
        .select(['post.id'])
        .where('post.slug NOT IN (:...slugs)', { slugs })
        .getMany()
      if (stalePosts.length) {
        const staleIds = stalePosts.map((post) => post.id)
        await manager.query('DELETE FROM blog_post_tags WHERE post_id = ANY($1)', [staleIds])
        await postRepo.delete({ id: In(staleIds) })
      }

      // 5. 作者信息（单行表，固定 id = 1）
      if (profile) {
        const entity = profileRepo.create({
          id: 1,
          name: profile.name || '',
          bio: profile.bio || '',
          jobTitle: profile.jobTitle || '',
          avatar: profile.avatar || '',
          juejin: profile.juejin || '',
          articleCount: Number(profile.articleCount) || 0,
          followers: Number(profile.followers) || 0,
          totalViews: Number(profile.totalViews) || 0,
          totalLikes: Number(profile.totalLikes) || 0,
          updatedAt: profile.updatedAt || '',
        })
        await profileRepo.save(entity)
      }

      return stalePosts.length
    })

    return {
      posts: posts.length,
      categories: categoryNames.length,
      tags: tagNames.length,
      profile: Boolean(profile),
      removed,
      sourceDir: dir,
    }
  }
}
