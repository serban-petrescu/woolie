import { SECRET_NAMES } from '@woolie/shared/constants/secret.constant';
import { SignJWT, importPKCS8 } from 'jose';
import { createPrivateKey } from 'node:crypto';
import { z } from 'zod';

import {
  GITHUB_API_URL,
  GITHUB_API_VERSION,
  GITHUB_APP_JWT_BACKDATE_SECONDS,
  GITHUB_APP_JWT_TTL_SECONDS,
} from '../../constants/github.constant.ts';
import {
  type GithubWorkerSecret,
  githubAppSecretSchema,
  githubWorkerSecretSchema,
} from '../../models/secret-config.model.ts';
import type { SecretReader } from '../aws/secret-config.service.ts';

const installationTokenSchema = z.object({ token: z.string(), expires_at: z.string() });
const dispatchResponseSchema = z.object({ workflow_run_id: z.number() });

export interface InstallationToken {
  token: string;
  expiresAt: string;
}

export interface GithubAppPort {
  worker(): Promise<GithubWorkerSecret>;
  installationToken(permissions: Record<string, 'read' | 'write'>): Promise<InstallationToken>;
  dispatchWorkflow(token: string, inputs: Record<string, string>): Promise<string>;
}

export class GithubAppService implements GithubAppPort {
  private readonly secrets: SecretReader;

  constructor(secrets: SecretReader) {
    this.secrets = secrets;
  }

  worker(): Promise<GithubWorkerSecret> {
    return this.secrets.read(SECRET_NAMES.githubWorker, githubWorkerSecretSchema);
  }

  // Scoped to the single worker repository and only the permissions the caller names.
  async installationToken(permissions: Record<string, 'read' | 'write'>): Promise<InstallationToken> {
    const worker = await this.worker();
    const response = await this.request(
      `/app/installations/${worker.installationId}/access_tokens`,
      await this.appJwt(),
      {
        method: 'POST',
        body: JSON.stringify({ repository_ids: [Number(worker.repositoryId)], permissions }),
      },
    );
    const parsed = installationTokenSchema.parse(await response.json());
    return { token: parsed.token, expiresAt: parsed.expires_at };
  }

  async dispatchWorkflow(token: string, inputs: Record<string, string>): Promise<string> {
    const worker = await this.worker();
    const response = await this.request(
      `/repos/${worker.owner}/${worker.repository}/actions/workflows/${worker.workflow}/dispatches`,
      token,
      { method: 'POST', body: JSON.stringify({ ref: worker.ref, inputs }) },
    );
    return String(dispatchResponseSchema.parse(await response.json()).workflow_run_id);
  }

  private async appJwt(): Promise<string> {
    const app = await this.secrets.read(SECRET_NAMES.githubApp, githubAppSecretSchema);
    // GitHub issues PKCS#1 keys; jose signs with PKCS#8, so the key is converted once per call.
    const pkcs8 = createPrivateKey(app.privateKey).export({ type: 'pkcs8', format: 'pem' });
    const now = Math.floor(Date.now() / 1000);
    return new SignJWT({})
      .setProtectedHeader({ alg: 'RS256' })
      .setIssuer(app.appId)
      .setIssuedAt(now - GITHUB_APP_JWT_BACKDATE_SECONDS)
      .setExpirationTime(now + GITHUB_APP_JWT_TTL_SECONDS)
      .sign(await importPKCS8(pkcs8, 'RS256'));
  }

  private async request(path: string, bearer: string, init: RequestInit): Promise<Response> {
    const response = await fetch(`${GITHUB_API_URL}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${bearer}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': GITHUB_API_VERSION,
        'content-type': 'application/json',
      },
    });
    if (!response.ok) {
      throw new Error(`GitHub ${init.method ?? 'GET'} ${path} returned ${String(response.status)}`);
    }
    return response;
  }
}
