import { useState, useEffect } from 'react'
import { View, Text } from '@tarojs/components'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import Taro from '@tarojs/taro'
import { Network } from '@/network'
import { Mic, MicOff } from 'lucide-react-taro'

const isMiniApp: boolean = Taro.getEnv() === Taro.ENV_TYPE.WEAPP || Taro.getEnv() === Taro.ENV_TYPE.TT

export default function GradeInputPage() {
  const [results, setResults] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [textInput, setInput] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [recorderManager, setRecorderManager] = useState<Taro.RecorderManager | null>(null)

  useEffect(() => {
    fetchRecentGrades()
    initRecorder()
  }, [])

  const initRecorder = () => {
    if (!isMiniApp) return

    const manager = Taro.getRecorderManager()

    manager.onStart(() => {
      console.log('录音开始')
      setIsRecording(true)
    })

    manager.onStop((res) => {
      console.log('录音结束', res.tempFilePath)
      setIsRecording(false)
      // 自动识别语音
      recognizeAudio(res.tempFilePath)
    })

    manager.onError((err) => {
      console.error('录音错误', err)
      setIsRecording(false)
      Taro.showToast({ title: '录音失败', icon: 'none' })
    })

    setRecorderManager(manager)
  }

  const startRecord = () => {
    if (!isMiniApp) {
      Taro.showToast({ title: 'H5端暂不支持录音', icon: 'none' })
      return
    }

    if (!recorderManager) {
      Taro.showToast({ title: '录音器初始化失败', icon: 'none' })
      return
    }

    recorderManager.start({
      format: 'wav',
      sampleRate: 16000,  // 16kHz 采样率（与百度 API dev_pid=1537 匹配）
      numberOfChannels: 1,
      frameSize: 50
    })
  }

  const stopRecord = () => {
    if (!recorderManager) return
    recorderManager.stop()
  }

  const recognizeAudio = async (filePath: string) => {
    if (!filePath) return

    setLoading(true)
    try {
      // 读取音频文件
      const fileSystemManager = Taro.getFileSystemManager()
      const arrayBuffer = fileSystemManager.readFileSync(filePath) as ArrayBuffer
      const wavData = new Uint8Array(arrayBuffer)

      // WAV 文件头通常是 44 字节，移除头部，只保留 PCM 数据
      const wavHeaderSize = 44
      const pcmData = wavData.slice(wavHeaderSize)
      const base64 = Taro.arrayBufferToBase64(pcmData.buffer as ArrayBuffer)

      console.log('音频文件路径:', filePath)
      console.log('WAV 数据大小:', arrayBuffer.byteLength)
      console.log('PCM 数据大小:', pcmData.length)
      console.log('Base64 数据长度:', base64.length)

      // 调用语音识别接口
      const token = Taro.getStorageSync('token')
      if (!token) {
        throw new Error('未登录，请先登录')
      }

      console.log('调用 ASR 接口...')
      const res = await Network.request({
        url: '/api/asr/recognize',
        method: 'POST',
        header: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        data: { audioData: base64 }
      })

      console.log('ASR 接口响应:', res.data)

      if (res.data.code === 200 && res.data.data.text) {
        const recognizedText = res.data.data.text
        console.log('识别结果:', recognizedText)

        // 将识别结果填充到输入框
        setInput(recognizedText)
        Taro.showToast({ title: '识别成功', icon: 'success' })

        // 自动提交
        setTimeout(() => {
          handleTextSubmit()
        }, 500)
      } else {
        Taro.showToast({ title: res.data.msg || '识别失败', icon: 'none' })
      }
    } catch (error) {
      console.error('语音识别失败', error)
      Taro.showToast({ title: '语音识别失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const fetchRecentGrades = async () => {
    try {
      const token = Taro.getStorageSync('token')
      const res = await Network.request({
        url: '/api/grades/recent',
        header: { Authorization: `Bearer ${token}` }
      })
      if (res.data.code === 200) {
        setResults(res.data.data || [])
      }
    } catch (error) {
      console.error('获取最近成绩失败', error)
    }
  }

  const handleTextSubmit = async () => {
    if (!textInput.trim()) {
      Taro.showToast({ title: '请输入成绩信息', icon: 'none' })
      return
    }

    setLoading(true)
    try {
      const token = Taro.getStorageSync('token')
      const res = await Network.request({
        url: '/api/grades/text-input',
        method: 'POST',
        header: { Authorization: `Bearer ${token}` },
        data: { text: textInput }
      })

      if (res.data.code === 200) {
        Taro.showToast({ title: '录入成功', icon: 'success' })
        setInput('')
        fetchRecentGrades()
      } else {
        Taro.showToast({ title: res.data.msg || '录入失败', icon: 'none' })
      }
    } catch (error) {
      console.error('录入失败', error)
      Taro.showToast({ title: '录入失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      <Card className="mb-4">
        <CardHeader>
          <CardTitle className="text-lg">成绩录入</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <View className="bg-gray-50 rounded-lg p-4">
            <Text className="block text-sm font-medium text-gray-700 mb-2">
              方式 1：语音录入
            </Text>
            {isMiniApp ? (
              <>
                <Text className="block text-xs text-gray-500 mb-2">
                  点击录音按钮，说出：张三数学85分 或 学号001语文90分
                </Text>
                <View className="flex gap-2">
                  {!isRecording ? (
                    <Button
                      className="flex-1 bg-blue-500 hover:bg-blue-600"
                      onClick={startRecord}
                      disabled={loading}
                    >
                      <Mic size={20} color="#ffffff" className="mr-2" />
                      {loading ? '处理中...' : '开始录音'}
                    </Button>
                  ) : (
                    <Button
                      className="flex-1 bg-red-500 hover:bg-red-600"
                      onClick={stopRecord}
                    >
                      <MicOff size={20} color="#ffffff" className="mr-2" />
                      停止录音
                    </Button>
                  )}
                </View>
              </>
            ) : (
              <View className="flex flex-col items-center justify-center py-4 bg-blue-50 rounded-lg">
                <Mic size={32} color="#3B82F6" className="mb-2" />
                <Text className="block text-sm text-blue-700 text-center mb-1">
                  语音录入仅在小程序中可用
                </Text>
                <Text className="block text-xs text-gray-500 text-center">
                  请在微信小程序或抖音小程序中使用此功能
                </Text>
              </View>
            )}
          </View>

          <View className="bg-gray-50 rounded-lg p-4">
            <Text className="block text-sm font-medium text-gray-700 mb-2">
              方式 2：文本录入
            </Text>
            <Text className="block text-xs text-gray-500 mb-2">
              格式示例：张三数学85分 或 学号001语文90分
            </Text>
            <Input
              className="w-full bg-white rounded-lg p-3 mb-3"
              placeholder="请输入成绩信息"
              value={textInput}
              onInput={(e) => setInput(e.detail.value)}
            />
            <Button
              className="w-full bg-blue-500 hover:bg-blue-600"
              onClick={handleTextSubmit}
              disabled={loading}
            >
              {loading ? '处理中...' : '确认录入'}
            </Button>
          </View>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">最近录入 ({results.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {results.length === 0 ? (
            <View className="flex flex-col items-center justify-center py-12">
              <Text className="block text-gray-500 text-center">
                暂无成绩记录{'\n'}请开始录入成绩
              </Text>
            </View>
          ) : (
            <View className="space-y-3">
              {results.map((item, index) => (
                <View
                  key={index}
                  className="bg-gray-50 rounded-lg p-3"
                >
                  <View className="flex justify-between items-center">
                    <View>
                      <Text className="block text-sm font-medium text-gray-900">
                        {item.student_name}
                      </Text>
                      <Text className="block text-xs text-gray-500">
                        {item.subject} - {item.score}分
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </CardContent>
      </Card>
    </View>
  )
}
