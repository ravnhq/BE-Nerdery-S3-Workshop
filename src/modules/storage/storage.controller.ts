import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  Query,
  UploadedFile,
  UseInterceptors,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiBody,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { StorageService, MAX_FILE_SIZE } from './storage.service';
import {
  UploadFileDto,
  UploadResponseDto,
  GeneratePresignedUrlDto,
  PresignedUrlResponseDto,
  FileInfoDto,
  ListFilesResponseDto,
  DeleteFileResponseDto,
} from './dto';

@ApiTags('storage')
@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  /**
   * Upload a file via buffer (multipart/form-data)
   * The file is first uploaded to the server, then to S3
   */
  @Post('files')
  @ApiOperation({
    summary: 'Upload a file to S3',
    description:
      'Upload a file via multipart/form-data. The file is first uploaded to the server, then to S3. Max file size: 10MB. Allowed types: JPEG, PNG, GIF, WebP, PDF, TXT, JSON.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'File upload with optional folder path',
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'The file to upload',
        },
        folder: {
          type: 'string',
          description: 'Optional folder path',
          example: 'images/avatars',
        },
      },
      required: ['file'],
    },
  })
  @ApiResponse({
    status: 201,
    description: 'File uploaded successfully',
    type: UploadResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid file type or no file provided',
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: MAX_FILE_SIZE,
      },
    }),
  )
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadFileDto,
  ) {
    return this.storageService.uploadFile(file, dto.folder);
  }

  /**
   * Generate a pre-signed URL for direct upload or download from S3
   * Use type: 'upload' for uploading files directly to S3
   * Use type: 'download' for downloading files from S3
   */
  @Post('presigned-urls')
  @ApiOperation({
    summary: 'Generate a pre-signed URL for upload or download',
    description:
      'Generate a pre-signed URL for direct S3 operations. Use type "upload" with fileName and contentType to get an upload URL. Use type "download" with key to get a download URL. The URL expires after the specified time (default: 1 hour).',
  })
  @ApiResponse({
    status: 201,
    description: 'Pre-signed URL generated successfully',
    type: PresignedUrlResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid content type or missing required fields',
  })
  @ApiResponse({
    status: 404,
    description: 'File not found (for download type)',
  })
  async generatePresignedUrl(@Body() dto: GeneratePresignedUrlDto) {
    return this.storageService.generatePresignedUrl(dto);
  }

  /**
   * List files in the bucket
   * Supports optional prefix filtering and pagination
   */
  @Get('files')
  @ApiOperation({
    summary: 'List files in the bucket',
    description:
      'List files in the S3 bucket with optional prefix filtering and pagination. Returns file metadata including key, size, last modified date, and content type.',
  })
  @ApiQuery({
    name: 'prefix',
    required: false,
    description: 'Filter files by prefix (folder path)',
    example: 'images/',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Maximum number of files to return (default: 100)',
    example: 50,
  })
  @ApiQuery({
    name: 'token',
    required: false,
    description: 'Continuation token for pagination',
  })
  @ApiResponse({
    status: 200,
    description: 'List of files retrieved successfully',
    type: ListFilesResponseDto,
  })
  async listFiles(
    @Query('prefix') prefix?: string,
    @Query('limit', new DefaultValuePipe(100), ParseIntPipe) limit?: number,
    @Query('token') token?: string,
  ) {
    return this.storageService.listFiles(prefix, limit, token);
  }

  /**
   * Get file metadata
   */
  @Get('files/:key(*)')
  @ApiOperation({
    summary: 'Get file metadata',
    description:
      'Retrieve metadata for a specific file including size, last modified date, and content type.',
  })
  @ApiParam({
    name: 'key',
    description: 'The S3 key (path) of the file',
    example: 'images/avatars/550e8400-e29b-41d4-a716-446655440000.jpg',
  })
  @ApiResponse({
    status: 200,
    description: 'File metadata retrieved successfully',
    type: FileInfoDto,
  })
  @ApiResponse({
    status: 404,
    description: 'File not found',
  })
  async getFileMetadata(@Param('key') key: string) {
    return this.storageService.getFileMetadata(key);
  }

  /**
   * Delete a file from S3
   */
  @Delete('files/:key(*)')
  @ApiOperation({
    summary: 'Delete a file from S3',
    description: 'Permanently delete a file from the S3 bucket.',
  })
  @ApiParam({
    name: 'key',
    description: 'The S3 key (path) of the file to delete',
    example: 'images/avatars/550e8400-e29b-41d4-a716-446655440000.jpg',
  })
  @ApiResponse({
    status: 200,
    description: 'File deleted successfully',
    type: DeleteFileResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'File not found',
  })
  async deleteFile(@Param('key') key: string) {
    return this.storageService.deleteFile(key);
  }
}
