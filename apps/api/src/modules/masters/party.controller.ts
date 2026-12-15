import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards
} from '@nestjs/common';
import { PartyService } from './party.service';
import { CreatePartyDto } from './dto/party.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PartyType, UserProfileDto } from '@quarrybooks/shared';

@Controller('masters/parties')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PartyController {
  constructor(private readonly partyService: PartyService) {}

  @Get()
  @RequirePermissions('masters:view')
  async getAllParties(
    @Query('type') type?: PartyType,
    @Query('search') search?: string
  ) {
    return this.partyService.getAllParties(type, search);
  }

  @Get(':id')
  @RequirePermissions('masters:view')
  async getPartyById(@Param('id') id: string) {
    return this.partyService.getPartyById(id);
  }

  @Post()
  @RequirePermissions('masters:add')
  async createParty(
    @Body() dto: CreatePartyDto,
    @CurrentUser() user: UserProfileDto
  ) {
    return this.partyService.createParty(dto, user.id);
  }

  @Put(':id')
  @RequirePermissions('masters:edit')
  async updateParty(
    @Param('id') id: string,
    @Body() dto: Partial<CreatePartyDto>,
    @CurrentUser() user: UserProfileDto
  ) {
    return this.partyService.updateParty(id, dto, user.id);
  }
}
