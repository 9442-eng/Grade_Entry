import { Module } from '@nestjs/common'
import { GradesController } from './grades.controller'
import { GradesService } from './grades.service'
import { AuthModule } from '../auth/auth.module'

@Module({
  imports: [AuthModule],
  controllers: [GradesController],
  providers: [GradesService]
})
export class GradesModule {}
