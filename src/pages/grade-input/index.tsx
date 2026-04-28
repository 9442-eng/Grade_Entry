import { useState, useEffect } from 'react'
import { View, Text } from '@tarojs/components'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import Taro from '@tarojs/taro'
import { Network } from '@/network'
import { Mic } from 'lucide-react-taro'

const isMiniApp: boolean = Taro.getEnv() === Taro.ENV_TYPE.WEAPP || Taro.getEnv() === Taro.ENV_TYPE.TT

export default function GradeInputPage() {
  const [results, setResults] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [textInput, setInput] = useState('')

  useEffect(() => {
    fetchRecentGrades()
  }, [])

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
          {isMiniApp && (
            <View className="bg-gray-50 rounded-lg p-4">
              <Text className="block text-sm font-medium text-gray-700 mb-2">
                方式 1：语音录入（小程序）
              </Text>
              <Button
                className="w-full"
                onClick={() => {
                  Taro.showToast({ title: '语音功能开发中', icon: 'none' })
                }}
              >
                <Mic size={20} color="#1890ff" className="mr-2" />
                点击开始录音
              </Button>
            </View>
          )}

          <View className="bg-gray-50 rounded-lg p-4">
            <Text className="block text-sm font-medium text-gray-700 mb-2">
              方式 2：文本录入（推荐）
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
