import { useState, useEffect } from 'react'
import { View, Text } from '@tarojs/components'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import Taro from '@tarojs/taro'
import { Network } from '@/network'
import { Upload, Download, Users } from 'lucide-react-taro'

interface Student {
  id: string
  name: string
  student_no: string
}

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchStudents()
  }, [])

  const handleDownloadTemplate = async () => {
    try {
      Taro.showLoading({ title: '下载中...' })

      // 调用后端接口下载模板
      const token = Taro.getStorageSync('token')
      const res = await Network.request({
        url: '/api/students/template',
        method: 'GET',
        header: { Authorization: `Bearer ${token}` },
        responseType: 'arraybuffer'
      })

      // 保存文件
      const fs = Taro.getFileSystemManager()
      const tempFilePath = `${Taro.env.USER_DATA_PATH}/student_template.xlsx`

      fs.writeFile({
        filePath: tempFilePath,
        data: res.data,
        encoding: 'binary'
      })

      Taro.hideLoading()

      // 下载到本地
      await Taro.saveFile({
        tempFilePath,
        success: (saveRes) => {
          Taro.showToast({ title: '模板下载成功', icon: 'success' })
          // 打开文件
          Taro.openDocument({
            filePath: saveRes.savedFilePath,
            fileType: 'xlsx'
          })
        },
        fail: () => {
          Taro.showToast({ title: '保存失败', icon: 'none' })
        }
      })
    } catch (error) {
      console.error('下载模板失败', error)
      Taro.hideLoading()
      Taro.showToast({ title: '下载失败，请重试', icon: 'none' })
    }
  }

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

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      <Card className="mb-4">
        <CardHeader>
          <CardTitle className="text-lg">学生信息管理</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <View className="bg-blue-50 rounded-lg p-4 mb-4">
            <Text className="block text-sm font-medium text-gray-700 mb-2">
              📋 Excel 文件格式要求
            </Text>
            <Text className="block text-xs text-gray-600 mb-2">
              文件必须包含以下两列：
            </Text>
            <Text className="block text-xs text-gray-500 mb-1">
              • 第一列：姓名
            </Text>
            <Text className="block text-xs text-gray-500 mb-1">
              • 第二列：学号
            </Text>
            <Text className="block text-xs text-gray-500">
              （第一行为表头，从第二行开始为数据）
            </Text>
          </View>

          <View className="flex gap-2 mb-4">
            <Button
              className="flex-1 bg-gray-500 hover:bg-gray-600"
              onClick={handleDownloadTemplate}
            >
              <Download size={20} color="#ffffff" className="mr-2" />
              下载模板
            </Button>
            <Button
              className="flex-1 bg-blue-500 hover:bg-blue-600"
              onClick={handleUploadExcel}
              disabled={loading}
            >
              <Upload size={20} color="#ffffff" className="mr-2" />
              {loading ? '处理中...' : '上传名单'}
            </Button>
          </View>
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
                暂无学生信息{'\n'}请先下载模板并上传 Excel 文件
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
