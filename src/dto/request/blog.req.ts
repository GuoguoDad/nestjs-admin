import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator'

export class QueryPostsReq {
  @ApiPropertyOptional({ description: '搜索关键词，匹配标题、摘要、分类、标签' })
  @IsOptional()
  @IsString({ message: 'q 必须是字符串' })
  @MaxLength(100, { message: '搜索关键词不能超过 100 个字符' })
  q?: string

  @ApiPropertyOptional({ description: '分类名称' })
  @IsOptional()
  @IsString({ message: 'category 必须是字符串' })
  @MaxLength(64, { message: '分类名称过长' })
  category?: string

  @ApiPropertyOptional({ description: '标签名称' })
  @IsOptional()
  @IsString({ message: 'tag 必须是字符串' })
  @MaxLength(64, { message: '标签名称过长' })
  tag?: string

  @ApiPropertyOptional({ description: '页码，从 1 开始', example: '1' })
  @IsOptional()
  @Matches(/^\d+$/, { message: 'page 必须为正整数' })
  page?: string

  @ApiPropertyOptional({ description: '每页条数，1-50', example: '9' })
  @IsOptional()
  @Matches(/^\d+$/, { message: 'pageSize 必须为正整数' })
  pageSize?: string
}
