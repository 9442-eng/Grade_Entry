import { useState } from 'react'
import { View, Text } from '@tarojs/components'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import Taro from '@tarojs/taro'
import { Network } from '@/network'
import { GraduationCap, User } from 'lucide-react-taro'

interface LoginFormData {
  username: string
  password: string
}

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false)
  const [formData, setFormData] = useState<LoginFormData>({
    username: '',
    password: ''
  })
  const [loading, setLoading] = useState(false)
  const isMiniApp: boolean = Taro.getEnv() === Taro.ENV_TYPE.WEAPP || Taro.getEnv() === Taro.ENV_TYPE.TT

  const handleWxLogin = async () => {
    if (!isMiniApp) {
      Taro.showToast({ title: '微信登录仅在小程序中可用', icon: 'none' })
      return
    }

    try {
      setLoading(true)
      const { code } = await Taro.login()

      const res = await Network.request({
        url: '/api/auth/wx-login',
        method: 'POST',
        data: { code }
      })

      if (res.data.code === 200) {
        Taro.setStorageSync('token', res.data.data.token)
        Taro.setStorageSync('userInfo', res.data.data.userInfo)
        Taro.showToast({ title: '登录成功', icon: 'success' })
        setTimeout(() => {
          Taro.redirectTo({ url: '/pages/home/index' })
        }, 1500)
      } else {
        Taro.showToast({ title: res.data.msg || '登录失败', icon: 'none' })
      }
    } catch (error) {
      console.error('微信登录失败', error)
      Taro.showToast({ title: '登录失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!formData.username || !formData.password) {
      Taro.showToast({ title: '请输入用户名和密码', icon: 'none' })
      return
    }

    try {
      setLoading(true)
      const url = isRegister ? '/api/auth/register' : '/api/auth/login'

      const res = await Network.request({
        url,
        method: 'POST',
        data: formData
      })

      if (res.data.code === 200) {
        Taro.setStorageSync('token', res.data.data.token)
        Taro.setStorageSync('userInfo', res.data.data.userInfo)
        Taro.showToast({ title: isRegister ? '注册成功' : '登录成功', icon: 'success' })
        setTimeout(() => {
          Taro.redirectTo({ url: '/pages/home/index' })
        }, 1500)
      } else {
        Taro.showToast({ title: res.data.msg || '操作失败', icon: 'none' })
      }
    } catch (error) {
      console.error('操作失败', error)
      Taro.showToast({ title: '操作失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      <View className="flex flex-col items-center pt-16 pb-8">
        <View className="w-20 h-20 bg-blue-500 rounded-full flex items-center justify-center mb-4">
          <GraduationCap size={40} color="#ffffff" />
        </View>
        <Text className="block text-2xl font-bold text-gray-900 mb-2">成绩管理系统</Text>
        <Text className="block text-sm text-gray-500">智能管理，轻松录入</Text>
      </View>

      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle className="text-xl">
            {isRegister ? '账号注册' : '账号登录'}
          </CardTitle>
          <CardDescription>
            {isRegister ? '创建新账号开始使用' : '使用账号密码登录'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <View>
            <Text className="block text-sm font-medium text-gray-700 mb-2">用户名</Text>
            <View className="bg-gray-50 rounded-lg px-4 py-3">
              <Input
                className="w-full bg-transparent"
                placeholder="请输入用户名"
                value={formData.username}
                onInput={(e) => setFormData({ ...formData, username: e.detail.value })}
              />
            </View>
          </View>

          <View>
            <Text className="block text-sm font-medium text-gray-700 mb-2">密码</Text>
            <View className="bg-gray-50 rounded-lg px-4 py-3">
              <Input
                className="w-full bg-transparent"
                password
                placeholder="请输入密码"
                value={formData.password}
                onInput={(e) => setFormData({ ...formData, password: e.detail.value })}
              />
            </View>
          </View>

          <Button
            className="w-full bg-blue-500 hover:bg-blue-600"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? '处理中...' : (isRegister ? '注册' : '登录')}
          </Button>

          <View className="flex justify-center">
            <Text
              className="block text-sm text-blue-500"
              onClick={() => setIsRegister(!isRegister)}
            >
              {isRegister ? '已有账号？去登录' : '没有账号？去注册'}
            </Text>
          </View>
        </CardContent>
      </Card>

      {isMiniApp && (
        <Card className="w-full max-w-md mx-auto mt-6">
          <CardContent className="pt-6">
            <View className="flex items-center justify-center">
              <Button
                variant="outline"
                className="flex-1"
                onClick={handleWxLogin}
                disabled={loading}
              >
                <User size={20} className="mr-2" color="#07c160" />
                <Text>微信一键登录</Text>
              </Button>
            </View>
          </CardContent>
        </Card>
      )}
    </View>
  )
}
