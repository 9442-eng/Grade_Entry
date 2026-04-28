import { Controller, Post, Body, HttpCode } from '@nestjs/common'
import { AuthService } from './auth.service'
import { LoginDto } from './dto/login.dto'
import { RegisterDto } from './dto/register.dto'
import { WxLoginDto } from './dto/wx-login.dto'

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(200)
  async login(@Body() body: LoginDto) {
    try {
      const result = await this.authService.login(body.username, body.password)
      return { code: 200, msg: 'success', data: result }
    } catch (error) {
      return { code: 400, msg: error.message || '登录失败', data: null }
    }
  }

  @Post('register')
  @HttpCode(200)
  async register(@Body() body: RegisterDto) {
    try {
      const result = await this.authService.register(body.username, body.password)
      return { code: 200, msg: 'success', data: result }
    } catch (error) {
      return { code: 400, msg: error.message || '注册失败', data: null }
    }
  }

  @Post('wx-login')
  @HttpCode(200)
  async wxLogin(@Body() body: WxLoginDto) {
    try {
      const result = await this.authService.wxLogin(body.code)
      return { code: 200, msg: 'success', data: result }
    } catch (error) {
      return { code: 400, msg: error.message || '微信登录失败', data: null }
    }
  }
}
