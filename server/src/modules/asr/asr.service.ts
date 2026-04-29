import { Injectable, BadRequestException } from '@nestjs/common'
import axios from 'axios'

interface BaiduASRConfig {
  apiKey: string
  secretKey: string
}

interface ASRResult {
  success: boolean
  text: string
  error?: string
}

@Injectable()
export class ASRService {
  private config: BaiduASRConfig
  private accessToken: string
  private tokenExpireTime: number = 0
  private cuid: string

  constructor() {
    this.config = {
      apiKey: process.env.BAIDU_ASR_API_KEY || '',
      secretKey: process.env.BAIDU_ASR_SECRET_KEY || ''
    }
    // 生成唯一的设备标识符（使用时间戳，符合百度要求）
    this.cuid = Date.now().toString()
    console.log('ASR Service 配置:', {
      apiKey: this.config.apiKey ? '已配置' : '未配置',
      secretKey: this.config.secretKey ? '已配置' : '未配置',
      cuid: this.cuid
    })
  }

  /**
   * 获取百度语音识别访问令牌
   */
  private async getAccessToken(): Promise<string> {
    // 如果 token 未过期，直接返回
    if (this.accessToken && Date.now() < this.tokenExpireTime) {
      return this.accessToken
    }

    try {
      const response = await axios.post(
        'https://aip.baidubce.com/oauth/2.0/token',
        null,
        {
          params: {
            grant_type: 'client_credentials',
            client_id: this.config.apiKey,
            client_secret: this.config.secretKey
          }
        }
      )

      this.accessToken = response.data.access_token
      this.tokenExpireTime = Date.now() + (response.data.expires_in - 300) * 1000 // 提前 5 分钟过期

      return this.accessToken
    } catch (error) {
      console.error('获取百度语音识别 Token 失败', error)
      throw new BadRequestException('语音识别服务配置错误')
    }
  }

  /**
   * 识别语音（WAV 格式 base64）
   */
  async recognize(audioData: string): Promise<ASRResult> {
    try {
      console.log('开始识别音频，base64 数据长度:', audioData.length)

      // 获取访问令牌
      const accessToken = await this.getAccessToken()
      console.log('Access Token 已获取:', accessToken ? '是' : '否')

      // 计算原始音频数据的字节数（base64 解码后的字节数）
      const audioBytesLength = Math.floor((audioData.length * 3) / 4)

      // 检测并提取 WAV 文件中的 PCM 数据
      let pcmData: string
      let rate: number

      // WAV 文件以 "UklGR" 开头
      console.log('音频数据开头:', audioData.substring(0, 10))
      console.log('是否以 UklGR 开头:', audioData.startsWith('UklGR'))

      if (audioData.startsWith('UklGR')) {
        console.log('进入 WAV 文件处理分支')
        // 提取 WAV 文件中的 PCM 数据
        const wavBuffer = Buffer.from(audioData, 'base64')

        // 从 WAV 文件头读取采样率（字节 24-27）
        rate = wavBuffer.readUInt32LE(24)
        console.log(`从 WAV 文件头读取采样率: ${rate}Hz (类型: ${typeof rate}, 是否为整数: ${Number.isInteger(rate)})`)

        // 查找 "data" 标记，PCM 数据在其后
        const dataIndex = wavBuffer.indexOf('data')
        if (dataIndex !== -1) {
          // data 标记后 4 字节是数据长度，再后是 PCM 数据
          const pcmStart = dataIndex + 8
          pcmData = wavBuffer.subarray(pcmStart).toString('base64')
          console.log('检测到 WAV 文件，提取 PCM 数据，提取后长度:', pcmData.length)
        } else {
          pcmData = audioData
          console.log('未找到 data 标记，使用原始数据')
        }
      } else {
        console.log('进入 PCM 数据分支')
        pcmData = audioData
        rate = 8000
      }

      console.log(`最终使用的采样率: ${rate}Hz`)

      const pcmBytesLength = Math.floor((pcmData.length * 3) / 4)

      // 计算音频时长（秒）
      // 16kHz、单声道、16位音频：每秒 = rate * channel * 2 字节
      const audioDuration = pcmBytesLength / (rate * 1 * 2)
      // 保留两位小数（百度 API 要求）
      const len = Math.round(audioDuration * 100) / 100

      // 直接发送 WAV 格式数据给百度 API
      const requestData = {
        format: 'wav',                // 使用 WAV 格式
        rate: rate.toString(),        // 采样率转换为字符串
        channel: 1,                    // 单声道
        len: len,                      // 音频时长（秒，保留两位小数）
        speech: audioData              // WAV 格式的 base64 数据
      }
      console.log('请求数据:', {
        ...requestData,
        speech: `length=${requestData.speech.length}`,
        bytes: audioBytesLength,
        duration: audioDuration.toFixed(4) + 's',
        len: len,
        rateType: typeof requestData.rate
      })

      // 将 cuid 放在 URL 参数中（百度 API 要求）
      // 使用 dev_pid=1537（普通话极速版，支持 16kHz PCM）
      const url = `https://vop.baidu.com/server_api?dev_pid=1537&token=${accessToken}&cuid=${this.cuid}`

      const response = await axios.post(url, requestData, {
        headers: {
          'Content-Type': 'application/json'
        }
      })

      console.log('百度 API 响应:', {
        errNo: response.data.err_no,
        errMsg: response.data.err_msg,
        result: response.data.result
      })

      if (response.data.err_no === 0) {
        return {
          success: true,
          text: response.data.result[0] || ''
        }
      } else {
        console.error('百度语音识别失败', response.data)
        return {
          success: false,
          text: '',
          error: `识别失败: ${this.getErrorMessage(response.data.err_no)}`
        }
      }
    } catch (error) {
      console.error('语音识别失败', error)
      if (error.response) {
        console.error('错误响应:', error.response.data)
      }
      return {
        success: false,
        text: '',
        error: '语音识别服务异常，请重试'
      }
    }
  }

  /**
   * 获取错误信息
   */
  private getErrorMessage(errNo: number): string {
    const errorMap: { [key: number]: string } = {
      3300: '输入参数不正确',
      3301: '音频质量过差无法识别',
      3302: '鉴权失败',
      3303: '语音服务器后端问题',
      3307: '音频过长',
      3308: '音频过短',
      3309: '音频格式不支持',
      3310: '音频下载失败',
      3311: '音频解码失败',
      3312: '语音识别失败',
      3331: '参数过长',
      3333: '音频速率不匹配'
    }
    return errorMap[errNo] || '未知错误'
  }
}
