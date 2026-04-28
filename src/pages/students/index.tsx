import { useState } from 'react'
import { View, Text } from '@tarojs/components'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import Taro from '@tarojs/taro'
import { Network } from '@/network'
import { Upload, Users } from 'lucide-react-taro'

interface Student {
  id: string
  name: string
  student_no: string
}

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(false)

  const handleUploadExcel = async () => {
    try {
      const res = await Taro.chooseMessageFile({
        count: 1,
        type: 'file',
        extension: ['xlsx', 'xls']
      })

      const tempFilePath = res.tempFiles[0].path

      setLoading(true)

      const uploadRes = await Network.uploadFile({
        url: '/api/students/upload',
        filePath: tempFilePath,
        name: 'file'
      })

      const result = JSON.parse(uploadRes.data)
      if (result.code === 200) {
        Taro.showToast({ title: `成功导入 ${result.data.count} 名学生`, icon: 'success' })
        fetchStudents()
      } else {
        Taro.showToast({ title: result.msg || '上传失败', icon: 'none' })
      }
    } catch (error) {
      console.error('上传失败', error)
      Taro.showToast({ title: '上传失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const fetchStudents = async () => {
    try {
      const token = Taro.getStorageSync('token')
      const res = await Network.request({
        url: '/api/students',
        header: { Authorization: `Bearer ${token}` }
      })

      if (res.data.code === 200) {
        setStudents(res.data.data || [])
      }
    } catch (error) {
      console.error('获取学生列表失败', error)
    }
  }

  useState(() => {
    fetchStudents()
  })

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      <Card className="mb-4">
        <CardHeader>
          <CardTitle className="text-lg">学生信息管理</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Text className="block text-sm text-gray-600">
            请上传 Excel 文件，文件需包含以下列：
          </Text>
          <Text className="block text-xs text-gray-500">
            • 姓名 (name)• 学号 (student_no)
          </Text>
          <Button
            className="w-full bg-blue-500 hover:bg-blue-600"
            onClick={handleUploadExcel}
            disabled={loading}
          >
            <Upload size={20} color="#1890ff" className="mr-2" />
            {loading ? '处理中...' : '上传学生名单 (Excel)'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center">
            <Users size={20} color="#1890ff" className="mr-2" />
            已上传学生列表 ({students.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {students.length === 0 ? (
            <View className="flex flex-col items-center justify-center py-12">
              <Text className="block text-gray-500 text-center">
                暂无学生信息{'\n'}请先上传 Excel 文件
              </Text>
            </View>
          ) : (
            <View className="space-y-3">
              {students.map((student) => (
                <View
                  key={student.id}
                  className="bg-gray-50 rounded-lg p-3 flex justify-between items-center"
                >
                  <View>
                    <Text className="block text-sm font-medium text-gray-900">
                      {student.name}
                    </Text>
                    <Text className="block text-xs text-gray-500">
                      学号：{student.student_no}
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
