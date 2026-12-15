import {
  Controller,
  Get,
  Put,
  Post,
  Patch,
  Body,
  Param,
  UseGuards
} from '@nestjs/common';
import { CompanyService } from './company.service';
import { CreateCompanyDto, CreateFinancialYearDto, LockPeriodDto } from './dto/company.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RoleName, UserProfileDto } from '@quarrybooks/shared';

@Controller('company')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Get()
  @RequirePermissions('company:view')
  async getCompany() {
    return this.companyService.getCompany();
  }

  @Put(':id')
  @Roles(RoleName.SUPER_ADMIN)
  async updateCompany(
    @Param('id') id: string,
    @Body() dto: Partial<CreateCompanyDto>,
    @CurrentUser() user: UserProfileDto
  ) {
    return this.companyService.updateCompany(id, dto, user.id);
  }

  @Get(':id/financial-years')
  @RequirePermissions('company:view')
  async getFinancialYears(@Param('id') id: string) {
    return this.companyService.getFinancialYears(id);
  }

  @Post('financial-years')
  @Roles(RoleName.SUPER_ADMIN)
  async createFinancialYear(
    @Body() dto: CreateFinancialYearDto,
    @CurrentUser() user: UserProfileDto
  ) {
    return this.companyService.createFinancialYear(dto, user.id);
  }

  @Patch('financial-years/:id/lock')
  @Roles(RoleName.SUPER_ADMIN)
  async setPeriodLock(
    @Param('id') id: string,
    @Body() dto: LockPeriodDto,
    @CurrentUser() user: UserProfileDto
  ) {
    return this.companyService.setPeriodLock(id, dto.isLocked, user.id);
  }

  @Get('backups/list')
  @Roles(RoleName.SUPER_ADMIN)
  async getBackups() {
    return this.companyService.getBackups();
  }

  @Post('backups/trigger')
  @Roles(RoleName.SUPER_ADMIN)
  async triggerBackup(@CurrentUser() user: UserProfileDto) {
    return this.companyService.triggerBackup(user.id);
  }
}
