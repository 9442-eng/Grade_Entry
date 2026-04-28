import { Controller, Post, Body, HttpCode } from '@nestjs/common'
import { ASRService } from './asr.service'
import { RecognizeDto } from './dto/recognize.dto'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { UseGuards } from '@nestjs/common'

@Controller('asr')
@UseGuards(JwtAuthGuard)
export class ASRController {
  constructor(private readonly asrService: ASRService) {}

  /**
   * 语音识别接口
   */
  @Post('recognize')
  @HttpCode(200)
  async recognize(@Body() body: RecognizeDto) {
    const { audioData } = body

    // 验证音频数据
    if (!audioData || audioData.length === 0) {
      return {
        code: 400,
        msg: '音频数据为空',
        data: null
      }
    }

    // 验证 base64 格式
    const base64Regex = /^[A-Za-z0-9+/]+={0,2}$/
    if (!base64Regex.test(audioData)) {
      return {
        code: 400,
        msg: '音频数据格式错误',
        data: null
      }
    }

    console.log('开始语音识别，音频数据长度:', audioData.length)

    // 调用语音识别服务
    const result = await this.asrService.recognize(audioData)

    if (result.success) {
      console.log('语音识别成功:', result.text)
      return {
        code: 200,
        msg: 'success',
        data: {
          text: result.text
        }
      }
    } else {
      console.error('语音识别失败:', result.error)
      return {
        code: 400,
        msg: result.error || '语音识别失败',
        data: null
      }
    }
  }
}
