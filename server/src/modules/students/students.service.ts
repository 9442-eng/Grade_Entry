import { Injectable } from '@nestjs/common'
import { getSupabaseClient } from '../../storage/database/supabase-client'

@Injectable()
export class StudentsService {
  private readonly client = getSupabaseClient()

  async uploadStudents(userId: string, students: Array<{ name: string; student_no: string }>) {
    const studentRecords = students.map(s => ({
      user_id: userId,
      name: s.name,
      student_no: s.student_no
    }))

    const { data, error } = await this.client
      .from('students')
      .insert(studentRecords)
      .select()

    if (error) {
      throw new Error(`导入失败: ${error.message}`)
    }

    return { count: data.length }
  }

  async getStudents(userId: string) {
    const { data, error } = await this.client
      .from('students')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      throw new Error(`查询失败: ${error.message}`)
    }

    return data || []
  }
}
