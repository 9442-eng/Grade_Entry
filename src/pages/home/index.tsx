import { View, Text } from '@tarojs/components'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import Taro from '@tarojs/taro'
import { useEffect, useState } from 'react'
import { Network } from '@/network'
import {
  Users,
  GraduationCap,
  List,
  Mic,
  Download,
  ShieldCheck
} from 'lucide-react-taro'

export default function HomePage() {
  const [stats, setStats] = useState({
    studentCount: 0,
    gradeCount: 0
  })

  const handleNavigate = (url: string) => {
    Taro.navigateTo({ url })
  }

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      const token = Taro.getStorageSync('token')
      if (!token) return

      const [studentRes, gradeRes] = await Promise.all([
        Network.request({
          url: '/api/students',
          header: { Authorization: `Bearer ${token}` }
        }),
        Network.request({
          url: '/api/grades',
          header: { Authorization: `Bearer ${token}` }
        })
      ])

      if (studentRes.data?.data?.length) {
        setStats(prev => ({ ...prev, studentCount: studentRes.data.data.length }))
      }
      if (gradeRes.data?.data?.length) {
        setStats(prev => ({ ...prev, gradeCount: gradeRes.data.data.length }))
      }
    } catch (error) {
      console.error('加载统计数据失败:', error)
    }
  }

  const QuickStat = ({ icon: Icon, label, value, color }: any) => (
    <View className="flex-1 bg-white rounded-xl p-4 border border-gray-100">
      <View className="flex items-center justify-between mb-2">
        <Icon size={20} color={color} />
        <Badge variant="secondary">{value}</Badge>
      </View>
      <Text className="block text-sm text-gray-600">{label}</Text>
    </View>
  )

  const MenuItem = ({
    icon: Icon,
    title,
    description,
    color,
    bgColor,
    url
  }: any) => (
    <Card
      className="cursor-pointer hover:shadow-lg transition-all active:scale-[0.98]"
      onClick={() => handleNavigate(url)}
    >
      <CardContent className="p-5">
        <View className={`w-14 h-14 ${bgColor} rounded-xl flex items-center justify-center mb-3`}>
          <Icon size={28} color={color} />
        </View>
        <Text className="block text-lg font-bold text-gray-900 mb-1">{title}</Text>
        <Text className="block text-sm text-gray-500">{description}</Text>
      </CardContent>
    </Card>
  )

  return (
    <View className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* 顶部欢迎区域 */}
      <View className="bg-gradient-to-br from-blue-600 to-blue-700 px-5 pt-12 pb-8 rounded-b-3xl">
        <View className="flex items-center justify-between mb-4">
          <View>
            <Text className="block text-2xl font-bold text-white mb-1">
              成绩管理系统
            </Text>
            <Text className="block text-blue-100 text-sm">
              智能管理，轻松录入
            </Text>
          </View>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              Taro.removeStorageSync('token')
              Taro.removeStorageSync('userInfo')
              Taro.reLaunch({ url: '/pages/login/index' })
            }}
          >
            <ShieldCheck size={16} color="#ffffff" className="mr-1" />
            退出
          </Button>
        </View>

        {/* 快速统计 */}
        <View className="grid grid-cols-2 gap-3">
          <QuickStat
            icon={Users}
            label="学生总数"
            value={stats.studentCount}
            color="#3b82f6"
          />
          <QuickStat
            icon={GraduationCap}
            label="已录成绩"
            value={stats.gradeCount}
            color="#22c55e"
          />
        </View>
      </View>

      {/* 主要功能区 */}
      <View className="px-5 -mt-4">
        <View className="bg-white rounded-2xl p-4 shadow-sm mb-5">
          <Text className="block text-sm font-semibold text-gray-700 mb-3 px-1">
            核心功能
          </Text>
          <View className="grid grid-cols-2 gap-3">
            <MenuItem
              icon={Mic}
              title="成绩录入"
              description="语音快速录入"
              color="#22c55e"
              bgColor="bg-green-50"
              url="/pages/grade-input/index"
            />
            <MenuItem
              icon={Users}
              title="学生管理"
              description="上传学生名单"
              color="#3b82f6"
              bgColor="bg-blue-50"
              url="/pages/students/index"
            />
          </View>
        </View>

        {/* 其他功能区 */}
        <View className="bg-white rounded-2xl p-4 shadow-sm">
          <Text className="block text-sm font-semibold text-gray-700 mb-3 px-1">
            成绩管理
          </Text>
          <View className="space-y-3">
            <Card
              className="cursor-pointer hover:shadow-md transition-all"
              onClick={() => handleNavigate('/pages/grade-list/index')}
            >
              <CardContent className="p-4 flex items-center">
                <View className="w-11 h-11 bg-purple-50 rounded-lg flex items-center justify-center mr-4">
                  <List size={22} color="#a855f7" />
                </View>
                <View className="flex-1">
                  <Text className="block text-base font-semibold text-gray-900 mb-1">
                    成绩列表
                  </Text>
                  <Text className="block text-xs text-gray-500">
                    查看所有成绩记录
                  </Text>
                </View>
                <Text className="text-gray-400 text-xl">›</Text>
              </CardContent>
            </Card>

            <Card
              className="cursor-pointer hover:shadow-md transition-all"
              onClick={() => handleNavigate('/pages/grade-list/index?tab=export')}
            >
              <CardContent className="p-4 flex items-center">
                <View className="w-11 h-11 bg-orange-50 rounded-lg flex items-center justify-center mr-4">
                  <Download size={22} color="#f97316" />
                </View>
                <View className="flex-1">
                  <Text className="block text-base font-semibold text-gray-900 mb-1">
                    成绩导出
                  </Text>
                  <Text className="block text-xs text-gray-500">
                    导出 Excel 统计报表
                  </Text>
                </View>
                <Text className="text-gray-400 text-xl">›</Text>
              </CardContent>
            </Card>
          </View>
        </View>
      </View>

      {/* 底部提示 */}
      <View className="px-5 py-6">
        <View className="bg-blue-50 rounded-xl p-4 border border-blue-100">
          <View className="flex items-start">
            <Mic size={20} color="#3b82f6" className="mr-3 mt-1" />
            <View className="flex-1">
              <Text className="block text-sm font-semibold text-blue-900 mb-1">
                语音录入提示
              </Text>
              <Text className="block text-xs text-blue-700 leading-relaxed">
                请说: &ldquo;张三数学85分&rdquo; 或 &ldquo;学号001语文90分&rdquo;
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  )
}
