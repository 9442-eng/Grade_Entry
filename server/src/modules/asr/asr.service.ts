import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import * as crypto from 'crypto';

@Injectable()
export class AsrService {
  private readonly logger = new Logger(AsrService.name);

  private readonly BAIDU_API_KEY = process.env.BAIDU_ASR_API_KEY || 'lv39tbf2MmkqTmgf4xZK0c62';
  private readonly BAIDU_SECRET_KEY = process.env.BAIDU_ASR_SECRET_KEY || 'ZaEN8sfC9IKFY3W3GWHbkVuU6JCOsidD';
  private readonly BAIDU_APP_ID = process.env.BAIDU_ASR_APP_ID || '118106448';

  private cachedToken: string | null = null;
  private tokenExpireTime: number = 0;

  private async getAccessToken(): Promise<string> {
    // 检查缓存的 token 是否有效
    if (this.cachedToken && Date.now() < this.tokenExpireTime) {
      return this.cachedToken;
    }

    const url = 'https://aip.baidubce.com/oauth/2.0/token';
    const params = {
      grant_type: 'client_credentials',
      client_id: this.BAIDU_API_KEY,
      client_secret: this.BAIDU_SECRET_KEY,
    };

    try {
      const response = await axios.post(url, null, { params });
      const data = response.data;

      this.cachedToken = data.access_token;
      // 设置过期时间，提前 5 分钟过期
      this.tokenExpireTime = Date.now() + (data.expires_in - 300) * 1000;

      this.logger.log(`获取 Token 成功: ${this.cachedToken?.substring(0, 20)}...`);
      return this.cachedToken!;
    } catch (error) {
      this.logger.error(`获取 Token 失败: ${error.message}`);
      throw new Error('获取百度 API Token 失败');
    }
  }

  /**
   * 识别音频数据
   * @param audioData Base64 编码的音频数据（WAV 或 PCM 格式）
   * @returns 识别结果文本
   */
  async recognize(audioData: string): Promise<string> {
    this.logger.log('开始语音识别...');

    // 解码 Base64 音频数据
    let wavBuffer: Buffer;
    try {
      wavBuffer = Buffer.from(audioData, 'base64');
    } catch (error) {
      this.logger.error(`Base64 解码失败: ${error.message}`);
      throw new Error('音频数据格式错误');
    }

    // 检测是否是 WAV 文件（包含 RIFF 头）
    let pcmData: Buffer;
    let audioFormat: string;
    let sampleRate: number;

    if (wavBuffer.slice(0, 4).toString() === 'RIFF' && wavBuffer.slice(8, 12).toString() === 'WAVE') {
      this.logger.log('检测到 WAV 文件格式');

      // 解析 WAV 文件头
      audioFormat = 'wav';
      sampleRate = wavBuffer.readUInt32LE(24);
      const channels = wavBuffer.readUInt16LE(22) || 2;
      const bitsPerSample = wavBuffer.readUInt16LE(34);

      this.logger.log(`WAV 格式参数: 采样率=${sampleRate}Hz, 声道=${channels}, 位深=${bitsPerSample}`);

      // 提取 PCM 数据（WAV 文件头 44 字节）
      pcmData = wavBuffer.slice(44);

      // 验证采样率
      if (sampleRate !== 16000 && sampleRate !== 8000) {
        throw new Error(`不支持的采样率: ${sampleRate}Hz，仅支持 8kHz 或 16kHz`);
      }
    } else {
      // 假设是原始 PCM 数据，使用 16kHz 采样率
      this.logger.log('使用原始 PCM 格式，采样率 16000Hz');
      audioFormat = 'pcm';
      sampleRate = 16000;
      pcmData = wavBuffer;
    }

    // 计算音频时长（秒）
    const duration = pcmData.length / (sampleRate * 2); // 16位 = 2 字节

    this.logger.log(`音频数据: 大小=${pcmData.length} bytes, 时长=${duration.toFixed(2)}s`);

    // 使用 dev_pid 1537（普通话模型）
    const devPid = 1537;
    const cuid = `grade_${Date.now()}`;

    // 获取 access token 进行认证
    const accessToken = await this.getAccessToken();

    // 重要：使用 token 作为认证方式
    const requestBody = {
      format: audioFormat,
      rate: sampleRate,
      channel: 1,  // 百度短语音识别只支持单声道
      len: pcmData.length,
      speech: pcmData.toString('base64'),
      dev_pid: devPid,
      cuid: cuid,
      token: accessToken,
    };

    this.logger.log(`请求参数: format=${audioFormat}, rate=${sampleRate}, channel=1, len=${pcmData.length}, dev_pid=${devPid}`);

    // 调用百度语音识别 API
    const url = 'https://vop.baidu.com/server_api';

    try {
      const response = await axios.post(url, requestBody, {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      });

      const result = response.data;

      this.logger.log(`百度 API 响应: err_no=${result.err_no}, err_msg=${result.err_msg}`);

      if (result.err_no !== 0) {
        // 详细的错误信息
        const errorMessages: Record<number, string> = {
          3300: '音频参数不正确',
          3301: '音频质量过差',
          3302: '鉴权失败',
          3303: '语音服务器后端问题',
          3307: '音频过长',
          3308: '音频过短',
          3309: '音频格式错误',
          3310: '输入参数不正确',
          3311: '音频解码失败',
          3312: '不支持采样率',
          3313: '不支持编码',
          3314: '不支持声道数',
        };

        const errorMsg = errorMessages[result.err_no] || result.err_msg;
        this.logger.error(`语音识别失败: [${result.err_no}] ${errorMsg}`);
        throw new Error(`语音识别失败: ${errorMsg}`);
      }

      // 提取识别结果
      const recognitionResult = result.result?.[0] || '';
      this.logger.log(`识别结果: ${recognitionResult}`);

      return recognitionResult;
    } catch (error) {
      if (error.response?.data) {
        const errorData = error.response.data;
        this.logger.error(`百度 API 错误: [${errorData.err_no}] ${errorData.err_msg}`);
        throw new Error(`语音识别失败: ${errorData.err_msg}`);
      }

      this.logger.error(`请求失败: ${error.message}`);
      throw error;
    }
  }
}
