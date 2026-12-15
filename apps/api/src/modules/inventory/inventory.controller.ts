import { Controller, Get, Post, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CreateInwardSlipRequestDto } from './dto/inward.dto';
import { CreateProductionRunRequestDto } from './dto/production.dto';
import { CreateDieselConsumptionRequestDto, CreateStoresIssueRequestDto } from './dto/diesel-stores.dto';
import { CreateStockCountRequestDto, ApproveStockCountRequestDto } from './dto/stock-count.dto';

@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('stocks')
  @RequirePermissions('view:inventory')
  getStockBalances(@Query('companyId') companyId: string) {
    return this.inventoryService.getStockBalances(companyId);
  }

  @Get('ledger')
  @RequirePermissions('view:inventory')
  getStockLedger(
    @Query('companyId') companyId: string,
    @Query('materialId') materialId?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string
  ) {
    return this.inventoryService.getStockLedger(companyId, materialId, fromDate, toDate);
  }

  // ---------------- Inwards ----------------
  @Post('inwards')
  @RequirePermissions('manage:inventory')
  createInwardSlip(@Body() dto: CreateInwardSlipRequestDto, @Request() req: any) {
    return this.inventoryService.createInwardSlip(dto, req.user);
  }

  @Get('inwards')
  @RequirePermissions('view:inventory')
  getInwardSlips(@Query('companyId') companyId: string) {
    return this.inventoryService.getInwardSlips(companyId);
  }

  // ---------------- Production Runs ----------------
  @Post('production')
  @RequirePermissions('manage:production')
  createProductionRun(@Body() dto: CreateProductionRunRequestDto, @Request() req: any) {
    return this.inventoryService.createProductionRun(dto, req.user);
  }

  @Get('production')
  @RequirePermissions('view:production')
  getProductionRuns(@Query('companyId') companyId: string) {
    return this.inventoryService.getProductionRuns(companyId);
  }

  // ---------------- Diesel & Stores ----------------
  @Post('diesel')
  @RequirePermissions('manage:inventory')
  recordDieselConsumption(@Body() dto: CreateDieselConsumptionRequestDto, @Request() req: any) {
    return this.inventoryService.recordDieselConsumption(dto, req.user);
  }

  @Get('diesel')
  @RequirePermissions('view:inventory')
  getDieselLogs(@Query('companyId') companyId: string) {
    return this.inventoryService.getDieselLogs(companyId);
  }

  @Post('stores')
  @RequirePermissions('manage:inventory')
  recordStoresIssue(@Body() dto: CreateStoresIssueRequestDto, @Request() req: any) {
    return this.inventoryService.recordStoresIssue(dto, req.user);
  }

  @Get('stores')
  @RequirePermissions('view:inventory')
  getStoresIssues(@Query('companyId') companyId: string) {
    return this.inventoryService.getStoresIssues(companyId);
  }

  // ---------------- Physical Stock Verification ----------------
  @Post('stock-counts')
  @RequirePermissions('manage:inventory')
  createStockCount(@Body() dto: CreateStockCountRequestDto, @Request() req: any) {
    return this.inventoryService.createStockCount(dto, req.user);
  }

  @Get('stock-counts')
  @RequirePermissions('view:inventory')
  getStockCounts(@Query('companyId') companyId: string) {
    return this.inventoryService.getStockCounts(companyId);
  }

  @Post('stock-counts/:id/approve')
  @RequirePermissions('approve:inventory')
  approveStockCount(
    @Param('id') id: string,
    @Body() dto: ApproveStockCountRequestDto,
    @Request() req: any
  ) {
    return this.inventoryService.approveStockCount(id, dto, req.user);
  }
}
