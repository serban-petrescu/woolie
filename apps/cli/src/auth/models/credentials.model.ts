import { z } from 'zod';

export const storedCredentialsSchema = z.object({
  apiUrl: z.url(),
  cognitoDomain: z.url(),
  clientId: z.string(),
  idToken: z.string(),
  refreshToken: z.string(),
  expiresAt: z.number(),
});

export type StoredCredentials = z.infer<typeof storedCredentialsSchema>;

export interface TokenSet {
  idToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface OAuthClientConfig {
  cognitoDomain: string;
  clientId: string;
}

export interface CredentialsStore {
  read(): StoredCredentials | undefined;
  write(credentials: StoredCredentials): void;
  clear(): void;
}

export interface TokenRefresher {
  refresh(refreshToken: string): Promise<TokenSet>;
}
