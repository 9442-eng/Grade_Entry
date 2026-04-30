import { Module } from '@nestjs/common'
import { AsrController } from './asr.controller'
import { AsrService } from './asr.service'
import { HttpModule } from '@nestjs/axios'
import { ConfigModule } from '@nestjs/config'
import { AuthModule } from '../auth/auth.module'

@Module({
  imports: [HttpModule, ConfigModule, AuthModule],
  controllers: [AsrController],
  providers: [AsrService],
  exports: [AsrService]
})
export class ASRModule {}
