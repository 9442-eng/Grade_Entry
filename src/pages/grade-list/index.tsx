import { useState, useEffect } from 'react'
import { View, Text } from '@tarojs/components'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import Taro from '@tarojs/taro'
import { Network } from '@/network'
import { FileText, Download } from 'lucide-react-taro'

export default function GradeListPage() {
  const [grades, setGrades] = useState<any[]>([])
  const [keyword, setKeyword] = useState('')

  useEffect(() => {
    fetchGrades()
  }, [])

  const fetchGrades = async () => {
    try {
      const token = Taro.getStorageSync('token')
      const res = await Network.request({
        url: '/api/grades',
        header: { Authorization: `Bearer ${token}` }
      })
      if (res.data.code === 200) {
        setGrades(res.data.data || [])
      }
    } catch (error) {
      console.error('获取成绩列表失败', error)
    }
  }

  const handleExport = async () => {
    try {
      const token = Taro.getStorageSync('token')
      const res = await Network.request({
        url: '/api/grades/export',
        header: { Authorization: `Bearer ${token}` },
        responseType: 'arraybuffer'
      })

      if (res.statusCode === 200) {
        Taro.showToast({ title: '导出成功', icon: 'success' })
      }
    } catch (error) {
      console.error('导出失败', error)
      Taro.showToast({ title: '导出失败，请重试', icon: 'none' })
    }
  }

  const filteredGrades = grades.filter(g => {
    if (!keyword) return true
    const searchStr = `${g.student_name} ${g.student_no} ${g.subject}`.toLowerCase()
    return searchStr.includes(keyword.toLowerCase())
  })

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      <Card className="mb-4">
        <CardContent className="p-4">
          <View className="bg-gray-50 rounded-lg px-4 py-3">
            <Input
              className="w-full bg-transparent"
              placeholder="搜索姓名、学号、科目"
              value={keyword}
              onInput={(e) => setKeyword(e.detail.value)}
            />
          </View>
          <Button
            className="w-full mt-3 bg-blue-500 hover:bg-blue-600"
            onClick={handleExport}
          >
            <Download size={20} color="#1890ff" className="mr-2" />
            导出成绩表 (Excel)
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center">
            <FileText size={20} color="#1890ff" className="mr-2" />
            成绩列表 ({filteredGrades.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredGrades.length === 0 ? (
            <View className="flex flex-col items-center justify-center py-12">
              <Text className="block text-gray-500 text-center">
                {grades.length === 0 ? '暂无成绩记录' : '未找到匹配的成绩'}
              </Text>
            </View>
          ) : (
            <View className="space-y-3">
              {filteredGrades.map((item) => (
                <View
                  key={item.id}
                  className="bg-gray-50 rounded-lg p-3"
                >
                  <View className="flex justify-between items-center">
                    <View className="flex-1">
                      <Text className="block text-sm font-medium text-gray-900">
                        {item.student_name} ({item.student_no})
                      </Text>
                      <Text className="block text-xs text-gray-500">
                        {item.subject} - {item.score}分
                      </Text>
                    </View>
                    <Text className="block text-xs text-gray-400">
                      {new Date(item.created_at).toLocaleDateString()}
                    </Text>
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
