import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class PostSummaryVO {
  @ApiProperty({ description: '文章唯一标识' })
  slug: string

  @ApiProperty({ description: '标题' })
  title: string

  @ApiProperty({ description: '发布日期 YYYY-MM-DD' })
  date: string

  @ApiProperty({ description: '更新日期 YYYY-MM-DD' })
  updated: string

  @ApiProperty({ description: '分类名称' })
  category: string

  @ApiProperty({ description: '标签列表', type: [String] })
  tags: string[]

  @ApiProperty({ description: '摘要' })
  brief: string

  @ApiProperty({ description: '封面图' })
  cover: string

  @ApiProperty({ description: '列表缩略图' })
  thumbnail: string

  @ApiProperty({ description: '阅读时长（分钟）' })
  readingTime: number

  @ApiProperty({ description: '浏览量' })
  views: number

  @ApiProperty({ description: '点赞数' })
  likes: number

  @ApiProperty({ description: '收藏数' })
  collects: number

  @ApiProperty({ description: '评论数' })
  comments: number

  @ApiProperty({ description: '原文链接' })
  source: string

  @ApiProperty({ description: '无图时的渐变封面下标' })
  gradientIndex: number
}

export class PostDetailVO extends PostSummaryVO {
  @ApiProperty({ description: 'Markdown 正文' })
  markdown: string
}

export class PostListVO {
  @ApiProperty({ description: '当前页文章', type: [PostSummaryVO] })
  list: PostSummaryVO[]

  @ApiProperty({ description: '符合条件的文章总数' })
  total: number

  @ApiProperty({ description: '当前页码' })
  page: number

  @ApiProperty({ description: '每页条数' })
  pageSize: number

  @ApiProperty({ description: '是否还有下一页' })
  hasMore: boolean
}

export class PostDetailResultVO {
  @ApiProperty({ description: '文章详情', type: PostDetailVO })
  post: PostDetailVO

  @ApiPropertyOptional({ description: '上一篇（更新的一篇）', type: PostSummaryVO, nullable: true })
  prev: PostSummaryVO | null

  @ApiPropertyOptional({ description: '下一篇（更早的一篇）', type: PostSummaryVO, nullable: true })
  next: PostSummaryVO | null
}

export class TagCountVO {
  @ApiProperty({ description: '名称' })
  name: string

  @ApiProperty({ description: '文章数' })
  count: number
}

export class ProfileVO {
  @ApiProperty({ description: '作者名' })
  name: string

  @ApiProperty({ description: '简介' })
  bio: string

  @ApiProperty({ description: '头衔' })
  jobTitle: string

  @ApiProperty({ description: '头像' })
  avatar: string

  @ApiProperty({ description: '掘金主页' })
  juejin: string

  @ApiProperty({ description: '文章数' })
  articleCount: number

  @ApiProperty({ description: '关注者数' })
  followers: number

  @ApiProperty({ description: '总浏览量' })
  totalViews: number

  @ApiProperty({ description: '总点赞数' })
  totalLikes: number

  @ApiProperty({ description: '信息更新时间' })
  updatedAt: string
}

export class BlogMetaVO {
  @ApiProperty({ description: '文章总数' })
  total: number

  @ApiProperty({ description: '最近更新时间' })
  latestUpdated: string

  @ApiProperty({ description: '作者信息', type: ProfileVO })
  profile: ProfileVO

  @ApiProperty({ description: '分类及文章数', type: [TagCountVO] })
  categories: TagCountVO[]

  @ApiProperty({ description: '标签及文章数', type: [TagCountVO] })
  tags: TagCountVO[]
}

export class ArchiveYearVO {
  @ApiProperty({ description: '年份' })
  year: string

  @ApiProperty({ description: '该年份文章', type: [PostSummaryVO] })
  posts: PostSummaryVO[]
}

export class BlogArchiveVO {
  @ApiProperty({ description: '文章总数' })
  total: number

  @ApiProperty({ description: '按年份分组的文章', type: [ArchiveYearVO] })
  years: ArchiveYearVO[]
}

export class BlogImportResultVO {
  @ApiProperty({ description: '导入的文章数' })
  posts: number

  @ApiProperty({ description: '分类数' })
  categories: number

  @ApiProperty({ description: '标签数' })
  tags: number

  @ApiProperty({ description: '是否导入了作者信息' })
  profile: boolean

  @ApiProperty({ description: '清理掉的过期文章数' })
  removed: number

  @ApiProperty({ description: '数据来源目录' })
  sourceDir: string
}
