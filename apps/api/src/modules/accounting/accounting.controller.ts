import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards
} from '@nestjs/common';
import { AccountingService } from './accounting.service';
import { CreateVoucherDto, VoucherFilterDto } from './dto/voucher.dto';
import { MatchBrsDto } from './dto/brs.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserProfileDto } from '@quarrybooks/shared';

@Controller('accounting')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AccountingController {
  constructor(private readonly accountingService: AccountingService) {}

  @Post('vouchers')
  @RequirePermissions('accounts:add')
  async postVoucher(
    @Body() dto: CreateVoucherDto,
    @CurrentUser() user: UserProfileDto
  ) {
    return this.accountingService.postVoucher(dto, user.id);
  }

  @Get('vouchers')
  @RequirePermissions('accounts:view')
  async getVouchers(@Query() filter: VoucherFilterDto) {
    return this.accountingService.getVouchers(filter);
  }

  @Get('vouchers/:id')
  @RequirePermissions('accounts:view')
  async getVoucherById(@Param('id') id: string) {
    return this.accountingService.getVoucherById(id);
  }

  @Get('day-book')
  @RequirePermissions('accounts:view')
  async getDayBook(
    @Query('companyId') companyId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate?: string
  ) {
    return this.accountingService.getDayBook(companyId, startDate, endDate);
  }

  @Get('ledger-statement/:id')
  @RequirePermissions('accounts:view')
  async getLedgerStatement(
    @Param('id') ledgerId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    return this.accountingService.getLedgerStatement(ledgerId, startDate, endDate);
  }

  @Get('trial-balance')
  @RequirePermissions('accounts:view')
  async getTrialBalance(@Query('companyId') companyId: string) {
    return this.accountingService.getTrialBalance(companyId);
  }

  @Get('brs')
  @RequirePermissions('accounts:view')
  async getBrsRecords(@Query('unreconciled') unreconciled?: string) {
    return this.accountingService.getBrsRecords(unreconciled === 'true');
  }

  @Post('brs/reconcile')
  @RequirePermissions('accounts:edit')
  async reconcileBrs(
    @Body() dto: MatchBrsDto,
    @CurrentUser() user: UserProfileDto
  ) {
    return this.accountingService.reconcileBrs(dto, user.id);
  }
}
