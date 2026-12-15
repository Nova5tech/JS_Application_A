import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CreateVehicleDto, UpdateVehicleDto, CreateDriverDto, UpdateDriverDto, CreateGateEntryDto, CompleteGateExitDto } from './dto/vehicle.dto';

@Controller('vehicles')
@UseGuards(JwtAuthGuard, RolesGuard)
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Get('dashboard')
  @RequirePermissions('view:inventory')
  getDashboardMetrics(@Query('companyId') companyId: string) {
    return this.vehiclesService.getDashboardMetrics(companyId);
  }

  // --- REPORTING ENDPOINTS ---
  @Get('reports/daily-register')
  @RequirePermissions('view:inventory')
  getDailyRegisterReport(
    @Query('companyId') companyId: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string
  ) {
    return this.vehiclesService.getDailyRegisterReport(companyId, fromDate, toDate);
  }

  @Get('reports/turnaround')
  @RequirePermissions('view:inventory')
  getTurnaroundReport(
    @Query('companyId') companyId: string,
    @Query('thresholdMinutes') threshold?: string
  ) {
    const thresh = threshold ? parseInt(threshold, 10) : 60;
    return this.vehiclesService.getTurnaroundReport(companyId, thresh);
  }

  @Get('reports/discrepancies')
  @RequirePermissions('view:inventory')
  getDiscrepancyReport(@Query('companyId') companyId: string) {
    return this.vehiclesService.getDiscrepancyReport(companyId);
  }

  // --- VEHICLE REGISTRY ---
  @Get()
  @RequirePermissions('view:inventory')
  getVehicles(@Query('companyId') companyId: string, @Query('search') search?: string) {
    return this.vehiclesService.getVehicles(companyId, search);
  }

  @Post()
  @RequirePermissions('manage:inventory')
  createVehicle(@Body() dto: CreateVehicleDto, @Request() req: any) {
    return this.vehiclesService.createVehicle(dto, req.user);
  }

  @Get(':id')
  @RequirePermissions('view:inventory')
  getVehicleById(@Param('id') id: string) {
    return this.vehiclesService.getVehicleById(id);
  }

  @Put(':id')
  @RequirePermissions('manage:inventory')
  updateVehicle(@Param('id') id: string, @Body() dto: UpdateVehicleDto, @Request() req: any) {
    return this.vehiclesService.updateVehicle(id, dto, req.user);
  }

  // --- DRIVERS ---
  @Get('drivers/list')
  @RequirePermissions('view:inventory')
  getDrivers(@Query('companyId') companyId: string, @Query('search') search?: string) {
    return this.vehiclesService.getDrivers(companyId, search);
  }

  @Post('drivers')
  @RequirePermissions('manage:inventory')
  createDriver(@Body() dto: CreateDriverDto, @Request() req: any) {
    return this.vehiclesService.createDriver(dto, req.user);
  }

  @Get('drivers/:id')
  @RequirePermissions('view:inventory')
  getDriverById(@Param('id') id: string) {
    return this.vehiclesService.getDriverById(id);
  }

  @Put('drivers/:id')
  @RequirePermissions('manage:inventory')
  updateDriver(@Param('id') id: string, @Body() dto: UpdateDriverDto, @Request() req: any) {
    return this.vehiclesService.updateDriver(id, dto, req.user);
  }

  // --- GATE OPERATIONS & TRIPS ---
  @Get('gate/trips')
  @RequirePermissions('view:inventory')
  getGateTrips(
    @Query('companyId') companyId: string,
    @Query('status') status?: string,
    @Query('direction') direction?: string,
    @Query('vehicleNumber') vehicleNumber?: string,
    @Query('date') date?: string
  ) {
    return this.vehiclesService.getGateTrips(companyId, { status, direction, vehicleNumber, date });
  }

  @Get('gate/trips/:id')
  @RequirePermissions('view:inventory')
  getGateTripById(@Param('id') id: string) {
    return this.vehiclesService.getGateTripById(id);
  }

  @Post('gate/entry')
  @RequirePermissions('manage:inventory')
  createGateEntry(@Body() dto: CreateGateEntryDto, @Request() req: any) {
    return this.vehiclesService.createGateEntry(dto, req.user);
  }

  @Post('gate/exit')
  @RequirePermissions('manage:inventory')
  completeGateExit(@Body() dto: CompleteGateExitDto, @Request() req: any) {
    return this.vehiclesService.completeGateExit(dto, req.user);
  }

  @Post('gate/trips/:id/cancel')
  @RequirePermissions('manage:inventory')
  cancelTrip(@Param('id') id: string, @Body('reason') reason: string, @Request() req: any) {
    return this.vehiclesService.cancelTrip(id, reason || 'Cancelled by supervisor', req.user);
  }
}
