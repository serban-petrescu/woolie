import { githubOidcAudience } from '@woolie/shared/constants/auth.constant';
import type { Hono } from 'hono';

import { createTaskTokenMiddleware } from '../../app/agent/middleware/task-token.middleware.ts';
import { buildAgentOrpcRouter } from '../../app/agent/routers/agent.orpc-router.ts';
import { AgentService } from '../../app/agent/services/agent.service.ts';
import { TaskTokenService } from '../../app/agent/services/task-token.service.ts';
import { buildAuthConfigOrpcRouter } from '../../app/auth-config/routers/auth-config.orpc-router.ts';
import { AgentLogService } from '../../app/common/integrations/aws/agent-log.service.ts';
import { SecretConfigService, type SecretReader } from '../../app/common/integrations/aws/secret-config.service.ts';
import { SessionStoreService } from '../../app/common/integrations/aws/session-store.service.ts';
import {
  CognitoTokenVerifierService,
  type TokenVerifier,
} from '../../app/common/integrations/cognito/cognito-token-verifier.service.ts';
import { DatabaseConnectionService } from '../../app/common/integrations/database/database-connection.service.ts';
import { type GithubAppPort, GithubAppService } from '../../app/common/integrations/github/github-app.service.ts';
import {
  type GithubOidcVerifier,
  GithubOidcVerifierService,
} from '../../app/common/integrations/github/github-oidc-verifier.service.ts';
import { createAuthenticationMiddleware } from '../../app/common/middleware/authentication.middleware.ts';
import { type ApiEnvironment, apiEnvironmentSchema } from '../../app/common/models/api-environment.model.ts';
import type { Database } from '../../app/common/models/database.model.ts';
import { EnvironmentService } from '../../app/common/services/environment.service.ts';
import { HttpAppService } from '../../app/common/services/http-app.service.ts';
import { databaseOptionsFromEnvironment } from '../../app/common/utils/database-options.util.ts';
import { mountOrpc } from '../../app/common/utils/orpc-handler.util.ts';
import { DrizzleLessonUnitOfWork } from '../../app/lessons/repositories/lesson-unit-of-work.repository.ts';
import { LessonService } from '../../app/lessons/services/lesson.service.ts';
import { SpaceRepository } from '../../app/spaces/repositories/space.repository.ts';
import { buildSpaceOrpcRouter } from '../../app/spaces/routers/space.orpc-router.ts';
import { SpaceOnboardingService } from '../../app/spaces/services/space-onboarding.service.ts';
import { SpaceService } from '../../app/spaces/services/space.service.ts';
import type { TaskDispatcher } from '../../app/tasks/models/task-dispatcher.model.ts';
import { TaskRepository } from '../../app/tasks/repositories/task.repository.ts';
import { GithubActionsDispatcherService } from '../../app/tasks/services/github-actions-dispatcher.service.ts';
import { DrizzleMailboxUnitOfWork } from '../../app/threads/repositories/mailbox-unit-of-work.repository.ts';
import { buildThreadOrpcRouter } from '../../app/threads/routers/thread.orpc-router.ts';
import { MailboxService } from '../../app/threads/services/mailbox.service.ts';
import { ThreadService } from '../../app/threads/services/thread.service.ts';
import { UserRepository } from '../../app/users/repositories/user.repository.ts';
import { buildUserOrpcRouter } from '../../app/users/routers/user.orpc-router.ts';
import { UserService } from '../../app/users/services/user.service.ts';

export interface ApiDependencies {
  environment: EnvironmentService<ApiEnvironment>;
  db: Database;
  tokenVerifier: TokenVerifier;
  taskDispatcher: TaskDispatcher;
  secrets: SecretReader;
  github: GithubAppPort;
  githubOidc: GithubOidcVerifier;
}

export function buildApiApp(deps: ApiDependencies): Hono {
  const { environment, db, tokenVerifier, taskDispatcher, secrets, github, githubOidc } = deps;
  const region = environment.get('AWS_REGION');
  const spaceService = new SpaceService(new SpaceRepository(db));
  const userService = new UserService(new UserRepository(db), new SpaceOnboardingService(spaceService));
  const unitOfWork = new DrizzleMailboxUnitOfWork(db);
  const mailboxService = new MailboxService(unitOfWork, taskDispatcher);
  const lessonService = new LessonService(new DrizzleLessonUnitOfWork(db));
  const threadService = new ThreadService({
    unitOfWork,
    mailbox: mailboxService,
    spaces: spaceService,
    lessons: lessonService,
  });
  const taskTokens = new TaskTokenService(secrets);
  const agentService = new AgentService({
    unitOfWork,
    mailbox: mailboxService,
    tokens: taskTokens,
    oidc: githubOidc,
    github,
    sessions: new SessionStoreService(environment.get('SESSION_BUCKET'), region),
    logs: new AgentLogService(environment.get('AGENT_LOG_GROUP'), region),
    secrets,
    lessons: lessonService,
    threads: threadService,
    oidcAudience: githubOidcAudience(environment.get('WOOLIE_ENV')),
  });
  const authenticated = createAuthenticationMiddleware(tokenVerifier, userService);
  const taskAuthenticated = createTaskTokenMiddleware(taskTokens);

  const app = new HttpAppService().build();
  mountOrpc(app, {
    authConfig: buildAuthConfigOrpcRouter({
      region,
      cognitoDomain: environment.get('COGNITO_DOMAIN'),
      clientId: environment.get('COGNITO_CLIENT_ID'),
    }),
    users: buildUserOrpcRouter(userService, authenticated),
    spaces: buildSpaceOrpcRouter(spaceService, authenticated),
    threads: buildThreadOrpcRouter(threadService, authenticated),
    agent: buildAgentOrpcRouter(agentService, taskAuthenticated),
  });
  return app;
}

export function buildApiAppFromEnvironment(): Hono {
  const environment = new EnvironmentService(apiEnvironmentSchema);
  const connection = new DatabaseConnectionService(databaseOptionsFromEnvironment(environment));
  const secrets = new SecretConfigService(environment.get('WOOLIE_ENV'), environment.get('AWS_REGION'));
  const github = new GithubAppService(secrets);
  return buildApiApp({
    environment,
    db: connection.db,
    tokenVerifier: new CognitoTokenVerifierService(
      environment.get('COGNITO_USER_POOL_ID'),
      environment.get('COGNITO_CLIENT_ID'),
    ),
    taskDispatcher: new GithubActionsDispatcherService(github, new TaskRepository(connection.db)),
    secrets,
    github,
    githubOidc: new GithubOidcVerifierService(),
  });
}
