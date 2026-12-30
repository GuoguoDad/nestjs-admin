import { Module } from '@nestjs/common'
import { BlogController } from '../controller/blog.controller'
import { BlogRepositoryProviders } from '../provider/blog.provider'
import { BlogImportService } from '../service/blog-import.service'
import { BlogService } from '../service/blog.service'

@Module({
  controllers: [BlogController],
  providers: [BlogService, BlogImportService, ...BlogRepositoryProviders],
  exports: [BlogService, BlogImportService],
})
export class BlogModule {}
