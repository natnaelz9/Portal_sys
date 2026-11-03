import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { IsBoolean, IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles';
import { RolesGuard } from '../auth/roles.guard';
import { PrismaService } from '../prisma/prisma.service';

const PORTAL_ROLES: Role[] = [
  Role.ADMIN,
  Role.MANAGER,
  Role.PROCUREMENT,
  Role.WAREHOUSE,
  Role.QUALITY,
  Role.EXPORT,
  Role.FINANCE,
  Role.HR,
  Role.AUDITOR,
];

class CreateUserDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(2)
  fullName!: string;

  @IsEnum(Role)
  role!: Role;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  createEmployee?: boolean;

  @IsOptional()
  @IsString()
  employeeNo?: string;

  @IsOptional()
  @IsString()
  position?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  departmentId?: string;

  @IsOptional()
  salary?: number;

  @IsOptional()
  @IsString()
  hireDate?: string;
}

class UpdateUserDto {
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

class PasswordDto {
  @IsString()
  @MinLength(8)
  password!: string;
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('users')
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        createdAt: true,
        employee: { select: { id: true, employeeNo: true, position: true } },
      },
      orderBy: { fullName: 'asc' },
    });
  }

  @Post()
  async create(@Body() body: CreateUserDto) {
    if (!PORTAL_ROLES.includes(body.role)) {
      throw new BadRequestException('Choose a portal role from the company document');
    }
    const exists = await this.prisma.user.findUnique({ where: { email: body.email.toLowerCase() } });
    if (exists) throw new BadRequestException('A user with this email already exists');
    const password = await bcrypt.hash(body.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: body.email.toLowerCase(),
        fullName: body.fullName,
        role: body.role,
        password,
        isActive: body.isActive ?? true,
      },
    });

    if (body.createEmployee) {
      if (!body.departmentId || !body.position || !body.employeeNo || !body.hireDate) {
        throw new BadRequestException('Employee number, position, department, and hire date are required');
      }
      await this.prisma.employee.create({
        data: {
          employeeNo: body.employeeNo,
          fullName: body.fullName,
          email: body.email.toLowerCase(),
          phone: body.phone,
          position: body.position,
          hireDate: new Date(body.hireDate),
          salary: Number(body.salary || 0),
          departmentId: body.departmentId,
          userId: user.id,
        },
      });
    }

    return this.prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        createdAt: true,
        employee: { select: { id: true, employeeNo: true, position: true } },
      },
    });
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateUserDto) {
    if (body.role && !PORTAL_ROLES.includes(body.role)) {
      throw new BadRequestException('Choose a portal role from the company document');
    }
    return this.prisma.user.update({
      where: { id },
      data: {
        fullName: body.fullName,
        role: body.role,
        isActive: body.isActive,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        createdAt: true,
        employee: { select: { id: true, employeeNo: true, position: true } },
      },
    });
  }

  @Patch(':id/password')
  async setPassword(@Param('id') id: string, @Body() body: PasswordDto) {
    const password = await bcrypt.hash(body.password, 10);
    await this.prisma.user.update({ where: { id }, data: { password } });
    return { ok: true };
  }
}
