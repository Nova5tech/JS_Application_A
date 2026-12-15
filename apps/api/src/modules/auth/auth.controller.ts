import {
  Controller,
  Post,
  Get,
  Put,
  Patch,
  Body,
  Param,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus
} from '@nestjs/common';
import { Request } from 'express';
import { AuthService } from './auth.service';
import {
  LoginRequestDto,
  CreateUserDto,
  UpdateUserStatusDto,
  ResetUserPasswordDto,
  UpdateRolePermissionsDto,
  CreateRoleDto
} from './dto/login.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserProfileDto, AuthResponseDto, RoleName } from '@quarrybooks/shared';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('users')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.SUPER_ADMIN)
  async getUsers() {
    return this.authService.getAllUsers();
  }

  @Post('users')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.SUPER_ADMIN)
  async createUser(
    @Body() dto: CreateUserDto,
    @CurrentUser() actor: UserProfileDto
  ) {
    return this.authService.createUser(dto, actor.id);
  }

  @Patch('users/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.SUPER_ADMIN)
  async updateUserStatus(
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser() actor: UserProfileDto
  ) {
    return this.authService.updateUserStatus(id, dto.isActive, actor.id);
  }

  @Patch('users/:id/unlock')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.SUPER_ADMIN)
  async resetUserLockout(
    @Param('id') id: string,
    @CurrentUser() actor: UserProfileDto
  ) {
    return this.authService.resetUserLockout(id, actor.id);
  }

  @Patch('users/:id/password')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.SUPER_ADMIN)
  async resetUserPassword(
    @Param('id') id: string,
    @Body() dto: ResetUserPasswordDto,
    @CurrentUser() actor: UserProfileDto
  ) {
    return this.authService.resetUserPassword(id, dto.newPassword, actor.id);
  }

  @Get('roles')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.SUPER_ADMIN)
  async getRoles() {
    return this.authService.getRoles();
  }

  @Post('roles')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.SUPER_ADMIN)
  async createRole(
    @Body() dto: CreateRoleDto,
    @CurrentUser() actor: UserProfileDto
  ) {
    return this.authService.createCustomRole(dto, actor.id);
  }

  @Put('roles/:roleName')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.SUPER_ADMIN)
  async updateRolePermissions(
    @Param('roleName') roleName: string,
    @Body() dto: UpdateRolePermissionsDto,
    @CurrentUser() actor: UserProfileDto
  ) {
    return this.authService.updateRolePermissions(decodeURIComponent(roleName), dto, actor.id);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() loginDto: LoginRequestDto,
    @Req() req: Request
  ): Promise<AuthResponseDto> {
    const ip = req.ip || req.socket.remoteAddress;
    return this.authService.login(loginDto, ip);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getProfile(@CurrentUser() user: UserProfileDto): Promise<UserProfileDto> {
    const live = await this.authService.validateUserById(user.id);
    return live || user;
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async logout(): Promise<{ message: string }> {
    return { message: 'Logged out successfully' };
  }
}
