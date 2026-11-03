import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { IsEmail, IsString, MinLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { AuthUser } from './roles';

class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  @Post('login')
  login(@Body() body: LoginDto) {
    return this.auth.login(body.email, body.password);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@Req() req: { user: AuthUser }) {
    return {
      ...req.user,
      role: req.user.role === 'STAFF' ? 'AUDITOR' : req.user.role,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  async profile(@Req() req: { user: AuthUser }) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        employee: true,
      },
    });
    if (!user.employee) return { user, employee: null };
    const employee = await this.prisma.employee.findUniqueOrThrow({
      where: { id: user.employee.id },
      include: {
        department: true,
        user: { select: { email: true, role: true, isActive: true } },
        documents: { orderBy: { createdAt: 'desc' }, include: { uploadedBy: { select: { fullName: true } } } },
        evaluations: { orderBy: { createdAt: 'desc' } },
        leaves: { orderBy: { startDate: 'desc' }, take: 10 },
        assignments: { orderBy: { dueDate: 'asc' }, take: 10 },
      },
    });
    return { user, employee };
  }
}
