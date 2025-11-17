import {
  Controller,
  Get,
  Param,
  UseGuards,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { LecturesService } from './lectures.service';
import { UsersService } from '../users/users.service';
import { AiServiceClient } from '../ai-service/ai-service.client';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { CurrentUserData } from '../auth/current-user.decorator';

@Controller('v1/lectures')
@UseGuards(AuthGuard)
export class ArtifactsController {
  constructor(
    private lecturesService: LecturesService,
    private usersService: UsersService,
    private aiServiceClient: AiServiceClient,
  ) {}

  @Get(':id/pdf')
  async getPdf(
    @CurrentUser() currentUser: CurrentUserData,
    @Param('id') lectureId: string,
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

    if (lecture.status !== 'completed') {
      throw new BadRequestException(
        `Lecture is not completed yet. Current status: ${lecture.status}`,
      );
    }

    // Get PDF URL from AI service
    const pdfUrl = await this.aiServiceClient.getPdfUrl(lectureId, user.id);

    return {
      url: pdfUrl,
      lectureId: lecture.id,
      title: lecture.title,
    };
  }
}

