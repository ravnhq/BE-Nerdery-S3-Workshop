import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsNumber,
  IsEnum,
  Min,
  Max,
  ValidateIf,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Enum for presigned URL operation type
 */
export enum PresignedUrlType {
  UPLOAD = 'upload',
  DOWNLOAD = 'download',
}

/**
 * Unified DTO for generating presigned URLs (both upload and download)
 */
export class GeneratePresignedUrlDto {
  /**
   * The type of presigned URL to generate
   * @example 'upload'
   */
  @ApiProperty({
    enum: PresignedUrlType,
    description: 'The type of presigned URL to generate',
    example: 'upload',
  })
  @IsNotEmpty()
  @IsEnum(PresignedUrlType)
  type: PresignedUrlType;

  /**
   * The original file name (required for upload)
   * @example 'profile-photo.jpg'
   */
  @ApiProperty({
    description: 'The original file name (required for upload)',
    example: 'profile-photo.jpg',
    required: false,
  })
  @ValidateIf((o) => o.type === PresignedUrlType.UPLOAD)
  @IsNotEmpty({ message: 'fileName is required for upload type' })
  @IsString()
  fileName?: string;

  /**
   * The MIME type of the file (required for upload)
   * @example 'image/jpeg'
   */
  @ApiProperty({
    description: 'The MIME type of the file to upload (required for upload)',
    example: 'image/jpeg',
    required: false,
  })
  @ValidateIf((o) => o.type === PresignedUrlType.UPLOAD)
  @IsNotEmpty({ message: 'contentType is required for upload type' })
  @IsString()
  contentType?: string;

  /**
   * Optional folder path where the file will be stored (only for upload)
   * @example 'images/avatars'
   */
  @ApiProperty({
    description: 'Optional folder path where the file will be stored (only for upload)',
    example: 'images/avatars',
    required: false,
  })
  @IsOptional()
  @IsString()
  folder?: string;

  /**
   * The S3 key (path) of the file (required for download)
   * @example 'images/avatars/550e8400-e29b-41d4-a716-446655440000.jpg'
   */
  @ApiProperty({
    description: 'The S3 key (path) of the file to download (required for download)',
    example: 'images/avatars/550e8400-e29b-41d4-a716-446655440000.jpg',
    required: false,
  })
  @ValidateIf((o) => o.type === PresignedUrlType.DOWNLOAD)
  @IsNotEmpty({ message: 'key is required for download type' })
  @IsString()
  key?: string;

  /**
   * URL expiration time in seconds (60-604800)
   * @minimum 60
   * @maximum 604800
   * @default 3600
   * @example 3600
   */
  @ApiProperty({
    description: 'URL expiration time in seconds (60-604800)',
    minimum: 60,
    maximum: 604800,
    default: 3600,
    example: 3600,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(60)
  @Max(604800)
  expiresIn?: number;
}

export class GenerateUploadUrlDto {
  /**
   * The original file name
   * @example 'profile-photo.jpg'
   */
  @IsNotEmpty()
  @IsString()
  fileName: string;

  /**
   * The MIME type of the file to upload
   * @example 'image/jpeg'
   */
  @IsNotEmpty()
  @IsString()
  contentType: string;

  /**
   * Optional folder path where the file will be stored
   * @example 'images/avatars'
   */
  @IsOptional()
  @IsString()
  folder?: string;

  /**
   * URL expiration time in seconds (60-604800)
   * @minimum 60
   * @maximum 604800
   * @default 3600
   * @example 3600
   */
  @IsOptional()
  @IsNumber()
  @Min(60)
  @Max(604800)
  expiresIn?: number;
}

export class GenerateDownloadUrlDto {
  /**
   * The S3 key (path) of the file to download
   * @example 'images/avatars/550e8400-e29b-41d4-a716-446655440000.jpg'
   */
  @IsNotEmpty()
  @IsString()
  key: string;

  /**
   * URL expiration time in seconds (60-604800)
   * @minimum 60
   * @maximum 604800
   * @default 3600
   * @example 3600
   */
  @IsOptional()
  @IsNumber()
  @Min(60)
  @Max(604800)
  expiresIn?: number;
}

export class PresignedUrlResponseDto {
  /**
   * The pre-signed URL for upload/download
   * @example 'https://my-bucket.s3.us-east-1.amazonaws.com/images/550e8400.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&...'
   */
  url: string;

  /**
   * The S3 key (path) of the file
   * @example 'images/avatars/550e8400-e29b-41d4-a716-446655440000.jpg'
   */
  key: string;

  /**
   * URL expiration time in seconds
   * @example 3600
   */
  expiresIn: number;

  /**
   * The exact date/time when the URL expires
   * @example '2024-01-15T12:00:00.000Z'
   */
  expiresAt: Date;
}
