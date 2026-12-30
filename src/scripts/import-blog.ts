import { NestFactory } from '@nestjs/core'
import { AppModule } from '../app.module'
import { BlogImportService } from '../service/blog-import.service'

/**
 * 把 src/content/posts/*.md 与 src/content/profile.json 导入数据库。
 * 用法：pnpm run import:posts（在 server 目录）
 */
async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] })
  try {
    const importService = app.get(BlogImportService)
    const result = await importService.importFromMarkdown()
    console.log(
      `[blog-import] 已导入 ${result.posts} 篇文章、${result.categories} 个分类、${result.tags} 个标签，` +
        `清理 ${result.removed} 篇过期文章`,
    )
    console.log(`[blog-import] 作者信息：${result.profile ? '已同步' : '未找到 profile.json，跳过'}`)
    console.log(`[blog-import] 数据来源：${result.sourceDir}`)
  } finally {
    await app.close()
  }
}

bootstrap().catch((error) => {
  console.error('[blog-import] 导入失败：', error)
  process.exit(1)
})
