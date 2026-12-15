import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  Sse,
  MessageEvent,
  BadRequestException
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { WeighbridgeService } from './weighbridge.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import {
  CreateWeighmentDto,
  CreateExternalSlipDto,
  CreateManualQuantityDto,
  UpdateVehicleSettingsDto,
  SaveLiveSlipDto
} from './dto/weighbridge.dto';

@Controller('weighbridge')
export class WeighbridgeController {
  constructor(private readonly weighbridgeService: WeighbridgeService) {}

  // --- IOT GATEWAY LIVE STREAM & INGESTION ---

  @Post('iot/ingest')
  ingestIotPost(
    @Body() body: any,
    @Query('raw') queryRaw?: string,
    @Query('gateId') queryGateId?: string
  ) {
    const raw =
      typeof body === 'string'
        ? body
        : body?.raw || body?.weight || body?.data || queryRaw;
    if (!raw || typeof raw !== 'string') {
      throw new BadRequestException('Missing raw weighbridge packet (e.g. "ST,GS,+0024850kg")');
    }
    const gateId = body?.gateId || queryGateId || 'gate-1';
    const source = body?.source === 'SIMULATOR' ? 'SIMULATOR' : 'IOT_HTTPD';
    return this.weighbridgeService.ingestIotReading(raw, gateId, source);
  }

  @Get('iot/ingest')
  ingestIotGet(
    @Query('raw') raw?: string,
    @Query('weight') weight?: string,
    @Query('gateId') gateId = 'gate-1'
  ) {
    const payload = raw || weight;
    if (!payload) {
      throw new BadRequestException('Missing query parameter: ?raw=ST,GS,+0024850kg');
    }
    return this.weighbridgeService.ingestIotReading(payload, gateId, 'IOT_HTTPD');
  }

  @Get('live')
  getLiveReading(@Query('gateId') gateId = 'gate-1') {
    return this.weighbridgeService.getLiveReading(gateId);
  }

  @Sse('live/stream')
  streamLiveReading(@Query('gateId') gateId = 'gate-1'): Observable<MessageEvent> {
    return this.weighbridgeService.getLiveStream$(gateId);
  }

  @Post('live/save-slip')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @RequirePermissions('vehicles:add')
  saveLiveSlip(@Body() dto: SaveLiveSlipDto, @Request() req: any) {
    return this.weighbridgeService.saveLiveReadingSlip(dto, req.user);
  }

  // --- EXISTING WEIGHBRIDGE SETTINGS & TICKETS ---

  @Get('settings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @RequirePermissions('view:company')
  getSettings(@Query('companyId') companyId: string) {
    return this.weighbridgeService.getSettings(companyId);
  }

  @Put('settings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @RequirePermissions('manage:company')
  updateSettings(@Body() dto: UpdateVehicleSettingsDto, @Request() req: any) {
    return this.weighbridgeService.updateSettings(dto, req.user);
  }

  @Post('weighment')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @RequirePermissions('manage:inventory')
  recordOnSiteWeighment(@Body() dto: CreateWeighmentDto, @Request() req: any) {
    return this.weighbridgeService.recordOnSiteWeighment(dto, req.user);
  }

  @Post('external-slip')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @RequirePermissions('manage:inventory')
  recordExternalSlip(@Body() dto: CreateExternalSlipDto, @Request() req: any) {
    return this.weighbridgeService.recordExternalSlip(dto, req.user);
  }

  @Post('manual-quantity')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @RequirePermissions('manage:inventory')
  recordManualQuantity(@Body() dto: CreateManualQuantityDto, @Request() req: any) {
    return this.weighbridgeService.recordManualQuantity(dto, req.user);
  }

  @Get('tickets')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @RequirePermissions('view:inventory')
  getTickets(@Query('companyId') companyId: string, @Query('tripId') tripId?: string) {
    return this.weighbridgeService.getTickets(companyId, tripId);
  }

  @Get('tickets/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @RequirePermissions('view:inventory')
  getTicketById(@Param('id') id: string) {
    return this.weighbridgeService.getTicketById(id);
  }
}
