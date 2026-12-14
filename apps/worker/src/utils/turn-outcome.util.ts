interface AssistantLike {
  role: string;
  stopReason?: string;
  errorMessage?: string;
}

// Pi ends a run with stopReason "error" instead of throwing when the model call fails; the turn must fail too.
export function modelErrorOf(messages: readonly unknown[]): string | undefined {
  const last = [...messages].reverse().find((message): message is AssistantLike => isAssistant(message));
  if (last?.stopReason !== 'error') {
    return undefined;
  }
  return last.errorMessage ?? 'the model call failed';
}

function isAssistant(message: unknown): message is AssistantLike {
  return typeof message === 'object' && message !== null && (message as { role?: unknown }).role === 'assistant';
}
