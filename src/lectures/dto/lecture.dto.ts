import { IsOptional, IsString, IsBoolean } from 'class-validator';

export class CreateLectureDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsBoolean()
  strictCoverage?: boolean;
}

export class ConfirmUploadDto {
  @IsString()
  filePath: string;

  @IsOptional()
  fileSizeBytes?: number;
}

