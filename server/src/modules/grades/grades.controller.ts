import { Controller, Get, Post, Put, Delete, Headers, HttpCode, Res, Body, Param, Query } from '@nestjs/common'
import { Response } from 'express'
import { GradesService } from './grades.service'
import { AuthService } from '../auth/auth.service'

@Controller('grades')
export class GradesController {
  constructor(
    private readonly gradesService: GradesService,
    private readonly authService: AuthService
  ) {}

  private async getUserId(authHeader: string): Promise<string> {
    const token = authHeader?.replace('Bearer ', '')
    const payload = await this.authService.verifyToken(token)
    return payload.userId
  }

  @Get()
  @HttpCode(200)
  async getAll(@Headers('authorization') authHeader: string, @Query('class_id') classId?: string) {
    try {
      const userId = await this.getUserId(authHeader)
      const grades = await this.gradesService.getGrades(userId, classId)
      return { code: 200, msg: 'success', data: grades }
    } catch (error) {
      return { code: 400, msg: error.message || '查询失败', data: null }
    }
  }

  @Get('recent')
  @HttpCode(200)
  async getRecent(@Headers('authorization') authHeader: string) {
    try {
      const userId = await this.getUserId(authHeader)
      const grades = await this.gradesService.getRecentGrades(userId, 10)
      return { code: 200, msg: 'success', data: grades }
    } catch (error) {
      return { code: 400, msg: error.message || '查询失败', data: null }
    }
  }

  @Get('student/:studentId')
  @HttpCode(200)
  async getByStudent(@Param('studentId') studentId: string, @Headers('authorization') authHeader: string) {
    try {
      const userId = await this.getUserId(authHeader)
      const grades = await this.gradesService.getGradesByStudent(userId, studentId)
      return { code: 200, msg: 'success', data: grades }
    } catch (error) {
      return { code: 400, msg: error.message || '查询失败', data: null }
    }
  }

  @Get('export')
  @HttpCode(200)
  async export(@Headers('authorization') authHeader: string, @Query('class_id') classId: string, @Res() res: Response) {
    try {
      const userId = await this.getUserId(authHeader)
      const buffer = await this.gradesService.exportGrades(userId, classId)

      const filename = classId ? `grades_class_${classId}.xlsx` : 'grades.xlsx'
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      res.setHeader('Content-Disposition', `attachment; filename=${filename}`)
      res.send(buffer)
    } catch (error) {
      res.status(400).json({ code: 400, msg: error.message || '导出失败', data: null })
    }
  }

  @Post('text-input')
  @HttpCode(200)
  async textInput(@Headers('authorization') authHeader: string, @Body() body: { text: string; class_id?: string }, @Res() res: Response) {
    try {
      const userId = await this.getUserId(authHeader)
      const result = await this.gradesService.parseGradeText(userId, body.text, body.class_id)
      res.json({ code: 200, msg: 'success', data: result })
    } catch (error) {
      res.json({ code: 400, msg: error.message || '录入失败', data: null })
    }
  }

  @Delete(':id')
  @HttpCode(200)
  async delete(@Param('id') id: string, @Headers('authorization') authHeader: string) {
    try {
      const userId = await this.getUserId(authHeader)
      await this.gradesService.deleteGrade(userId, id)
      return { code: 200, msg: 'success', data: null }
    } catch (error) {
      return { code: 400, msg: error.message || '删除失败', data: null }
    }
  }
}
