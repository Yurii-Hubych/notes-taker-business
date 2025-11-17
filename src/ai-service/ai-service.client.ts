import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AiServiceClient {
  private aiServiceUrl: string;

  constructor(private configService: ConfigService) {
    // AI service runs on port 3000
    this.aiServiceUrl = 'http://localhost:3000';
  }

  /**
   * Get PDF URL from AI service
   */
  async getPdfUrl(lectureId: string, userId: string): Promise<string> {
    try {
      const response = await fetch(
        `${this.aiServiceUrl}/api/lectures/${lectureId}/pdf?userId=${userId}`,
      );

      if (!response.ok) {
        if (response.status === 404) {
          throw new HttpException(
            'PDF not found. The lecture may still be processing, or PDF generation failed. Try again in a few moments.',
            HttpStatus.NOT_FOUND,
          );
        }
        throw new HttpException(
          'Failed to get PDF URL from AI service',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }

      const data = await response.json();
      return data.url;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        'AI service unavailable. Please ensure the AI service is running on port 3000.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  /**
   * Request PDF generation (if not already generated)
   */
  async requestPdfGeneration(
    lectureId: string,
    userId: string,
  ): Promise<void> {
    try {
      await fetch(`${this.aiServiceUrl}/api/lectures/${lectureId}/pdf`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId }),
      });
    } catch (error) {
      // Ignore errors - PDF generation is best-effort
      console.error('Failed to request PDF generation:', error);
    }
  }
}

