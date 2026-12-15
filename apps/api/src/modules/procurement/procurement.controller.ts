import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request
} from '@nestjs/common';
import { ProcurementService } from './procurement.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { ItemClassification } from '@quarrybooks/shared';
import {
  CreateItemMasterDto,
  CreateEquipmentAssetDto,
  CreatePurchaseRequisitionDto,
  CreatePurchaseOrderDto,
  CreateGoodsReceiptDto,
  CreateMaterialIssueDto,
  CreateMaterialReturnDto,
  CreatePurchaseReturnDto,
  CreateStockTransferDto,
  CreateDieselDispenseDto,
  CreateStockCountDto
} from './dto/procurement.dto';

@Controller('procurement')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProcurementController {
  constructor(private readonly procurementService: ProcurementService) {}

  // --- ITEM MASTER & CATEGORIES ---

  @Get('items')
  @RequirePermissions('view:inventory')
  getItems(
    @Query('companyId') companyId: string,
    @Query('category') category?: ItemClassification,
    @Query('search') search?: string
  ) {
    return this.procurementService.getItems(companyId || '50000000-0000-0000-0000-000000000001', category, search);
  }

  @Get('items/:id')
  @RequirePermissions('view:inventory')
  getItemById(@Param('id') id: string) {
    return this.procurementService.getItemById(id);
  }

  @Post('items')
  @RequirePermissions('manage:inventory')
  createItem(@Body() dto: CreateItemMasterDto, @Request() req: any) {
    return this.procurementService.createItem(dto, req.user);
  }

  @Put('items/:id')
  @RequirePermissions('manage:inventory')
  updateItem(@Param('id') id: string, @Body() dto: Partial<CreateItemMasterDto>, @Request() req: any) {
    return this.procurementService.updateItem(id, dto, req.user);
  }

  @Delete('items/:id')
  @RequirePermissions('manage:inventory')
  deleteItem(@Param('id') id: string, @Request() req: any) {
    return this.procurementService.deleteItem(id, req.user);
  }

  @Get('categories')
  @RequirePermissions('view:inventory')
  getCategories() {
    return this.procurementService.getCategories();
  }

  @Get('equipment')
  @RequirePermissions('view:inventory')
  getEquipment(@Query('companyId') companyId: string) {
    return this.procurementService.getEquipment(companyId || '50000000-0000-0000-0000-000000000001');
  }

  @Post('equipment')
  @RequirePermissions('manage:inventory')
  createEquipment(@Body() dto: CreateEquipmentAssetDto, @Request() req: any) {
    return this.procurementService.createEquipment(dto, req.user);
  }

  // --- PURCHASE REQUISITIONS ---

  @Get('requisitions')
  @RequirePermissions('view:procurement')
  getRequisitions(@Query('companyId') companyId: string) {
    return this.procurementService.getRequisitions(companyId || '50000000-0000-0000-0000-000000000001');
  }

  @Get('requisitions/:id')
  @RequirePermissions('view:procurement')
  getRequisitionById(@Param('id') id: string) {
    return this.procurementService.getRequisitionById(id);
  }

  @Post('requisitions')
  @RequirePermissions('manage:procurement')
  createRequisition(@Body() dto: CreatePurchaseRequisitionDto, @Request() req: any) {
    return this.procurementService.createRequisition(dto, req.user);
  }

  @Put('requisitions/:id/submit')
  @RequirePermissions('manage:procurement')
  submitRequisition(@Param('id') id: string, @Request() req: any) {
    return this.procurementService.submitRequisition(id, req.user);
  }

  @Put('requisitions/:id/approve')
  @RequirePermissions('manage:procurement')
  approveRequisition(@Param('id') id: string, @Body('remarks') remarks: string, @Request() req: any) {
    return this.procurementService.approveRequisition(id, remarks, req.user);
  }

  @Put('requisitions/:id/reject')
  @RequirePermissions('manage:procurement')
  rejectRequisition(@Param('id') id: string, @Body('reason') reason: string, @Request() req: any) {
    return this.procurementService.rejectRequisition(id, reason, req.user);
  }

  // --- PURCHASE ORDERS ---

  @Get('purchase-orders')
  @RequirePermissions('view:purchases')
  getPurchaseOrders(@Query('companyId') companyId: string) {
    return this.procurementService.getPurchaseOrders(companyId || '50000000-0000-0000-0000-000000000001');
  }

  @Get('purchase-orders/:id')
  @RequirePermissions('view:purchases')
  getPoById(@Param('id') id: string) {
    return this.procurementService.getPoById(id);
  }

  @Post('purchase-orders')
  @RequirePermissions('manage:purchases')
  createPo(@Body() dto: CreatePurchaseOrderDto, @Request() req: any) {
    return this.procurementService.createPo(dto, req.user);
  }

  // --- GOODS RECEIPT NOTES ---

  @Get('grns')
  @RequirePermissions('view:inventory')
  getGrns(@Query('companyId') companyId: string) {
    return this.procurementService.getGrns(companyId || '50000000-0000-0000-0000-000000000001');
  }

  @Post('grns')
  @RequirePermissions('manage:inventory')
  createGrn(@Body() dto: CreateGoodsReceiptDto, @Request() req: any) {
    return this.procurementService.createGrn(dto, req.user);
  }

  // --- MATERIAL ISSUES ---

  @Get('issues')
  @RequirePermissions('view:inventory')
  getIssues(@Query('companyId') companyId: string) {
    return this.procurementService.getIssues(companyId || '50000000-0000-0000-0000-000000000001');
  }

  @Post('issues')
  @RequirePermissions('manage:inventory')
  createMaterialIssue(@Body() dto: CreateMaterialIssueDto, @Request() req: any) {
    return this.procurementService.createMaterialIssue(dto, req.user);
  }

  // --- RETURNS ---

  @Get('returns/material')
  @RequirePermissions('view:inventory')
  getMaterialReturns(@Query('companyId') companyId: string) {
    return this.procurementService.getMaterialReturns(companyId || '50000000-0000-0000-0000-000000000001');
  }

  @Post('returns/material')
  @RequirePermissions('manage:inventory')
  createMaterialReturn(@Body() dto: CreateMaterialReturnDto, @Request() req: any) {
    return this.procurementService.createMaterialReturn(dto, req.user);
  }

  @Get('returns/purchase')
  @RequirePermissions('view:purchases')
  getPurchaseReturns(@Query('companyId') companyId: string) {
    return this.procurementService.getPurchaseReturns(companyId || '50000000-0000-0000-0000-000000000001');
  }

  @Post('returns/purchase')
  @RequirePermissions('manage:purchases')
  createPurchaseReturn(@Body() dto: CreatePurchaseReturnDto, @Request() req: any) {
    return this.procurementService.createPurchaseReturn(dto, req.user);
  }

  // --- STOCK TRANSFERS ---

  @Get('transfers')
  @RequirePermissions('view:inventory')
  getTransfers(@Query('companyId') companyId: string) {
    return this.procurementService.getTransfers(companyId || '50000000-0000-0000-0000-000000000001');
  }

  @Post('transfers')
  @RequirePermissions('manage:inventory')
  createTransfer(@Body() dto: CreateStockTransferDto, @Request() req: any) {
    return this.procurementService.createTransfer(dto, req.user);
  }

  @Put('transfers/:id/receive')
  @RequirePermissions('manage:inventory')
  receiveTransfer(@Param('id') id: string, @Request() req: any) {
    return this.procurementService.receiveTransfer(id, req.user);
  }

  // --- DIESEL & FUEL ---

  @Get('fuel/tanks')
  @RequirePermissions('view:inventory')
  getFuelTanks() {
    return this.procurementService.getFuelTanks();
  }

  @Get('fuel/dispense-logs')
  @RequirePermissions('view:inventory')
  getDieselLogs(@Query('companyId') companyId: string) {
    return this.procurementService.getDieselLogs(companyId || '50000000-0000-0000-0000-000000000001');
  }

  @Post('fuel/dispense')
  @RequirePermissions('manage:inventory')
  recordDieselDispense(@Body() dto: CreateDieselDispenseDto, @Request() req: any) {
    return this.procurementService.recordDieselDispense(dto, req.user);
  }

  // --- LOW STOCK ALERTS ---

  @Get('alerts')
  @RequirePermissions('view:inventory')
  getLowStockAlerts(@Query('companyId') companyId: string) {
    return this.procurementService.getLowStockAlerts(companyId || '50000000-0000-0000-0000-000000000001');
  }

  // --- PHYSICAL VERIFICATION & SAN ---

  @Get('stock-counts')
  @RequirePermissions('view:inventory')
  getStockCounts(@Query('companyId') companyId: string) {
    return this.procurementService.getStockCounts(companyId || '50000000-0000-0000-0000-000000000001');
  }

  @Post('stock-counts')
  @RequirePermissions('manage:inventory')
  createStockCount(@Body() dto: CreateStockCountDto, @Request() req: any) {
    return this.procurementService.createStockCount(dto, req.user);
  }

  @Put('stock-counts/:id/approve')
  @RequirePermissions('manage:inventory')
  approveStockCount(@Param('id') id: string, @Request() req: any) {
    return this.procurementService.approveStockCount(id, req.user);
  }

  // --- STORES & STOCKPILES ---

  @Get('stores')
  @RequirePermissions('view:inventory')
  getStorageLocations(@Query('companyId') companyId: string) {
    return this.procurementService.getStorageLocations(companyId || '50000000-0000-0000-0000-000000000001');
  }

  @Put('items/:id/reorder-settings')
  @RequirePermissions('manage:inventory')
  updateReorderSettings(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    return this.procurementService.updateReorderSettings(id, body, req.user);
  }

  // --- MATERIAL DISPATCHES ---

  @Get('dispatches')
  @RequirePermissions('view:inventory')
  getMaterialDispatches(@Query('companyId') companyId: string) {
    return this.procurementService.getMaterialDispatches(companyId || '50000000-0000-0000-0000-000000000001');
  }

  // --- STOCK ADJUSTMENTS ---

  @Get('stock-adjustments')
  @RequirePermissions('view:inventory')
  getStockAdjustments(@Query('companyId') companyId: string) {
    return this.procurementService.getStockAdjustments(companyId || '50000000-0000-0000-0000-000000000001');
  }

  // --- CONSUMPTION LOGS ---

  @Get('consumption-logs')
  @RequirePermissions('view:inventory')
  getConsumptionLogs(@Query('companyId') companyId: string) {
    return this.procurementService.getConsumptionLogs(companyId || '50000000-0000-0000-0000-000000000001');
  }

  // --- REPORTS ---

  @Get('reports/valuation')
  @RequirePermissions('view:inventory')
  getStockValuationReport(@Query('companyId') companyId: string) {
    return this.procurementService.getStockValuationReport(companyId || '50000000-0000-0000-0000-000000000001');
  }

  @Get('reports/spare-consumption')
  @RequirePermissions('view:inventory')
  getSpareConsumptionReport(@Query('companyId') companyId: string) {
    return this.procurementService.getSpareConsumptionReport(companyId || '50000000-0000-0000-0000-000000000001');
  }
}
