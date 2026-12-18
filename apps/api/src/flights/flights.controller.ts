// apps/api/src/flights/flights.controller.ts
import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FlightsService } from './flights.service';
import { CreateFlightDto, SearchFlightsQueryDto } from './dto/flights.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import { AuthUser } from '../common/auth-user';

@ApiTags('flights')
@Controller('flights')
export class FlightsController {
  constructor(private readonly flights: FlightsService) {}

  @Get('search')
  search(@Query() query: SearchFlightsQueryDto) {
    return this.flights.search(query);
  }

  @Get('mine')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('AGENCY_ADMIN')
  mine(@CurrentUser() user: AuthUser) {
    return this.flights.listForAgency(user);
  }

  @Get(':id')
  getOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.flights.getById(id);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('AGENCY_ADMIN', 'SUPER_ADMIN')
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateFlightDto) {
    return this.flights.create(user, dto);
  }
}
