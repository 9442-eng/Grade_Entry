import { useState, useEffect } from 'react'
import { View, Text } from '@tarojs/components'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Network } from '@/network'
import Taro from '@tarojs/taro'
import { Download, RefreshCw, FileSpreadsheet, List } from 'lucide-react-taro'

interface Grade {
  id: string
  student_name: string
  student_no: string
  subject: string
  score: number
  class_name: string
  created_at: string
}

interface Class {
  id: string
  name: string
  student_count?: number
}

export default function GradeListPage() {
  const [grades, setGrades] = useState<Grade[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  const [selectedClassId, setSelectedClassId] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<string>('list')

  useEffect(() => {
    fetchClasses()
    fetchGrades()
  }, [])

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

  const fetchGrades = async () => {
    setLoading(true)
    try {
      const token = Taro.getStorageSync('token')
      const params: Record<string, string> = {}
      if (selectedClassId) {
        params.class_id = selectedClassId
      }
      
      const res = await Network.request({
        url: '/api/grades',
        header: { Authorization: `Bearer ${token}` },
        data: params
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

  const handleClassChange = (value: string) => {
    setSelectedClassId(value === 'all' ? '' : value)
  }

  const handleExport = async () => {
    try {
      const token = Taro.getStorageSync('token')
      if (!token) {
        Taro.showToast({ title: '请先登录', icon: 'none' })
        return
      }

      setLoading(true)
      
      const params: Record<string, string> = {}
      if (selectedClassId) {
        params.class_id = selectedClassId
      }

      // 构建查询参数
      const queryString = Object.entries(params)
        .map(([k, v]) => `${k}=${v}`)
        .join('&')
      const url = `/api/grades/export${queryString ? '?' + queryString : ''}`

      const res = await Network.request({
        url,
        method: 'GET',
        header: { Authorization: `Bearer ${token}` },
        responseType: 'arraybuffer'
      })

      if (res.statusCode === 200 && res.data) {
        // 保存文件
        const fileName = selectedClassId 
          ? `成绩_${classes.find(c => c.id === selectedClassId)?.name || '班级'}_${Date.now()}.xlsx`
          : `成绩_全部_${Date.now()}.xlsx`
        
        // 将 arrayBuffer 转换为 base64
        const base64 = Taro.arrayBufferToBase64(res.data as ArrayBuffer)
        const filePath = `${Taro.env.USER_DATA_PATH}/${fileName}`
        
        Taro.getFileSystemManager().writeFile({
          filePath,
          data: base64,
          encoding: 'base64',
          success: () => {
            Taro.openDocument({
              filePath,
              fileType: 'xlsx',
              showMenu: true,
              success: () => {
                Taro.showToast({ title: '导出成功', icon: 'success' })
              }
            })
          },
          fail: (err) => {
            console.error('保存文件失败', err)
            Taro.showToast({ title: '导出失败', icon: 'none' })
          }
        })
      } else {
        Taro.showToast({ title: res.data?.msg || '导出失败', icon: 'none' })
      }
    } catch (error: any) {
      console.error('导出失败', error)
      Taro.showToast({ title: error.message || '导出失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  // 计算统计数据
  const stats = {
    total: grades.length,
    subjects: [...new Set(grades.map(g => g.subject))],
    avgScore: grades.length > 0 
      ? (grades.reduce((sum, g) => sum + g.score, 0) / grades.length).toFixed(1)
      : '0'
  }

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      {/* 统计卡片 */}
      <View className="grid grid-cols-3 gap-3 mb-4">
        <Card>
          <CardContent className="p-3 text-center">
            <Text className="block text-2xl font-bold text-blue-600">{stats.total}</Text>
            <Text className="block text-xs text-gray-500">成绩记录</Text>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <Text className="block text-2xl font-bold text-green-600">{stats.subjects.length}</Text>
            <Text className="block text-xs text-gray-500">科目数</Text>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <Text className="block text-2xl font-bold text-orange-600">{stats.avgScore}</Text>
            <Text className="block text-xs text-gray-500">平均分</Text>
          </CardContent>
        </Card>
      </View>

      {/* 班级筛选 */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <View className="flex gap-3 items-center">
            <View className="flex-1">
              <Select value={selectedClassId || 'all'} onValueChange={handleClassChange}>
                <SelectTrigger className="w-full bg-white">
                  <SelectValue placeholder="全部班级" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部班级</SelectItem>
                  {classes.map(cls => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.name} ({cls.student_count || 0}人)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </View>
            <Button 
              variant="outline" 
              size="icon" 
              onClick={fetchGrades}
              disabled={loading}
            >
              <RefreshCw size={18} color="#3B82F6" className={loading ? 'animate-spin' : ''} />
            </Button>
          </View>
        </CardContent>
      </Card>

      {/* 列表/导出切换 */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-4">
        <TabsList className="w-full grid grid-cols-2">
          <TabsTrigger value="list" className="flex items-center gap-2">
            <List size={16} color="#3B82F6" />
            成绩列表
          </TabsTrigger>
          <TabsTrigger value="export" className="flex items-center gap-2">
            <FileSpreadsheet size={16} color="#3B82F6" />
            导出成绩
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* 成绩列表 */}
      {activeTab === 'list' && (
        <Card>
          <CardHeader>
            <View className="flex justify-between items-center">
              <CardTitle className="text-lg">成绩列表</CardTitle>
              <Badge variant="secondary">{grades.length} 条</Badge>
            </View>
          </CardHeader>
          <CardContent>
            {loading ? (
              <View className="flex justify-center items-center py-8">
                <Text className="text-gray-500">加载中...</Text>
              </View>
            ) : grades.length === 0 ? (
              <View className="flex flex-col items-center justify-center py-8 text-gray-400">
                <Text className="block text-sm">暂无成绩数据</Text>
                <Text className="block text-xs mt-1">请先在录入页面添加成绩</Text>
              </View>
            ) : (
              <View className="overflow-x-auto -mx-4 px-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>班级</TableHead>
                      <TableHead>姓名</TableHead>
                      <TableHead>科目</TableHead>
                      <TableHead className="text-right">分数</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {grades.map((grade) => (
                      <TableRow key={grade.id}>
                        <TableCell className="font-medium">{grade.class_name}</TableCell>
                        <TableCell>
                          <View>
                            <Text className="block text-sm">{grade.student_name}</Text>
                            <Text className="block text-xs text-gray-400">{grade.student_no}</Text>
                          </View>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{grade.subject}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Text className="block text-lg font-bold text-blue-600">{grade.score}</Text>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </View>
            )}
          </CardContent>
        </Card>
      )}

      {/* 导出页面 */}
      {activeTab === 'export' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">导出成绩</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <View className="bg-blue-50 rounded-lg p-4">
              <Text className="block text-sm font-medium text-gray-700 mb-2">
                导出设置
              </Text>
              <View className="space-y-2 text-sm text-gray-600">
                <Text className="block">
                  • 导出范围：{selectedClassId 
                    ? classes.find(c => c.id === selectedClassId)?.name || '未知班级'
                    : '全部班级'}
                </Text>
                <Text className="block">
                  • 成绩记录：{grades.length} 条
                </Text>
                <Text className="block">
                  • 包含字段：班级、姓名、学号、科目、分数、录入时间
                </Text>
              </View>
            </View>

            <Button
              className="w-full bg-green-500 hover:bg-green-600"
              onClick={handleExport}
              disabled={loading || grades.length === 0}
            >
              <Download size={20} color="#ffffff" className="mr-2" />
              {loading ? '导出中...' : '导出为 Excel'}
            </Button>

            <Text className="block text-xs text-gray-400 text-center">
              导出后将自动打开文件，可保存或分享
            </Text>
          </CardContent>
        </Card>
      )}
    </View>
  )
}
