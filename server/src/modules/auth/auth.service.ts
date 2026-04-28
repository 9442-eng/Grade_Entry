import { Injectable } from '@nestjs/common'
import { HttpService } from '@nestjs/axios'
import { ConfigService } from '@nestjs/config'
import { lastValueFrom } from 'rxjs'
import * as bcrypt from 'bcryptjs'
import * as jwt from 'jsonwebtoken'
import { getSupabaseClient } from '../../storage/database/supabase-client'

@Injectable()
export class AuthService {
  private readonly client = getSupabaseClient()

  constructor(
    private httpService: HttpService,
    private configService: ConfigService
  ) {}

  async login(username: string, password: string) {
    const { data: users, error } = await this.client
      .from('users')
      .select('*')
      .eq('username', username)
      .maybeSingle()

    if (error) {
      throw new Error(`查询失败: ${error.message}`)
    }

    if (!users) {
      throw new Error('用户不存在')
    }

    const isPasswordValid = await bcrypt.compare(password, users.password)
    if (!isPasswordValid) {
      throw new Error('密码错误')
    }

    const token = this.generateToken(users.id)

    return {
      token,
      userInfo: {
        id: users.id,
        username: users.username,
        nickname: users.nickname,
        avatar: users.avatar
      }
    }
  }

  async register(username: string, password: string) {
    const { data: existingUser } = await this.client
      .from('users')
      .select('id')
      .eq('username', username)
      .maybeSingle()

    if (existingUser) {
      throw new Error('用户名已存在')
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const { data: newUser, error } = await this.client
      .from('users')
      .insert({
        username,
        password: hashedPassword,
        nickname: username
      })
      .select()
      .single()

    if (error) {
      throw new Error(`注册失败: ${error.message}`)
    }

    const token = this.generateToken(newUser.id)

    return {
      token,
      userInfo: {
        id: newUser.id,
        username: newUser.username,
        nickname: newUser.nickname,
        avatar: newUser.avatar
      }
    }
  }

  async wxLogin(code: string) {
    const appId = this.configService.get<string>('WX_APP_ID')
    const secret = this.configService.get<string>('WX_APP_SECRET')

    const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}&secret=${secret}&js_code=${code}&grant_type=authorization_code`

    const { data } = await lastValueFrom(this.httpService.get(url))

    if (data.errcode) {
      throw new Error(`微信登录失败: ${data.errmsg}`)
    }

    const { openid, session_key } = data

    const { data: existingUser } = await this.client
      .from('users')
      .select('*')
      .eq('wx_openid', openid)
      .maybeSingle()

    let userId: string

    if (existingUser) {
      userId = existingUser.id
    } else {
      const { data: newUser } = await this.client
        .from('users')
        .insert({
          username: `wx_${openid.substring(0, 8)}`,
          password: await bcrypt.hash(openid, 10),
          wx_openid: openid,
          nickname: '微信用户'
        })
        .select()
        .single()

      userId = newUser.id
    }

    const token = this.generateToken(userId)

    const { data: userInfo } = await this.client
      .from('users')
      .select('id, username, nickname, avatar')
      .eq('id', userId)
      .single()

    return {
      token,
      userInfo
    }
  }

  private generateToken(userId: string): string {
    const secret = this.configService.get<string>('JWT_SECRET') || 'your-secret-key'
    return jwt.sign({ userId }, secret, { expiresIn: '30d' })
  }

  async verifyToken(token: string): Promise<any> {
    try {
      const secret = this.configService.get<string>('JWT_SECRET') || 'your-secret-key'
      return jwt.verify(token, secret)
    } catch (error) {
      throw new Error('Token 无效')
    }
  }
}
