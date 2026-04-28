import { Module } from '@nestjs/common'
import { MulterModule } from '@nestjs/platform-express'
import { memoryStorage } from 'multer'
import { StudentsController } from './students.controller'
import { StudentsService } from './students.service'
import { AuthModule } from '../auth/auth.module'

@Module({
  imports: [
    MulterModule.register({
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 }
    }),
    AuthModule
  ],
  controllers: [StudentsController],
  providers: [StudentsService]
})
export class StudentsModule {}
