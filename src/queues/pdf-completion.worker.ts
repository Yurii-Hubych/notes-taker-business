import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { LecturesService } from '../lectures/lectures.service';
import { LecturesGateway } from '../lectures/lectures.gateway';

interface PdfCompletionEvent {
  lectureId: string;
  status: 'completed' | 'failed';
  error?: string;
}

@Processor('ai-pdf-completion-events')
@Injectable()
export class PdfCompletionWorker extends WorkerHost {
  private readonly logger = new Logger(PdfCompletionWorker.name);

  constructor(
    private lecturesService: LecturesService,
    private lecturesGateway: LecturesGateway,
  ) {
    super();
  }

  async process(job: Job<PdfCompletionEvent>): Promise<void> {
    const { lectureId, status, error } = job.data;

    this.logger.log(
      `Processing PDF completion event for lecture ${lectureId}: ${status}`,
    );

    try {
      if (status === 'completed') {
        this.logger.log(`PDF ready for lecture ${lectureId}`);

        // Broadcast PDF ready event via WebSocket
        this.lecturesGateway.broadcastArtifactReady(
          lectureId,
          'notes_pdf',
          '', // URL will be fetched when user requests it
        );

        this.logger.log(`Broadcasted PDF ready for lecture ${lectureId}`);
      } else if (status === 'failed') {
        this.logger.error(
          `PDF generation failed for lecture ${lectureId}: ${error}`,
        );

        // Could optionally update lecture with PDF error
        // For now, main status is still 'completed' (transcript/summary succeeded)
      }
    } catch (err) {
      this.logger.error(
        `Failed to process PDF completion event for lecture ${lectureId}`,
        err,
      );
      throw err;
    }
  }
}

