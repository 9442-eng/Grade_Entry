import { View, Text } from '@tarojs/components'
import { Card, CardContent } from '@/components/ui/card'
import Taro from '@tarojs/taro'
import { Users, GraduationCap, FileText, List } from 'lucide-react-taro'

export default function HomePage() {
  const handleNavigate = (url: string) => {
    Taro.navigateTo({ url })
  }

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      <View className="mb-6">
        <Text className="block text-2xl font-bold text-gray-900">欢迎使用成绩管理系统</Text>
        <Text className="block text-sm text-gray-500 mt-1">智能管理，轻松录入</Text>
      </View>

      <View className="grid grid-cols-1 gap-4">
        <Card
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => handleNavigate('/pages/students/index')}
        >
          <CardContent className="p-4 flex items-center">
            <View className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
              <Users size={24} color="#3b82f6" />
            </View>
            <View className="flex-1">
              <Text className="block text-lg font-semibold text-gray-900">学生信息管理</Text>
              <Text className="block text-sm text-gray-500">上传学生名单，管理学生信息</Text>
            </View>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => handleNavigate('/pages/grade-input/index')}
        >
          <CardContent className="p-4 flex items-center">
            <View className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mr-4">
              <GraduationCap size={24} color="#22c55e" />
            </View>
            <View className="flex-1">
              <Text className="block text-lg font-semibold text-gray-900">成绩录入</Text>
              <Text className="block text-sm text-gray-500">语音录入或手动输入成绩</Text>
            </View>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => handleNavigate('/pages/grade-list/index')}
        >
          <CardContent className="p-4 flex items-center">
            <View className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mr-4">
              <FileText size={24} color="#a855f7" />
            </View>
            <View className="flex-1">
              <Text className="block text-lg font-semibold text-gray-900">成绩导出</Text>
              <Text className="block text-sm text-gray-500">查看并导出成绩统计报表</Text>
            </View>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => handleNavigate('/pages/grade-list/index')}
        >
          <CardContent className="p-4 flex items-center">
            <View className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mr-4">
              <List size={24} color="#f97316" />
            </View>
            <View className="flex-1">
              <Text className="block text-lg font-semibold text-gray-900">成绩列表</Text>
              <Text className="block text-sm text-gray-500">查看、编辑、删除成绩记录</Text>
            </View>
          </CardContent>
        </Card>
      </View>
    </View>
  )
}
