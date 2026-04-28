import { Controller, Get, Post, Headers, HttpCode, Res, Body } from '@nestjs/common'
import { Response } from 'express'
import { GradesService } from './grades.service'
import { AuthService } from '../auth/auth.service'

@Controller('grades')
export class GradesController {
  constructor(
    private readonly gradesService: GradesService,
    private readonly authService: AuthService
  ) {}

  @Get()
  @HttpCode(200)
  async getAll(@Headers('authorization') authHeader: string) {
    try {
      const token = authHeader?.replace('Bearer ', '')
      const { userId } = await this.authService.verifyToken(token)
      const grades = await this.gradesService.getGrades(userId)
      return { code: 200, msg: 'success', data: grades }
    } catch (error) {
      return { code: 400, msg: error.message || '查询失败', data: null }
    }
  }

  @Get('recent')
  @HttpCode(200)
  async getRecent(@Headers('authorization') authHeader: string) {
    try {
      const token = authHeader?.replace('Bearer ', '')
      const { userId } = await this.authService.verifyToken(token)
      const grades = await this.gradesService.getRecentGrades(userId, 10)
      return { code: 200, msg: 'success', data: grades }
    } catch (error) {
      return { code: 400, msg: error.message || '查询失败', data: null }
    }
  }

  @Get('export')
  @HttpCode(200)
  async export(@Headers('authorization') authHeader: string, @Res() res: Response) {
    try {
      const token = authHeader?.replace('Bearer ', '')
      const { userId } = await this.authService.verifyToken(token)
      const buffer = await this.gradesService.exportGrades(userId)

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      res.setHeader('Content-Disposition', 'attachment; filename=grades.xlsx')
      res.send(buffer)
    } catch (error) {
      res.status(400).json({ code: 400, msg: error.message || '导出失败', data: null })
    }
  }

  @Post('text-input')
  @HttpCode(200)
  async textInput(@Headers('authorization') authHeader: string, @Res() res: Response, @Body() body: { text: string }) {
    try {
      const token = authHeader?.replace('Bearer ', '')
      const { userId } = await this.authService.verifyToken(token)
      const result = await this.gradesService.parseGradeText(userId, body.text)
      res.json({ code: 200, msg: 'success', data: result })
    } catch (error) {
      res.json({ code: 400, msg: error.message || '录入失败', data: null })
    }
  }
}
