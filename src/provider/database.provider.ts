import { DataSource } from 'typeorm'
import { Users } from '../entity/user.entity'
import { BlogCategory } from '../entity/blog-category.entity'
import { BlogPost } from '../entity/blog-post.entity'
import { BlogProfile } from '../entity/blog-profile.entity'
import { BlogTag } from '../entity/blog-tag.entity'
import { ConfigService } from '../service/config.service'
import { OrmLogger } from '../infrastructure/logger/orm.logger'

export const DatabaseProvider = {
  provide: 'CommonDataSource',
  useFactory: async (config: ConfigService) => {
    const AppDataSource = new DataSource({
      type: 'postgres',
      host: config.getString('DB_HOST'),
      port: config.getNumber('DB_PORT'),
      username: config.getString('DB_USER'),
      password: config.getString('DB_PASSWORD'),
      database: config.getString('DB_NAME'),
      connectTimeoutMS: 15000,
      entities: [Users, BlogCategory, BlogPost, BlogTag, BlogProfile],
      synchronize: true,
      logging: ['query', 'error'],
      logger: new OrmLogger(['query', 'error', 'info', 'warn']),
    })
    return AppDataSource.initialize()
  },
  inject: [ConfigService],
}
