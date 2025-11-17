import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService {
  private client: SupabaseClient;
  private bucket: string;

  constructor(private configService: ConfigService) {
    const supabaseUrl = this.configService.get<string>('SUPABASE_URL')!;
    const supabaseKey = this.configService.get<string>(
      'SUPABASE_SERVICE_ROLE_KEY',
    )!;
    this.bucket =
      this.configService.get<string>('SUPABASE_STORAGE_BUCKET') ||
      'lecture-files';

    this.client = createClient(supabaseUrl, supabaseKey);
  }

  /**
   * Generate a signed upload URL for client to upload file directly to Supabase
   */
  async getUploadUrl(filePath: string): Promise<string> {
    const { data, error } = await this.client.storage
      .from(this.bucket)
      .createSignedUploadUrl(filePath);

    if (error) {
      throw new Error(`Failed to create upload URL: ${error.message}`);
    }

    return data.signedUrl;
  }

  /**
   * Generate a signed download URL (for AI service to download the file)
   */
  async getDownloadUrl(filePath: string, expiresIn = 3600): Promise<string> {
    const { data, error } = await this.client.storage
      .from(this.bucket)
      .createSignedUrl(filePath, expiresIn);

    if (error) {
      throw new Error(`Failed to create download URL: ${error.message}`);
    }

    return data.signedUrl;
  }

  /**
   * Check if a file exists in storage
   */
  async fileExists(filePath: string): Promise<boolean> {
    const { data, error } = await this.client.storage
      .from(this.bucket)
      .list(filePath.split('/').slice(0, -1).join('/'), {
        search: filePath.split('/').pop(),
      });

    if (error) {
      return false;
    }

    return data && data.length > 0;
  }

  /**
   * Delete a file from storage
   */
  async deleteFile(filePath: string): Promise<void> {
    const { error } = await this.client.storage
      .from(this.bucket)
      .remove([filePath]);

    if (error) {
      throw new Error(`Failed to delete file: ${error.message}`);
    }
  }
}

