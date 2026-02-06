import { ApiProperty } from '@nestjs/swagger';

export class FileInfoDto {
  /**
   * The S3 key (path) of the file
   * @example 'images/avatars/550e8400-e29b-41d4-a716-446655440000.jpg'
   */
  key: string;

  /**
   * The file size in bytes
   * @example 102400
   */
  size: number;

  /**
   * The last modified date of the file
   * @example '2024-01-15T12:00:00.000Z'
   */
  lastModified: Date;

  /**
   * The MIME type of the file
   * @example 'image/jpeg'
   */
  contentType: string;
}

export class ListFilesResponseDto {
  /**
   * Array of file information objects
   */
  @ApiProperty({ type: [FileInfoDto] })
  files: FileInfoDto[];

  /**
   * Indicates if there are more files to fetch
   * @example false
   */
  hasMore: boolean;

  /**
   * Token to use for fetching the next page of results
   * @example 'eyJNYXJrZXIiOiAiZm9sZGVyL2ZpbGUudHh0In0='
   */
  nextToken?: string;
}

export class DeleteFileResponseDto {
  /**
   * Indicates if the file was successfully deleted
   * @example true
   */
  deleted: boolean;

  /**
   * The S3 key (path) of the deleted file
   * @example 'images/avatars/550e8400-e29b-41d4-a716-446655440000.jpg'
   */
  key: string;
}
