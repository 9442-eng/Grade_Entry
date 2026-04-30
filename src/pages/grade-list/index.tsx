import { useState, useEffect } from 'react'
import { View, Text } from '@tarojs/components'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import Taro from '@tarojs/taro'
import { Network } from '@/network'
import { Download, Trash2, Users } from 'lucide-react-taro'

interface Grade {
  id: string
  student_id: string
  grade: number
  subject: string
  exam_type: string
  exam_date: string
  remark?: string
  created_at: string
  student?: {
    name: string
    student_no: string
    class_id?: string
    classes?: { name: string }
  }
}

interface Class {
  id: string
  name: string
  student_count: number
}

export default function GradeListPage() {
  const [grades, setGrades] = useState<Grade[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedClass, setSelectedClass] = useState<string>('')
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    fetchClasses()
    fetchGrades()
  }, [])

  useEffect(() => {
    fetchGrades(selectedClass)
  }, [selectedClass])

  const fetchClasses = async () => {
    try {
      const token = Taro.getStorageSync('token')
      const res = await Network.request({
        url: '/api/classes',
        header: { Authorization: `Bearer ${token}` }
      })
      if (res.data.code === 200) {
        setClasses(res.data.data || [])
      }
    } catch (error) {
      console.error('获取班级列表失败', error)
    }
  }

  const fetchGrades = async (classId?: string) => {
    try {
      setLoading(true)
      const token = Taro.getStorageSync('token')
      const params = classId ? `?class_id=${classId}` : ''
      const res = await Network.request({
        url: `/api/grades${params}`,
        header: { Authorization: `Bearer ${token}` }
      })
      if (res.data.code === 200) {
        setGrades(res.data.data || [])
      }
    } catch (error) {
      console.error('获取成绩列表失败', error)
    } finally {
      setLoading(false)
    }
  }

  const handleExport = async () => {
    try {
      setDownloading(true)
      Taro.showLoading({ title: '导出中...' })
      const token = Taro.getStorageSync('token')
      const classId = selectedClass ? `?class_id=${selectedClass}` : ''
      
      const res = await Network.requestExtended({
        url: `/api/grades/export${classId}`,
        method: 'GET',
        header: { Authorization: `Bearer ${token}` },
        responseType: 'arraybuffer'
      })

      const fs = Taro.getFileSystemManager()
      const filename = selectedClass 
        ? `grades_${classes.find(c => c.id === selectedClass)?.name || 'class'}.xlsx`
        : 'grades_all.xlsx'
      const tempFilePath = `${Taro.env.USER_DATA_PATH}/${filename}`
      
      const uint8Array = new Uint8Array(res.data as ArrayBuffer)
      let binary = ''
      for (let i = 0; i < uint8Array.length; i++) {
        binary += String.fromCharCode(uint8Array[i])
      }
      
      fs.writeFile({
        filePath: tempFilePath,
        data: binary,
        encoding: 'binary',
        success: () => {
          Taro.hideLoading()
          Taro.openDocument({
            filePath: tempFilePath,
            fileType: 'xlsx',
            success: () => {
              Taro.showToast({ title: '导出成功', icon: 'success' })
            },
            fail: () => {
              Taro.showToast({ title: '打开失败', icon: 'none' })
            }
          })
        },
        fail: () => {
          Taro.hideLoading()
          Taro.showToast({ title: '保存失败', icon: 'none' })
        }
      })
    } catch (error) {
      console.error('导出失败', error)
      Taro.hideLoading()
      Taro.showToast({ title: '导出失败', icon: 'none' })
    } finally {
      setDownloading(false)
    }
  }

  const handleDeleteGrade = (grade: Grade) => {
    Taro.showModal({
      title: '确认删除',
      content: `确定要删除 "${grade.student?.name}" 的成绩吗？`,
      success: async (res) => {
        if (res.confirm) {
          try {
            const token = Taro.getStorageSync('token')
            const result = await Network.request({
              url: `/api/grades/${grade.id}`,
              method: 'DELETE',
              header: { Authorization: `Bearer ${token}` }
            })
            if (result.data.code === 200) {
              Taro.showToast({ title: '删除成功', icon: 'success' })
              fetchGrades(selectedClass)
            } else {
              Taro.showToast({ title: result.data.msg || '删除失败', icon: 'none' })
            }
          } catch (error) {
            Taro.showToast({ title: '删除失败', icon: 'none' })
          }
        }
      }
    })
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  }

  const getGradeColor = (grade: number) => {
    if (grade >= 90) return 'text-green-600'
    if (grade >= 80) return 'text-blue-600'
    if (grade >= 60) return 'text-orange-600'
    return 'text-red-600'
  }

  const getGradeBadge = (grade: number) => {
    if (grade >= 90) return 'bg-green-100 text-green-800'
    if (grade >= 80) return 'bg-blue-100 text-blue-800'
    if (grade >= 60) return 'bg-orange-100 text-orange-800'
    return 'bg-red-100 text-red-800'
  }

  // 按学生分组显示成绩
  const groupedGrades = grades.reduce((acc, grade) => {
    const studentId = grade.student_id
    if (!acc[studentId]) {
      acc[studentId] = {
        student: grade.student,
        grades: []
      }
    }
    acc[studentId].grades.push(grade)
    return acc
  }, {} as Record<string, { student?: Grade['student']; grades: Grade[] }>)

  const getAverageGrade = (gradesList: Grade[]) => {
    if (gradesList.length === 0) return 0
    const sum = gradesList.reduce((acc, g) => acc + g.grade, 0)
    return (sum / gradesList.length).toFixed(1)
  }

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      {/* 筛选和操作栏 */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <View className="flex items-center gap-3">
            <View className="flex-1">
              <Select value={selectedClass} onValueChange={setSelectedClass}>
              <SelectTrigger className="w-full h-10 px-3">
                <View className="flex items-center">
                  <Users size={16} color="#6b7280" className="mr-2" />
                  <SelectValue placeholder="全部班级" />
                </View>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">全部班级</SelectItem>
                {classes.map((cls) => (
                  <SelectItem key={cls.id} value={cls.id}>
                    {cls.name} ({cls.student_count}人)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            </View>
            <Button
              onClick={handleExport}
              disabled={downloading}
              className="bg-green-500"
            >
              <Download size={18} color="#ffffff" className="mr-2" />
              {downloading ? '导出中...' : '导出'}
            </Button>
          </View>
        </CardContent>
      </Card>

      {/* 统计卡片 */}
      <View className="grid grid-cols-3 gap-3 mb-4">
        <Card>
          <CardContent className="p-3 text-center">
            <Text className="block text-2xl font-bold text-blue-600">{grades.length}</Text>
            <Text className="block text-xs text-gray-500">成绩记录</Text>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <Text className="block text-2xl font-bold text-green-600">
              {Object.keys(groupedGrades).length}
            </Text>
            <Text className="block text-xs text-gray-500">学生人数</Text>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <Text className="block text-2xl font-bold text-orange-600">
              {grades.length > 0 
                ? (grades.reduce((acc, g) => acc + g.grade, 0) / grades.length).toFixed(1)
                : '0'}
            </Text>
            <Text className="block text-xs text-gray-500">平均分</Text>
          </CardContent>
        </Card>
      </View>

      {/* 成绩列表 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            成绩详情 ({grades.length} 条记录)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <View className="flex justify-center py-8">
              <Text className="block text-gray-500">加载中...</Text>
            </View>
          ) : grades.length === 0 ? (
            <View className="flex flex-col items-center justify-center py-12">
              <Text className="block text-gray-500 text-center">
                暂无成绩记录{'\n'}请先到录入页面添加成绩
              </Text>
            </View>
          ) : (
            <View className="space-y-4">
              {Object.entries(groupedGrades).map(([studentId, { student, grades: studentGrades }]) => (
                <View key={studentId} className="bg-gray-50 rounded-lg p-3">
                  {/* 学生信息 */}
                  <View className="flex justify-between items-start mb-2">
                    <View>
                      <Text className="block text-sm font-medium text-gray-900">
                        {student?.name || '未知学生'}
                      </Text>
                      <Text className="block text-xs text-gray-500">
                        学号：{student?.student_no || '-'} | 
                        班级：{student?.classes?.name || '未分班'}
                      </Text>
                    </View>
                    <View className="text-right">
                      <Text className="block text-xs text-gray-500">平均分</Text>
                      <Text className={`block text-lg font-bold ${getGradeColor(Number(getAverageGrade(studentGrades)))}`}>
                        {getAverageGrade(studentGrades)}
                      </Text>
                    </View>
                  </View>

                  {/* 成绩详情 */}
                  <View className="space-y-2 mt-3 border-t border-gray-200 pt-3">
                    {studentGrades.map((grade) => (
                      <View key={grade.id} className="flex justify-between items-center">
                        <View>
                          <View className="flex items-center gap-2">
                            <Text className="block text-xs text-gray-600">
                              {grade.subject} · {grade.exam_type}
                            </Text>
                            {grade.exam_date && (
                              <Text className="block text-xs text-gray-400">
                                {formatDate(grade.exam_date)}
                              </Text>
                            )}
                          </View>
                          {grade.remark && (
                            <Text className="block text-xs text-gray-400 mt-1">
                              备注：{grade.remark}
                            </Text>
                          )}
                        </View>
                        <View className="flex items-center gap-2">
                          <View className={`px-2 py-1 rounded text-sm font-medium ${getGradeBadge(grade.grade)}`}>
                            {grade.grade}
                          </View>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteGrade(grade)}
                          >
                            <Trash2 size={14} color="#ff4444" />
                          </Button>
                        </View>
                      </View>
                    ))}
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
