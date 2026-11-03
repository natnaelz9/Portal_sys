import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Prisma, Role } from '@prisma/client';
import { Response } from 'express';
import { unlink } from 'fs/promises';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser, EMPLOYEE_VIEW_ROLES, Roles } from '../auth/roles';
import { RolesGuard } from '../auth/roles.guard';
import { employeeFileStorage, storedPath } from '../common/uploads';
import { PrismaService } from '../prisma/prisma.service';

const employeeInclude = {
  department: true,
  user: { select: { email: true, role: true, isActive: true } },
  documents: { orderBy: { createdAt: 'desc' as const }, include: { uploadedBy: { select: { fullName: true } } } },
  attendance: { orderBy: { date: 'desc' as const }, take: 30 },
  leaves: true,
  shifts: true,
  assignments: true,
  evaluations: true,
};

@UseGuards(JwtAuthGuard)
@Controller()
export class HrController {
  constructor(private readonly prisma: PrismaService) {}

  private assertCanView(user: AuthUser, employee: { userId: string | null }) {
    if (EMPLOYEE_VIEW_ROLES.includes(user.role) || employee.userId === user.id) return;
    throw new ForbiddenException('You cannot view this employee profile');
  }


  @Get('departments')
  departments() {
    return this.prisma.department.findMany({ include: { _count: { select: { employees: true } } } });
  }

  @Post('departments')
  createDept(@Body() body: Prisma.DepartmentCreateInput) {
    return this.prisma.department.create({ data: body });
  }

  @Get('employees')
  employees() {
    return this.prisma.employee.findMany({
      include: { department: true, user: { select: { email: true, role: true } } },
      orderBy: { fullName: 'asc' },
    });
  }

  @Get('employees/:id')
  async employee(@Param('id') id: string, @Req() req: { user: AuthUser }) {
    const employee = await this.prisma.employee.findUniqueOrThrow({
      where: { id },
      include: employeeInclude,
    });
    this.assertCanView(req.user, employee);
    return employee;
  }

  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.HR)
  @Patch('employees/:id/profile')
  async updateProfile(
    @Param('id') id: string,
    @Body()
    body: {
      phone?: string;
      address?: string;
      dateOfBirth?: string;
      nationalId?: string;
      emergencyContact?: string;
      emergencyPhone?: string;
      notes?: string;
      position?: string;
    },
  ) {
    return this.prisma.employee.update({
      where: { id },
      data: {
        phone: body.phone,
        address: body.address,
        dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : undefined,
        nationalId: body.nationalId,
        emergencyContact: body.emergencyContact,
        emergencyPhone: body.emergencyPhone,
        notes: body.notes,
        position: body.position,
      },
      include: employeeInclude,
    });
  }

  @Get('employees/:id/photo')
  async photo(@Param('id') id: string, @Req() req: { user: AuthUser }, @Res() res: Response) {
    const employee = await this.prisma.employee.findUniqueOrThrow({ where: { id } });
    this.assertCanView(req.user, employee);
    if (!employee.photoStoredName) throw new NotFoundException('No profile photo');
    res.setHeader('Content-Type', employee.photoMimeType || 'image/jpeg');
    return res.sendFile(storedPath(employee.photoStoredName));
  }

  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.HR)
  @UseInterceptors(FileInterceptor('file', { storage: employeeFileStorage, limits: { fileSize: 8 * 1024 * 1024 } }))
  @Post('employees/:id/photo')
  async uploadPhoto(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new NotFoundException('Choose a photo file');
    const employee = await this.prisma.employee.findUniqueOrThrow({ where: { id } });
    if (employee.photoStoredName) {
      await unlink(storedPath(employee.photoStoredName)).catch(() => undefined);
    }
    return this.prisma.employee.update({
      where: { id },
      data: { photoStoredName: file.filename, photoMimeType: file.mimetype },
      include: employeeInclude,
    });
  }

  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.HR)
  @UseInterceptors(FileInterceptor('file', { storage: employeeFileStorage, limits: { fileSize: 12 * 1024 * 1024 } }))
  @Post('employees/:id/documents')
  async uploadDocument(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { title?: string; category?: string },
    @Req() req: { user: AuthUser },
  ) {
    if (!file) throw new NotFoundException('Choose a document file');
    await this.prisma.employee.findUniqueOrThrow({ where: { id } });
    return this.prisma.employeeDocument.create({
      data: {
        employeeId: id,
        title: body.title || file.originalname,
        category: body.category || 'OTHER',
        fileName: file.originalname,
        storedName: file.filename,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        uploadedById: req.user.id,
      },
      include: { uploadedBy: { select: { fullName: true } } },
    });
  }

  @Get('employees/:id/documents/:docId/file')
  async documentFile(
    @Param('id') id: string,
    @Param('docId') docId: string,
    @Req() req: { user: AuthUser },
    @Res() res: Response,
  ) {
    const employee = await this.prisma.employee.findUniqueOrThrow({ where: { id } });
    this.assertCanView(req.user, employee);
    const doc = await this.prisma.employeeDocument.findFirstOrThrow({
      where: { id: docId, employeeId: id },
    });
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${doc.fileName}"`);
    return res.sendFile(storedPath(doc.storedName));
  }

  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.HR)
  @Delete('employees/:id/documents/:docId')
  async deleteDocument(@Param('id') id: string, @Param('docId') docId: string) {
    const doc = await this.prisma.employeeDocument.findFirstOrThrow({
      where: { id: docId, employeeId: id },
    });
    await unlink(storedPath(doc.storedName)).catch(() => undefined);
    await this.prisma.employeeDocument.delete({ where: { id: docId } });
    return { ok: true };
  }

  @Post('employees')
  createEmployee(@Body() body: Prisma.EmployeeUncheckedCreateInput) {
    return this.prisma.employee.create({
      data: { ...body, hireDate: new Date(body.hireDate) },
    });
  }

  @Patch('employees/:id')
  updateEmployee(@Param('id') id: string, @Body() body: Prisma.EmployeeUncheckedUpdateInput) {
    return this.prisma.employee.update({ where: { id }, data: body });
  }

  @Post('attendance')
  attendance(@Body() body: Prisma.AttendanceUncheckedCreateInput) {
    return this.prisma.attendance.upsert({
      where: {
        employeeId_date: {
          employeeId: String(body.employeeId),
          date: new Date(body.date),
        },
      },
      create: {
        ...body,
        date: new Date(body.date),
        checkIn: body.checkIn ? new Date(body.checkIn) : undefined,
        checkOut: body.checkOut ? new Date(body.checkOut) : undefined,
      },
      update: {
        checkIn: body.checkIn ? new Date(body.checkIn) : undefined,
        checkOut: body.checkOut ? new Date(body.checkOut) : undefined,
        status: body.status,
      },
    });
  }

  @Post('leaves')
  leave(@Body() body: Prisma.LeaveUncheckedCreateInput) {
    return this.prisma.leave.create({
      data: { ...body, startDate: new Date(body.startDate), endDate: new Date(body.endDate) },
    });
  }

  @Post('leaves/:id/approve')
  approveLeave(@Param('id') id: string) {
    return this.prisma.leave.update({ where: { id }, data: { status: 'APPROVED' } });
  }

  @Post('shifts')
  shift(@Body() body: Prisma.ShiftUncheckedCreateInput) {
    return this.prisma.shift.create({ data: { ...body, date: new Date(body.date) } });
  }

  @Post('assignments')
  assignment(@Body() body: Prisma.AssignmentUncheckedCreateInput) {
    return this.prisma.assignment.create({
      data: { ...body, dueDate: body.dueDate ? new Date(body.dueDate) : undefined },
    });
  }

  @Post('evaluations')
  evaluation(@Body() body: Prisma.PerformanceEvalUncheckedCreateInput) {
    return this.prisma.performanceEval.create({ data: body });
  }

  @Get('attendance')
  attendanceList() {
    return this.prisma.attendance.findMany({
      include: { employee: true },
      orderBy: { date: 'desc' },
      take: 100,
    });
  }

  @Get('leaves')
  leaves() {
    return this.prisma.leave.findMany({
      include: { employee: true },
      orderBy: { startDate: 'desc' },
    });
  }

  @Get('shifts')
  shifts() {
    return this.prisma.shift.findMany({
      include: { employee: true },
      orderBy: { date: 'desc' },
    });
  }

  @Get('assignments')
  assignments() {
    return this.prisma.assignment.findMany({
      include: { employee: true },
      orderBy: { dueDate: 'asc' },
    });
  }

  @Get('evaluations')
  evaluations() {
    return this.prisma.performanceEval.findMany({
      include: { employee: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Get('payroll')
  async payroll() {
    const employees = await this.prisma.employee.findMany({ include: { department: true } });
    return employees.map((e) => {
      const gross = Number(e.salary);
      const tax = gross * 0.15;
      return {
        employeeId: e.id,
        employeeNo: e.employeeNo,
        fullName: e.fullName,
        department: e.department.name,
        position: e.position,
        gross,
        tax,
        net: gross - tax,
        currency: 'ETB',
      };
    });
  }

  @Get('activity-logs')
  logs() {
    return this.prisma.activityLog.findMany({
      include: { user: { select: { fullName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
