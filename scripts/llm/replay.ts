/**
 * A client that answers from a recording instead of a provider. It is how the
 * generator is tested and demonstrated without spending a token: the recorded
 * replies are handed out in order, and running past the end is an error, so a
 * pipeline that asks for more replies than were recorded fails loudly.
 */
import type { LlmClient, LlmRequest, LlmResult } from "./types";

export function replayClient(
  replies: string[],
  label = "replay",
): LlmClient & { requests: LlmRequest[] } {
  const requests: LlmRequest[] = [];
  return {
    requests,
    generate(request): Promise<LlmResult> {
      requests.push(request);
      const text = replies[requests.length - 1];
      if (text === undefined) {
        return Promise.reject(
          new Error("the recording has no reply number " + String(requests.length)),
        );
      }
      return Promise.resolve({ text, provider: label, model: "recorded" });
    },
  };
}
