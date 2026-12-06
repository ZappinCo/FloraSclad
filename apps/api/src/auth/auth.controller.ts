import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { ZodValidationPipe } from '../common/zod.pipe';
import { JwtAuthGuard } from './jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';
import { LoginSchema, RegisterSchema } from '@flora/shared';
import type { LoginDto, RegisterDto, UserPublic } from '@flora/shared';


@Controller('auth')
export class AuthController {
    @Get('bootstrap-status')
    bootstrapStatus() {
        return this.auth.getBootstrapStatus();
    }

    constructor(private auth: AuthService) { }

    @Post('register')
    register(@Body(new ZodValidationPipe(RegisterSchema)) body: RegisterDto) {
        return this.auth.register(body);
    }

    @Post('login')
    login(@Body(new ZodValidationPipe(LoginSchema)) body: LoginDto) {
        return this.auth.login(body);
    }

    @UseGuards(JwtAuthGuard)
    @Get('me')
    me(@CurrentUser() user: UserPublic) {
        return user;
    }
}