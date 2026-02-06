import {
  Injectable,
  Inject,
  NotFoundException,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';
import { S3_CLIENT } from '../../common/config/s3.config';
import { sanitizeForMetadata } from '../../common/utils/string.utils';
import {
  UploadResponseDto,
  GenerateUploadUrlDto,
  GenerateDownloadUrlDto,
  GeneratePresignedUrlDto,
  PresignedUrlType,
  PresignedUrlResponseDto,
} from './dto';

// File size limit: 10MB - exported for use in FileInterceptor decorator
export const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Allowed MIME types
export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'application/json',
];

export interface FileInfo {
  key: string;
  size: number;
  lastModified: Date;
  contentType?: string;
}

export interface ListFilesResult {
  files: FileInfo[];
  hasMore: boolean;
  nextToken?: string;
}

@Injectable()
export class StorageService {
  private readonly bucketName: string;
  private readonly defaultExpiration: number;

  constructor(@Inject(S3_CLIENT) private readonly s3Client: S3Client) {
    this.bucketName = process.env.S3_BUCKET_NAME || '';
    this.defaultExpiration = parseInt(
      process.env.PRESIGNED_URL_EXPIRATION || '3600',
      10,
    );

    if (!this.bucketName) {
      throw new Error('S3_BUCKET_NAME environment variable is not set');
    }
  }

  /**
   * Upload a file directly to S3 using buffer (server-side upload)
   */
  async uploadFile(
    file: Express.Multer.File,
    folder?: string,
  ): Promise<UploadResponseDto> {
    this.validateFile(file);
    const key = this.generateKey(file.originalname, folder);

    try {
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        Metadata: {
          originalName: sanitizeForMetadata(file.originalname),
          uploadedAt: new Date().toISOString(),
        },
      });

      await this.s3Client.send(command);

      return {
        key,
        url: await this.getObjectUrl(key),
        bucket: this.bucketName,
        size: file.size,
        contentType: file.mimetype,
      };
    } catch (error) {
      console.error('Error uploading file to S3:', error);
      throw new InternalServerErrorException(
        'Failed to upload file to storage',
      );
    }
  }

  /**
   * Generate a pre-signed URL for direct client upload to S3
   */
  async generateUploadUrl(
    dto: GenerateUploadUrlDto,
  ): Promise<PresignedUrlResponseDto> {
    this.validateContentType(dto.contentType);
    const key = this.generateKey(dto.fileName, dto.folder);
    const expiresIn = dto.expiresIn || this.defaultExpiration;

    try {
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        ContentType: dto.contentType,
      });

      const url = await getSignedUrl(this.s3Client, command, { expiresIn });

      return {
        url,
        key,
        expiresIn,
        expiresAt: new Date(Date.now() + expiresIn * 1000),
      };
    } catch (error) {
      console.error('Error generating upload URL:', error);
      throw new InternalServerErrorException('Failed to generate upload URL');
    }
  }

  /**
   * Generate a pre-signed URL for downloading a file from S3
   */
  async generateDownloadUrl(
    dto: GenerateDownloadUrlDto,
  ): Promise<PresignedUrlResponseDto> {
    const expiresIn = dto.expiresIn || this.defaultExpiration;

    // First, verify the file exists
    await this.verifyFileExists(dto.key);

    try {
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: dto.key,
      });

      const url = await getSignedUrl(this.s3Client, command, { expiresIn });

      return {
        url,
        key: dto.key,
        expiresIn,
        expiresAt: new Date(Date.now() + expiresIn * 1000),
      };
    } catch (error) {
      console.error('Error generating download URL:', error);
      throw new InternalServerErrorException('Failed to generate download URL');
    }
  }

  /**
   * Generate a pre-signed URL for upload or download (unified endpoint)
   */
  async generatePresignedUrl(
    dto: GeneratePresignedUrlDto,
  ): Promise<PresignedUrlResponseDto> {
    if (dto.type === PresignedUrlType.UPLOAD) {
      return this.generateUploadUrl({
        fileName: dto.fileName!,
        contentType: dto.contentType!,
        folder: dto.folder,
        expiresIn: dto.expiresIn,
      });
    } else {
      return this.generateDownloadUrl({
        key: dto.key!,
        expiresIn: dto.expiresIn,
      });
    }
  }

  /**
   * List files in the bucket with optional prefix filter
   */
  async listFiles(
    prefix?: string,
    maxKeys = 100,
    continuationToken?: string,
  ): Promise<ListFilesResult> {
    try {
      const command = new ListObjectsV2Command({
        Bucket: this.bucketName,
        Prefix: prefix,
        MaxKeys: maxKeys,
        ContinuationToken: continuationToken,
      });

      const response = await this.s3Client.send(command);

      const files: FileInfo[] = (response.Contents || []).map((obj) => ({
        key: obj.Key || '',
        size: obj.Size || 0,
        lastModified: obj.LastModified || new Date(),
      }));

      return {
        files,
        hasMore: response.IsTruncated || false,
        nextToken: response.NextContinuationToken,
      };
    } catch (error) {
      console.error('Error listing files:', error);
      throw new InternalServerErrorException('Failed to list files');
    }
  }

  /**
   * Delete a file from S3
   */
  async deleteFile(key: string): Promise<{ deleted: boolean; key: string }> {
    // First, verify the file exists
    await this.verifyFileExists(key);

    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      await this.s3Client.send(command);

      return { deleted: true, key };
    } catch (error) {
      console.error('Error deleting file:', error);
      throw new InternalServerErrorException('Failed to delete file');
    }
  }

  /**
   * Get file metadata
   */
  async getFileMetadata(key: string): Promise<FileInfo> {
    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      const response = await this.s3Client.send(command);

      return {
        key,
        size: response.ContentLength || 0,
        lastModified: response.LastModified || new Date(),
        contentType: response.ContentType,
      };
    } catch (error: any) {
      if (
        error.name === 'NotFound' ||
        error.$metadata?.httpStatusCode === 404
      ) {
        throw new NotFoundException(`File not found: ${key}`);
      }
      console.error('Error getting file metadata:', error);
      throw new InternalServerErrorException('Failed to get file metadata');
    }
  }

  /**
   * Verify that a file exists in S3
   */
  private async verifyFileExists(key: string): Promise<void> {
    await this.getFileMetadata(key);
  }

  private generateKey(fileName: string, folder?: string): string {
    const uuid = uuidv4();
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
    const key = `${uuid}-${sanitizedFileName}`;

    return folder ? `${folder}/${key}` : key;
  }

  private getObjectUrl(key: string): Promise<string> {
    const getCommand = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    });
    return getSignedUrl(this.s3Client, getCommand, { expiresIn: 60 });
  }

  /**
   * Validate that a MIME type is allowed
   */
  validateFileType(mimeType: string): void {
    if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
      throw new BadRequestException(
        `Invalid file type. Allowed types: ${ALLOWED_MIME_TYPES.join(', ')}`,
      );
    }
  }

  /**
   * Validate an uploaded file (checks existence and type)
   */
  validateFile(file: Express.Multer.File | undefined): void {
    if (!file) {
      throw new BadRequestException('No file provided');
    }
    this.validateFileType(file.mimetype);
  }

  /**
   * Validate content type for presigned upload URL
   */
  validateContentType(contentType: string): void {
    if (!ALLOWED_MIME_TYPES.includes(contentType)) {
      throw new BadRequestException(
        `Invalid content type. Allowed types: ${ALLOWED_MIME_TYPES.join(', ')}`,
      );
    }
  }
}
