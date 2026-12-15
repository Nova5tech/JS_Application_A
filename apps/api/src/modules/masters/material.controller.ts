import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  UseGuards
} from '@nestjs/common';
import { MaterialService } from './material.service';
import {
  CreateMaterialDto,
  CreateMaterialConversionDto,
  ConvertUnitQueryDto
} from './dto/material.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MaterialCategory, UserProfileDto } from '@quarrybooks/shared';

@Controller('masters/materials')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MaterialController {
  constructor(private readonly materialService: MaterialService) {}

  @Get()
  @RequirePermissions('masters:view')
  async getAllMaterials(@Query('category') category?: MaterialCategory) {
    return this.materialService.getAllMaterials(category);
  }

  @Get(':id')
  @RequirePermissions('masters:view')
  async getMaterialById(@Param('id') id: string) {
    return this.materialService.getMaterialById(id);
  }

  @Post()
  @RequirePermissions('masters:add')
  async createMaterial(
    @Body() dto: CreateMaterialDto,
    @CurrentUser() user: UserProfileDto
  ) {
    return this.materialService.createMaterial(dto, user.id);
  }

  @Post(':id/conversions')
  @RequirePermissions('masters:edit')
  async addMaterialConversion(
    @Param('id') id: string,
    @Body() dto: CreateMaterialConversionDto,
    @CurrentUser() user: UserProfileDto
  ) {
    return this.materialService.addMaterialConversion(id, dto, user.id);
  }

  @Post('convert')
  @RequirePermissions('masters:view')
  async convertUnit(@Body() dto: ConvertUnitQueryDto) {
    return this.materialService.convertUnit(dto);
  }
}
