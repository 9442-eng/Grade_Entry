import { useState, useEffect } from 'react'
import { View, Text } from '@tarojs/components'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import Taro from '@tarojs/taro'
import { Network } from '@/network'
import { Mic, MicOff, Users } from 'lucide-react-taro'

const isMiniApp: boolean = Taro.getEnv() === Taro.ENV_TYPE.WEAPP || Taro.getEnv() === Taro.ENV_TYPE.TT

interface Student {
  id: string
  name: string
  student_no: string
}

interface Class {
  id: string
  name: string
}

export default function GradeInputPage() {
  const [results, setResults] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [textInput, setInput] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [recorderManager, setRecorderManager] = useState<Taro.RecorderManager | null>(null)
  
  // 班级相关状态
  const [classes, setClasses] = useState<Class[]>([])
  const [selectedClassId, setSelectedClassId] = useState<string>('')
  const [classStudents, setClassStudents] = useState<Student[]>([])
  
  // 识别结果相关状态
  const [recognizedName, setRecognizedName] = useState<string>('')
  const [matchedStudent, setMatchedStudent] = useState<Student | null>(null)
  const [showMatchResult, setShowMatchResult] = useState(false)

  useEffect(() => {
    fetchClasses()
    fetchRecentGrades()
    initRecorder()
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

  const fetchClassStudents = async (classId: string) => {
    if (!classId) {
      setClassStudents([])
      return
    }
    try {
      const token = Taro.getStorageSync('token')
      const res = await Network.request({
        url: `/api/students/class/${classId}/names`,
        header: { Authorization: `Bearer ${token}` }
      })
      if (res.data.code === 200) {
        setClassStudents(res.data.data?.students || [])
      }
    } catch (error) {
      console.error('获取班级学生列表失败', error)
    }
  }

  const handleClassChange = (value: string) => {
    setSelectedClassId(value)
    setClassStudents([])
    setRecognizedName('')
    setMatchedStudent(null)
    setShowMatchResult(false)
    if (value) {
      fetchClassStudents(value)
    }
  }

  // 姓名匹配函数
  const matchStudentName = (recognizedText: string): { matched: Student | null; alternatives: Student[] } => {
    if (!classStudents.length) {
      return { matched: null, alternatives: [] }
    }
    
    // 尝试提取姓名
    const namePattern = /([\u4e00-\u9fa5]{2,4})/
    const matchResult = recognizedText.match(namePattern)
    
    if (!matchResult) {
      return { matched: null, alternatives: [] }
    }
    
    const extractedName = matchResult[1]
    
    // 精确匹配
    const exactMatch = classStudents.find(s => s.name === extractedName)
    if (exactMatch) {
      return { matched: exactMatch, alternatives: [] }
    }
    
    // 模糊匹配（包含关系）
    const fuzzyMatches = classStudents.filter(s => 
      s.name.includes(extractedName) || extractedName.includes(s.name)
    )
    
    if (fuzzyMatches.length === 1) {
      return { matched: fuzzyMatches[0], alternatives: [] }
    }
    
    // 返回相似度最高的几个
    const alternatives = classStudents
      .filter(s => {
        const similarity = calculateSimilarity(s.name, extractedName)
        return similarity > 0.3
      })
      .sort((a, b) => calculateSimilarity(b.name, extractedName) - calculateSimilarity(a.name, extractedName))
      .slice(0, 3)
    
    return { matched: alternatives[0] || null, alternatives }
  }

  // 计算字符串相似度
  const calculateSimilarity = (str1: string, str2: string): number => {
    const len1 = str1.length
    const len2 = str2.length
    if (len1 === 0 || len2 === 0) return 0
    
    // 计算编辑距离
    const matrix: number[][] = []
    for (let i = 0; i <= len1; i++) {
      matrix[i] = [i]
    }
    for (let j = 0; j <= len2; j++) {
      matrix[0][j] = j
    }
    
    for (let i = 1; i <= len1; i++) {
      for (let j = 1; j <= len2; j++) {
        const cost = str1[i-1] === str2[j-1] ? 0 : 1
        matrix[i][j] = Math.min(
          matrix[i-1][j] + 1,
          matrix[i][j-1] + 1,
          matrix[i-1][j-1] + cost
        )
      }
    }
    
    const distance = matrix[len1][len2]
    return 1 - distance / Math.max(len1, len2)
  }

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

    if (!selectedClassId) {
      Taro.showToast({ title: '请先选择班级', icon: 'none' })
      return
    }

    if (!recorderManager) {
      Taro.showToast({ title: '录音器初始化失败', icon: 'none' })
      return
    }

    // 重置匹配状态
    setRecognizedName('')
    setMatchedStudent(null)
    setShowMatchResult(false)

    recorderManager.start({
      format: 'wav',
      sampleRate: 16000,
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
      const fileSystemManager = Taro.getFileSystemManager()
      const arrayBuffer = fileSystemManager.readFileSync(filePath) as ArrayBuffer
      const wavData = new Uint8Array(arrayBuffer)
      const base64 = Taro.arrayBufferToBase64(wavData.buffer as ArrayBuffer)

      const token = Taro.getStorageSync('token')
      if (!token) {
        throw new Error('未登录，请先登录')
      }

      const res = await Network.request({
        url: '/api/asr/recognize',
        method: 'POST',
        header: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        data: { audioData: base64 }
      })

      if (res.data.code === 200 && res.data.data.text) {
        const recognizedText = res.data.data.text
        console.log('识别结果:', recognizedText)

        // 在已选班级中匹配学生
        const { matched, alternatives } = matchStudentName(recognizedText)
        
        setRecognizedName(recognizedText)
        setShowMatchResult(true)
        
        if (matched) {
          setMatchedStudent(matched)
          Taro.showToast({ title: `识别到：${matched.name}`, icon: 'success' })
        } else if (alternatives.length > 0) {
          setMatchedStudent(alternatives[0])
          Taro.showToast({ title: '未找到匹配学生，请手动选择', icon: 'none' })
        } else {
          setMatchedStudent(null)
          Taro.showToast({ title: '未在班级中找到该学生', icon: 'none' })
        }
        
        // 将识别结果填充到输入框
        setInput(recognizedText)
      } else {
        Taro.showToast({ title: res.data.msg || '识别失败', icon: 'none' })
      }
    } catch (error: any) {
      console.error('语音识别失败', error)
      Taro.showToast({ title: error.message || '语音识别失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handleSelectStudent = (student: Student) => {
    setMatchedStudent(student)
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

    if (!selectedClassId) {
      Taro.showToast({ title: '请先选择班级', icon: 'none' })
      return
    }

    // 如果有匹配的学生，提示确认
    if (matchedStudent) {
      const confirmed = await Taro.showModal({
        title: '确认学生',
        content: `是否为学生「${matchedStudent.name}」录入成绩？`,
        confirmText: '确认',
        cancelText: '取消'
      })
      
      if (!confirmed.confirm) {
        return
      }
    }

    setLoading(true)
    try {
      const token = Taro.getStorageSync('token')
      const res = await Network.request({
        url: '/api/grades/text-input',
        method: 'POST',
        header: { Authorization: `Bearer ${token}` },
        data: { text: textInput, class_id: selectedClassId }
      })

      if (res.data.code === 200) {
        Taro.showToast({ title: '录入成功', icon: 'success' })
        setInput('')
        setRecognizedName('')
        setMatchedStudent(null)
        setShowMatchResult(false)
        fetchRecentGrades()
      } else {
        Taro.showToast({ title: res.data.msg || '录入失败', icon: 'none' })
      }
    } catch (error: any) {
      console.error('录入失败', error)
      Taro.showToast({ title: error.message || '录入失败', icon: 'none' })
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
          {/* 班级选择 */}
          <View className="bg-blue-50 rounded-lg p-4">
            <Text className="block text-sm font-medium text-gray-700 mb-2">
              选择班级
            </Text>
            <Select value={selectedClassId} onValueChange={handleClassChange}>
              <SelectTrigger className="w-full bg-white">
                <SelectValue placeholder="请选择班级" />
              </SelectTrigger>
              <SelectContent>
                {classes.map(cls => (
                  <SelectItem key={cls.id} value={cls.id}>
                    {cls.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedClassId && classStudents.length > 0 && (
              <Text className="block text-xs text-gray-500 mt-2">
                <Users size={12} color="#6B7280" className="inline mr-1" />
                班级学生：{classStudents.map(s => s.name).join('、')}
              </Text>
            )}
          </View>

          {/* 语音录入 */}
          <View className="bg-gray-50 rounded-lg p-4">
            <Text className="block text-sm font-medium text-gray-700 mb-2">
              方式 1：语音录入
            </Text>
            {isMiniApp ? (
              <>
                <Text className="block text-xs text-gray-500 mb-2">
                  点击录音按钮，说出：学生姓名+科目+分数{'\n'}例如：张三数学85分
                </Text>
                {!isRecording ? (
                  <Button
                    className="w-full bg-blue-500 hover:bg-blue-600"
                    onClick={startRecord}
                    disabled={loading || !selectedClassId}
                  >
                    <Mic size={20} color="#ffffff" className="mr-2" />
                    {loading ? '处理中...' : '开始录音'}
                  </Button>
                ) : (
                  <Button
                    className="w-full bg-red-500 hover:bg-red-600"
                    onClick={stopRecord}
                  >
                    <MicOff size={20} color="#ffffff" className="mr-2" />
                    停止录音
                  </Button>
                )}
                
                {/* 识别结果和匹配状态 */}
                {showMatchResult && (
                  <View className="mt-3 p-3 bg-white rounded-lg">
                    <Text className="block text-xs text-gray-500 mb-1">识别内容：</Text>
                    <Text className="block text-sm font-medium text-gray-800 mb-2">{recognizedName}</Text>
                    
                    {matchedStudent ? (
                      <View className="p-2 bg-green-50 rounded border border-green-200">
                        <Text className="block text-xs text-green-600 mb-1">匹配到学生：</Text>
                        <Text className="block text-sm font-bold text-green-700">
                          {matchedStudent.name} ({matchedStudent.student_no})
                        </Text>
                      </View>
                    ) : (
                      <View className="p-2 bg-yellow-50 rounded border border-yellow-200">
                        <Text className="block text-xs text-yellow-600">
                          未在班级中找到匹配学生，请手动选择：
                        </Text>
                        <View className="flex flex-wrap gap-2 mt-2">
                          {classStudents.slice(0, 5).map(s => (
                            <View 
                              key={s.id}
                              className="px-2 py-1 bg-white rounded border text-xs"
                              onClick={() => handleSelectStudent(s)}
                            >
                              {s.name}
                            </View>
                          ))}
                        </View>
                      </View>
                    )}
                  </View>
                )}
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

          {/* 文本录入 */}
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
              onInput={(e) => {
                setInput(e.detail.value)
                setShowMatchResult(false)
                setMatchedStudent(null)
              }}
            />
            {matchedStudent && (
              <View className="mb-3 p-2 bg-green-50 rounded border border-green-200">
                <Text className="block text-xs text-green-600">将为此学生录入成绩：</Text>
                <Text className="block text-sm font-bold text-green-700">
                  {matchedStudent.name} ({matchedStudent.student_no})
                </Text>
              </View>
            )}
            <Button
              className="w-full bg-blue-500 hover:bg-blue-600"
              onClick={handleTextSubmit}
              disabled={loading || !selectedClassId}
            >
              {loading ? '处理中...' : '确认录入'}
            </Button>
          </View>
        </CardContent>
      </Card>

      {/* 最近录入 */}
      {results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">最近录入</CardTitle>
          </CardHeader>
          <CardContent>
            <View className="space-y-2">
              {results.slice(0, 5).map((item, index) => (
                <View key={item.id || index} className="flex justify-between items-center p-3 bg-white rounded-lg">
                  <View>
                    <Text className="block text-sm font-medium">{item.student_name}</Text>
                    <Text className="block text-xs text-gray-500">{item.student_no}</Text>
                  </View>
                  <View className="text-right">
                    <Text className="block text-lg font-bold text-blue-600">{item.subject}</Text>
                    <Text className="block text-xs text-gray-500">{item.score}分</Text>
                  </View>
                </View>
              ))}
            </View>
          </CardContent>
        </Card>
      )}
    </View>
  )
}
