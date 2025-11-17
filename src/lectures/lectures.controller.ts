import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  NotFoundException,
  BadRequestException,
  ValidationPipe,
} from '@nestjs/common';
import { LecturesService } from './lectures.service';
import { UsersService } from '../users/users.service';
import { SupabaseService } from '../supabase/supabase.service';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { CurrentUserData } from '../auth/current-user.decorator';
import { CreateLectureDto, ConfirmUploadDto } from './dto/lecture.dto';

@Controller('v1/lectures')
@UseGuards(AuthGuard)
export class LecturesController {
  constructor(
    private lecturesService: LecturesService,
    private usersService: UsersService,
    private supabaseService: SupabaseService,
  ) {}

  @Post()
  async create(
    @CurrentUser() currentUser: CurrentUserData,
    @Body(ValidationPipe) dto: CreateLectureDto,
  ) {
    // Ensure user exists in database
    const user = await this.usersService.findOrCreateBySupabaseUid(
      currentUser.supabaseUid,
      currentUser.email,
    );

    // Create lecture record
    const lecture = await this.lecturesService.create(
      user.id,
      dto.title,
      dto.strictCoverage,
    );

    // Generate upload URL
    const filePath = `${user.id}/${lecture.id}/${Date.now()}-lecture`;
    const uploadUrl = await this.supabaseService.getUploadUrl(filePath);

    return {
      lectureId: lecture.id,
      status: lecture.status,
      uploadUrl,
      filePath,
      acceptedFormats: ['mp3', 'mp4', 'm4a', 'wav', 'webm', 'mkv'],
    };
  }

  @Post(':id/confirm-upload')
  async confirmUpload(
    @CurrentUser() currentUser: CurrentUserData,
    @Param('id') lectureId: string,
    @Body(ValidationPipe) dto: ConfirmUploadDto,
  ) {
    // Ensure user exists
    const user = await this.usersService.findOrCreateBySupabaseUid(
      currentUser.supabaseUid,
      currentUser.email,
    );

    // Find lecture
    const lecture = await this.lecturesService.findById(lectureId, user.id);
    if (!lecture) {
      throw new NotFoundException('Lecture not found');
    }

    if (lecture.status !== 'created') {
      throw new BadRequestException(
        `Cannot confirm upload for lecture in status: ${lecture.status}`,
      );
    }

    // Verify file exists in Supabase
    const fileExists = await this.supabaseService.fileExists(dto.filePath);
    if (!fileExists) {
      throw new BadRequestException('File not found in storage');
    }

    // Update lecture
    const updated = await this.lecturesService.updateUploadInfo(
      lectureId,
      user.id,
      dto.filePath,
      dto.fileSizeBytes,
    );

    return {
      lectureId: updated.id,
      status: updated.status,
      filePath: updated.filePath,
    };
  }

  @Get()
  async list(
    @CurrentUser() currentUser: CurrentUserData,
    @Query('limit') limit = 50,
    @Query('offset') offset = 0,
  ) {
    // Ensure user exists
    const user = await this.usersService.findOrCreateBySupabaseUid(
      currentUser.supabaseUid,
      currentUser.email,
    );

    const lectures = await this.lecturesService.findByUser(
      user.id,
      Number(limit),
      Number(offset),
    );

    return {
      lectures: lectures.map((lecture) => ({
        id: lecture.id,
        title: lecture.title,
        status: lecture.status,
        strictCoverage: lecture.strictCoverage,
        fileSizeBytes: lecture.fileSizeBytes,
        createdAt: lecture.createdAt,
        completedAt: lecture.completedAt,
      })),
      limit: Number(limit),
      offset: Number(offset),
    };
  }

  @Get(':id')
  async get(
    @CurrentUser() currentUser: CurrentUserData,
    @Param('id') lectureId: string,
  ) {
    // Ensure user exists
    const user = await this.usersService.findOrCreateBySupabaseUid(
      currentUser.supabaseUid,
      currentUser.email,
    );

    const lecture = await this.lecturesService.findById(lectureId, user.id);
    if (!lecture) {
      throw new NotFoundException('Lecture not found');
    }

    return {
      id: lecture.id,
      title: lecture.title,
      status: lecture.status,
      strictCoverage: lecture.strictCoverage,
      filePath: lecture.filePath,
      fileSizeBytes: lecture.fileSizeBytes,
      aiJobId: lecture.aiJobId,
      errorMessage: lecture.errorMessage,
      createdAt: lecture.createdAt,
      completedAt: lecture.completedAt,
    };
  }

  @Delete(':id')
  async delete(
    @CurrentUser() currentUser: CurrentUserData,
    @Param('id') lectureId: string,
  ) {
    // Ensure user exists
    const user = await this.usersService.findOrCreateBySupabaseUid(
      currentUser.supabaseUid,
      currentUser.email,
    );

    const lecture = await this.lecturesService.findById(lectureId, user.id);
    if (!lecture) {
      throw new NotFoundException('Lecture not found');
    }

    // Delete from database
    await this.lecturesService.deleteById(lectureId, user.id);

    // Delete file from storage if exists
    if (lecture.filePath) {
      try {
        await this.supabaseService.deleteFile(lecture.filePath);
      } catch (error) {
        // Ignore storage deletion errors
      }
    }

    return { success: true };
  }
}

