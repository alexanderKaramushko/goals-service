import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Request,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ActivatedTargetResponseDto,
  CancelledTargetResponseDto,
  CompletedTargetResponseDto,
  CompleteTargetDto,
  CreatedTargetResponseDto,
  CreateTargetDto,
  DeletedTargetResponseDto,
  TargetsResponseDto,
} from 'src/modules/targets/targets.dto';
import { TargetsService } from 'src/modules/targets/targets.service';

import { type Request as ExpressRequest } from 'express';
import { AuthGuard } from 'src/modules/auth/auth.guard';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiOperation,
  ApiQuery,
  ApiResponse,
} from '@nestjs/swagger';
import { TimezoneInterceptor } from 'src/interceptors/timezone/timezone.interceptor';
import { CurrentUser } from '../users/users.types';
import { type PaginationCursorOutput } from 'src/pipes/cursor-pagination/types';
import { CursorPageResponse } from 'src/types';
import { CursorPaginationPipe } from 'src/pipes/cursor-pagination/cursor-pagination.pipe';

@UseGuards(AuthGuard)
@UseInterceptors(TimezoneInterceptor)
@ApiCookieAuth('jwt')
@Controller('targets')
export class TargetsController {
  constructor(private readonly targetsService: TargetsService) {}

  @ApiOperation({ summary: 'Создать цель' })
  @ApiCreatedResponse({
    description: 'Цель создана',
    type: [CreatedTargetResponseDto],
  })
  @Post('create')
  create(
    @Body() createTargetDto: CreateTargetDto,
    @Request() request: ExpressRequest & { user: CurrentUser },
  ): Promise<CreatedTargetResponseDto[]> {
    return this.targetsService.create({
      userId: request.user.id,
      userTimezone: request.userTimezone as string,
      ...createTargetDto,
    });
  }

  @ApiOperation({ summary: 'Все цели текущего пользователя' })
  @ApiResponse({
    description: 'Список всех целей текущего пользователя с наградами и шагами',
    type: [TargetsResponseDto],
  })
  @ApiQuery({
    name: 'cursor',
    required: false,
    type: String,
    description:
      'Курсор пагинации: JSON с createdAt и id, закодированный в Base64',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    schema: { type: 'integer', default: 10 },
  })
  @Get('get-all-own')
  getAllOwn(
    @Request() request: ExpressRequest,
    @Query('cursor', CursorPaginationPipe) cursor: PaginationCursorOutput,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ): Promise<CursorPageResponse<TargetsResponseDto[]>> {
    return this.targetsService.getAllByUserId({
      userId: request.user?.id as string,
      userTimezone: request.userTimezone as string,
      cursor,
      limit,
    });
  }

  @ApiOperation({ summary: 'Завершить цель' })
  @ApiResponse({
    description: 'Цель завершена',
    type: CompletedTargetResponseDto,
  })
  @Put('complete/:targetId')
  completeTarget(
    @Request() request: ExpressRequest,
    @Param('targetId', ParseIntPipe) targetId: number,
    @Body() body: CompleteTargetDto,
  ): Promise<CompletedTargetResponseDto> {
    return this.targetsService.complete({
      targetId,
      userId: request.user?.id as string,
      userTimezone: request.userTimezone as string,
      resultComment: body.resultComment,
    });
  }

  @ApiOperation({ summary: 'Активировать цель' })
  @ApiResponse({
    description: 'Цель активирована',
    type: ActivatedTargetResponseDto,
  })
  @Put('activate/:targetId')
  activateTarget(
    @Request() request: ExpressRequest,
    @Param('targetId', ParseIntPipe) targetId: number,
  ): Promise<ActivatedTargetResponseDto> {
    return this.targetsService.activate({
      targetId,
      userId: request.user?.id as string,
      userTimezone: request.userTimezone as string,
    });
  }

  @ApiOperation({ summary: 'Отменить активную цель' })
  @ApiResponse({
    description: 'Цель отменена',
    type: CancelledTargetResponseDto,
  })
  @Post('cancel/:targetId')
  cancelTarget(
    @Request() request: ExpressRequest,
    @Param('targetId', ParseIntPipe) targetId: number,
  ): Promise<CancelledTargetResponseDto> {
    return this.targetsService.cancel({
      targetId,
      userId: request.user?.id as string,
    });
  }

  @ApiOperation({ summary: 'Удалить не запущенную цель' })
  @ApiResponse({
    description: 'Цель удалена',
    type: DeletedTargetResponseDto,
  })
  @Delete('delete/:targetId')
  deleteTarget(
    @Request() request: ExpressRequest,
    @Param('targetId', ParseIntPipe) targetId: number,
  ): Promise<DeletedTargetResponseDto> {
    return this.targetsService.delete({
      targetId,
      userId: request.user?.id as string,
    });
  }
}
