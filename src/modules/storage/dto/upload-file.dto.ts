import { IsOptional, IsString } from 'class-validator';

export class UploadFileDto {
  /**
   * Optional folder path where the file will be stored
   * @example 'images/avatars'
   */
  @IsOptional()
  @IsString()
  folder?: string;
}

export class UploadResponseDto {
  /**
   * The unique key (path) of the uploaded file in S3
   * @example 'images/avatars/550e8400-e29b-41d4-a716-446655440000.jpg'
   */
  key: string;

  /**
   * The public URL of the uploaded file
   * @example 'https://my-bucket.s3.us-east-1.amazonaws.com/images/avatars/550e8400-e29b-41d4-a716-446655440000.jpg'
   */
  url: string;

  /**
   * The S3 bucket name where the file is stored
   * @example 'my-bucket'
   */
  bucket: string;

  /**
   * The file size in bytes
   * @example 102400
   */
  size: number;

  /**
   * The MIME type of the uploaded file
   * @example 'image/jpeg'
   */
  contentType: string;
}
