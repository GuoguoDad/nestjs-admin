import { Controller, Get, Param, Query } from '@nestjs/common'
import { ApiOperation, ApiTags } from '@nestjs/swagger'
import { QueryPostsReq } from '../dto/request/blog.req'
import { BlogArchiveVO, BlogMetaVO, PostDetailResultVO, PostListVO, ProfileVO } from '../dto/response/blog.vo'
import { BlogService } from '../service/blog.service'

@ApiTags('Blog')
@Controller('blog')
export class BlogController {
  constructor(private readonly blogService: BlogService) {}

  @ApiOperation({ summary: '文章列表（关键词 / 分类 / 标签 / 分页）' })
  @Get('posts')
  findPosts(@Query() query: QueryPostsReq): Promise<PostListVO> {
    return this.blogService.findPosts(query)
  }

  @ApiOperation({ summary: '文章详情（含上一篇 / 下一篇）' })
  @Get('posts/:slug')
  findPost(@Param('slug') slug: string): Promise<PostDetailResultVO> {
    return this.blogService.findPostBySlug(slug)
  }

  @ApiOperation({ summary: '站点元信息（总数 / 分类 / 标签 / 作者）' })
  @Get('meta')
  getMeta(): Promise<BlogMetaVO> {
    return this.blogService.getMeta()
  }

  @ApiOperation({ summary: '按年份归档' })
  @Get('archive')
  getArchive(): Promise<BlogArchiveVO> {
    return this.blogService.getArchive()
  }

  @ApiOperation({ summary: '作者信息' })
  @Get('profile')
  getProfile(): Promise<ProfileVO> {
    return this.blogService.getProfile()
  }
}
