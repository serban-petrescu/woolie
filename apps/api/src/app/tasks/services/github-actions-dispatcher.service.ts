import { DISPATCH_INSTALLATION_PERMISSIONS } from '../../common/constants/github.constant.ts';
import type { GithubAppPort } from '../../common/integrations/github/github-app.service.ts';
import type { TaskDispatcher } from '../models/task-dispatcher.model.ts';
import type { TaskRepositoryPort } from '../models/task-repository.model.ts';
import type { Task } from '../models/task.model.ts';

// Runs each task as a GitHub Actions job. Only the task id crosses into GitHub; the run proves its
// identity back to the API with an OIDC token, so no Woolie credential is ever passed to the workflow.
export class GithubActionsDispatcherService implements TaskDispatcher {
  private readonly github: GithubAppPort;
  private readonly tasks: TaskRepositoryPort;

  constructor(github: GithubAppPort, tasks: TaskRepositoryPort) {
    this.github = github;
    this.tasks = tasks;
  }

  async dispatch(task: Task): Promise<void> {
    const { token } = await this.github.installationToken(DISPATCH_INSTALLATION_PERMISSIONS);
    const runId = await this.github.dispatchWorkflow(token, { task_id: task.id });
    await this.tasks.recordProviderRun(task.id, runId);
  }
}
