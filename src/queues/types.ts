export interface AiProcessingJob {
  lectureId: string;
  fileUrl: string;
  userId: string;
  strictCoverage: boolean;
}

export interface AiCompletionEvent {
  lectureId: string;
  status: 'completed' | 'failed';
  error?: string;
}

export interface PdfCompletionEvent {
  lectureId: string;
  status: 'completed' | 'failed';
  error?: string;
}

