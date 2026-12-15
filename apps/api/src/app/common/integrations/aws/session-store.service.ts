import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import { SESSION_URL_TTL_SECONDS } from '../../../agent/constants/agent.constant.ts';
import { sessionKeyFor } from '../../../agent/utils/session-key.util.ts';

export interface SessionUrls {
  // Where the worker writes this turn's session; always a new object, so a failed turn never corrupts history.
  uploadUrl: string;
  uploadKey: string;
  // The previous turn's session, if the thread has one.
  downloadUrl: string | undefined;
}

export interface SessionStore {
  urlsFor(threadId: string, taskId: string, previousKey: string | undefined): Promise<SessionUrls>;
  // A read-only URL for a session a finished turn recorded; reflection reads other threads' transcripts this way.
  downloadUrlFor(sessionKey: string): Promise<string>;
}

// The worker has no AWS credentials; it reads and writes sessions only through these short-lived URLs.
export class SessionStoreService implements SessionStore {
  private readonly s3: S3Client;
  private readonly bucket: string;

  constructor(bucket: string, region: string) {
    this.bucket = bucket;
    this.s3 = new S3Client({ region });
  }

  async urlsFor(threadId: string, taskId: string, previousKey: string | undefined): Promise<SessionUrls> {
    const uploadKey = sessionKeyFor(threadId, taskId);
    const uploadUrl = await getSignedUrl(
      this.s3,
      new PutObjectCommand({ Bucket: this.bucket, Key: uploadKey, ContentType: 'application/x-ndjson' }),
      { expiresIn: SESSION_URL_TTL_SECONDS },
    );
    const downloadUrl = previousKey
      ? await getSignedUrl(this.s3, new GetObjectCommand({ Bucket: this.bucket, Key: previousKey }), {
          expiresIn: SESSION_URL_TTL_SECONDS,
        })
      : undefined;
    return { uploadUrl, uploadKey, downloadUrl };
  }

  downloadUrlFor(sessionKey: string): Promise<string> {
    return getSignedUrl(this.s3, new GetObjectCommand({ Bucket: this.bucket, Key: sessionKey }), {
      expiresIn: SESSION_URL_TTL_SECONDS,
    });
  }
}
