import type { Hono } from 'hono';

import { buildAuthConfigOrpcRouter } from '../../app/auth-config/routers/auth-config.orpc-router.ts';
import {
  CognitoTokenVerifierService,
  type TokenVerifier,
} from '../../app/common/integrations/cognito/cognito-token-verifier.service.ts';
import { DatabaseConnectionService } from '../../app/common/integrations/database/database-connection.service.ts';
import { createAuthenticationMiddleware } from '../../app/common/middleware/authentication.middleware.ts';
import { type ApiEnvironment, apiEnvironmentSchema } from '../../app/common/models/api-environment.model.ts';
import type { Database } from '../../app/common/models/database.model.ts';
import { mountOrpc } from '../../app/common/orpc/handler.util.ts';
import { EnvironmentService } from '../../app/common/services/environment.service.ts';
import { HttpAppService } from '../../app/common/services/http-app.service.ts';
import { databaseOptionsFromEnvironment } from '../../app/common/utils/database-options.util.ts';
import { SpaceRepository } from '../../app/spaces/repositories/space.repository.ts';
import { buildSpaceOrpcRouter } from '../../app/spaces/routers/space.orpc-router.ts';
import { SpaceOnboardingService } from '../../app/spaces/services/space-onboarding.service.ts';
import { SpaceService } from '../../app/spaces/services/space.service.ts';
import type { TaskDispatcher } from '../../app/tasks/models/task-dispatcher.model.ts';
import { NoopTaskDispatcherService } from '../../app/tasks/services/noop-task-dispatcher.service.ts';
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
}

export function buildApiApp({ environment, db, tokenVerifier, taskDispatcher }: ApiDependencies): Hono {
  const spaceService = new SpaceService(new SpaceRepository(db));
  const userService = new UserService(new UserRepository(db), new SpaceOnboardingService(spaceService));
  const unitOfWork = new DrizzleMailboxUnitOfWork(db);
  const mailboxService = new MailboxService(unitOfWork, taskDispatcher);
  const threadService = new ThreadService(unitOfWork, mailboxService, spaceService);
  const authenticated = createAuthenticationMiddleware(tokenVerifier, userService);

  const app = new HttpAppService().build();
  mountOrpc(app, {
    authConfig: buildAuthConfigOrpcRouter({
      region: environment.get('AWS_REGION'),
      cognitoDomain: environment.get('COGNITO_DOMAIN'),
      clientId: environment.get('COGNITO_CLIENT_ID'),
    }),
    users: buildUserOrpcRouter(userService, authenticated),
    spaces: buildSpaceOrpcRouter(spaceService, authenticated),
    threads: buildThreadOrpcRouter(threadService, authenticated),
  });
  return app;
}

export function buildApiAppFromEnvironment(): Hono {
  const environment = new EnvironmentService(apiEnvironmentSchema);
  const connection = new DatabaseConnectionService(databaseOptionsFromEnvironment(environment));
  return buildApiApp({
    environment,
    db: connection.db,
    tokenVerifier: new CognitoTokenVerifierService(
      environment.get('COGNITO_USER_POOL_ID'),
      environment.get('COGNITO_CLIENT_ID'),
    ),
    taskDispatcher: new NoopTaskDispatcherService(),
  });
}
