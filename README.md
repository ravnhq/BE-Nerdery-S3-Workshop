# S3 Workshop Demo API

A NestJS application demonstrating AWS S3 integration patterns.

## Features

- File upload via buffer (multipart/form-data)
- Unified pre-signed URL generation for uploads and downloads
- File listing with pagination
- File deletion
- File metadata retrieval
- File type and size validation
- Swagger/OpenAPI documentation

## Prerequisites

- Node.js 18+
- AWS Account with S3 access
- Configured S3 bucket with CORS (see setup guide)

## Installation

```bash
npm install
```

## Configuration

1. Copy the example environment file:

```bash
cp .env.example .env
```

2. Update `.env` with your AWS credentials:

```env
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
AWS_REGION=us-east-1
S3_BUCKET_NAME=your-bucket-name
PORT=3000
PRESIGNED_URL_EXPIRATION=3600
```

## Running the Application

```bash
# Development mode
npm run start:dev

# Production mode
npm run build
npm run start:prod
```

## API Documentation

Swagger UI is available at `http://localhost:3000/api` when the application is running.

## API Endpoints

### Upload File (Buffer)

```bash
POST /storage/files
Content-Type: multipart/form-data

# Example with curl:
curl -X POST http://localhost:3000/storage/files \
  -F "file=@./test-image.jpg" \
  -F "folder=uploads"
```

### Generate Pre-signed URL (Unified Endpoint)

Use this endpoint to generate pre-signed URLs for both uploads and downloads.

#### For Upload

```bash
POST /storage/presigned-urls
Content-Type: application/json

{
  "type": "upload",
  "fileName": "document.pdf",
  "contentType": "application/pdf",
  "folder": "documents",
  "expiresIn": 3600
}

# Example with curl:
curl -X POST http://localhost:3000/storage/presigned-urls \
  -H "Content-Type: application/json" \
  -d '{"type":"upload","fileName":"test.pdf","contentType":"application/pdf"}'
```

#### For Download

```bash
POST /storage/presigned-urls
Content-Type: application/json

{
  "type": "download",
  "key": "documents/abc123-document.pdf",
  "expiresIn": 3600
}

# Example with curl:
curl -X POST http://localhost:3000/storage/presigned-urls \
  -H "Content-Type: application/json" \
  -d '{"type":"download","key":"documents/abc123-document.pdf"}'
```

### List Files

```bash
GET /storage/files
GET /storage/files?prefix=documents/
GET /storage/files?prefix=documents/&limit=20
GET /storage/files?token=nextPageToken

# Example with curl:
curl http://localhost:3000/storage/files?prefix=uploads/
```

### Get File Metadata

```bash
GET /storage/files/:key

# Example with curl:
curl http://localhost:3000/storage/files/uploads/abc123-image.jpg
```

### Delete File

```bash
DELETE /storage/files/:key

# Example with curl:
curl -X DELETE http://localhost:3000/storage/files/uploads/abc123-image.jpg
```

## Testing with Pre-signed URLs

After generating an upload URL, you can upload directly to S3:

```bash
# Get the pre-signed URL
URL=$(curl -s -X POST http://localhost:3000/storage/presigned-urls \
  -H "Content-Type: application/json" \
  -d '{"type":"upload","fileName":"test.txt","contentType":"text/plain"}' | jq -r '.url')

# Upload directly to S3 using the pre-signed URL
curl -X PUT "$URL" \
  -H "Content-Type: text/plain" \
  -d "Hello, S3!"
```

## Allowed File Types

- Images: `image/jpeg`, `image/png`, `image/gif`, `image/webp`
- Documents: `application/pdf`, `text/plain`, `application/json`

File type validation is enforced for both direct uploads and pre-signed URL generation.

## File Size Limit

Maximum file size: 10MB

## Project Structure

```
src/
├── common/
│   └── config/
│       └── s3.config.ts          # S3 client factory
├── modules/
│   └── storage/
│       ├── dto/
│       │   ├── file-info.dto.ts      # File info and list response DTOs
│       │   ├── presigned-url.dto.ts  # Presigned URL DTOs (unified)
│       │   ├── upload-file.dto.ts    # Upload file DTO
│       │   └── index.ts
│       ├── storage.module.ts
│       ├── storage.controller.ts
│       └── storage.service.ts
├── app.module.ts
└── main.ts
```
