import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards
} from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { CreateLedgerDto, ReconcileOpeningBalancesDto } from './dto/ledger.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RoleName, UserProfileDto } from '@quarrybooks/shared';

@Controller('masters/ledgers')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Get('groups')
  @RequirePermissions('masters:view')
  async getLedgerGroups() {
    return this.accountsService.getLedgerGroups();
  }

  @Get()
  @RequirePermissions('masters:view')
  async getAllLedgers(@Query('companyId') companyId?: string) {
    return this.accountsService.getAllLedgers(companyId);
  }

  @Get(':id')
  @RequirePermissions('masters:view')
  async getLedgerById(@Param('id') id: string) {
    return this.accountsService.getLedgerById(id);
  }

  @Post()
  @RequirePermissions('masters:add')
  async createLedger(
    @Body() dto: CreateLedgerDto,
    @CurrentUser() user: UserProfileDto
  ) {
    return this.accountsService.createLedger(dto, user.id);
  }

  @Post('opening-balances/reconcile')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ACCOUNTANT)
  async reconcileOpeningBalances(
    @Body() dto: ReconcileOpeningBalancesDto,
    @CurrentUser() user: UserProfileDto
  ) {
    return this.accountsService.reconcileOpeningBalances(dto, user.id);
  }
}
