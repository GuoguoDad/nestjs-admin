import { DataSource } from 'typeorm'
import { BlogCategory } from '../entity/blog-category.entity'
import { BlogPost } from '../entity/blog-post.entity'
import { BlogProfile } from '../entity/blog-profile.entity'
import { BlogTag } from '../entity/blog-tag.entity'

export const BlogRepositoryProviders = [
  {
    provide: 'BlogPostRepository',
    useFactory: (dataSource: DataSource) => dataSource.getRepository(BlogPost),
    inject: ['CommonDataSource'],
  },
  {
    provide: 'BlogCategoryRepository',
    useFactory: (dataSource: DataSource) => dataSource.getRepository(BlogCategory),
    inject: ['CommonDataSource'],
  },
  {
    provide: 'BlogTagRepository',
    useFactory: (dataSource: DataSource) => dataSource.getRepository(BlogTag),
    inject: ['CommonDataSource'],
  },
  {
    provide: 'BlogProfileRepository',
    useFactory: (dataSource: DataSource) => dataSource.getRepository(BlogProfile),
    inject: ['CommonDataSource'],
  },
]
