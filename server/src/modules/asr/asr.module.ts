import { Module } from '@nestjs/common'
import { ASRController } from './asr.controller'
import { ASRService } from './asr.service'
import { HttpModule } from '@nestjs/axios'
import { ConfigModule } from '@nestjs/config'

@Module({
  imports: [HttpModule, ConfigModule],
  controllers: [ASRController],
  providers: [ASRService],
  exports: [ASRService]
})
export class ASRModule {}
