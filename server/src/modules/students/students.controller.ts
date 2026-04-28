import { Controller, Get, Post, UseInterceptors, UploadedFile, HttpCode, Headers, Inject, Res } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { Response } from 'express'
import { StudentsService } from './students.service'
import { AuthService } from '../auth/auth.service'

@Controller('students')
export class StudentsController {
  constructor(
    private readonly studentsService: StudentsService,
    private readonly authService: AuthService
  ) {}

  @Post('upload')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('file'))
  async upload(@UploadedFile() file: Express.Multer.File, @Headers('authorization') authHeader: string) {
    try {
      const token = authHeader?.replace('Bearer ', '')
      const { userId } = await this.authService.verifyToken(token)

      const { read } = require('xlsx')
      const workbook = read(file.buffer, { type: 'buffer' })
      const sheet = workbook.Sheets[workbook.SheetNames[0]]
      const jsonData = read.utils.sheet_to_json(sheet)

      const students = jsonData.map((row: any) => ({
        name: row['姓名'] || row['name'],
        student_no: String(row['学号'] || row['student_no'])
      })).filter(s => s.name && s.student_no)

      const result = await this.studentsService.uploadStudents(userId, students)
      return { code: 200, msg: 'success', data: result }
    } catch (error) {
      return { code: 400, msg: error.message || '上传失败', data: null }
    }
  }

  @Get()
  @HttpCode(200)
  async getAll(@Headers('authorization') authHeader: string) {
    try {
      const token = authHeader?.replace('Bearer ', '')
      const { userId } = await this.authService.verifyToken(token)

      const students = await this.studentsService.getStudents(userId)
      return { code: 200, msg: 'success', data: students }
    } catch (error) {
      return { code: 400, msg: error.message || '查询失败', data: null }
    }
  }

  @Get('template')
  @HttpCode(200)
  async downloadTemplate(@Res() res: Response) {
    try {
      const { utils, write } = require('xlsx')

      // 创建模板数据
      const templateData = [
        {
          '姓名': '张三',
          '学号': '001'
        },
        {
          '姓名': '李四',
          '学号': '002'
        },
        {
          '姓名': '王五',
          '学号': '003'
        }
      ]

      // 创建工作簿
      const worksheet = utils.json_to_sheet(templateData)
      const workbook = utils.book_new()
      utils.book_append_sheet(workbook, worksheet, '学生名单')

      // 写入 buffer
      const buffer = write(workbook, { type: 'buffer', bookType: 'xlsx' })

      // 设置响应头
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      res.setHeader('Content-Disposition', 'attachment; filename=student_template.xlsx')

      // 发送文件
      res.send(buffer)
    } catch (error) {
      console.error('生成模板失败', error)
      res.status(500).json({ code: 500, msg: '生成模板失败' })
    }
  }
}
