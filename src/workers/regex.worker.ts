/**
 * Regex evaluation worker.
 *
 * Runs user-supplied regular expressions off the main thread so a
 * catastrophic-backtracking pattern cannot freeze the tab. The main thread
 * terminates this worker if it does not answer within its timeout.
 */

export interface RegexWorkerRequest {
  id: number;
  pattern: string;
  flags: string;
  text: string;
  replacement: string;
  maxMatches: number;
}

export interface RegexWorkerMatch {
  index: number;
  text: string;
  groups: (string | undefined)[];
}

export interface RegexWorkerResponse {
  id: number;
  matches: RegexWorkerMatch[];
  truncated: boolean;
  replaced: string;
  error: string | null;
  timeMs: number;
}

self.onmessage = (event: MessageEvent<RegexWorkerRequest>) => {
  const { id, pattern, flags, text, replacement, maxMatches } = event.data;
  const start = performance.now();
  const response: RegexWorkerResponse = {
    id,
    matches: [],
    truncated: false,
    replaced: text,
    error: null,
    timeMs: 0,
  };

  try {
    const regex = new RegExp(pattern, flags);
    if (regex.global || regex.sticky) {
      let match: RegExpExecArray | null;
      while ((match = regex.exec(text)) !== null) {
        if (response.matches.length >= maxMatches) {
          response.truncated = true;
          break;
        }
        response.matches.push({ index: match.index, text: match[0], groups: match.slice(1) });
        // Prevent infinite loops on zero-width matches (advance by a full code point in unicode mode).
        if (match[0].length === 0) {
          const cp = text.codePointAt(regex.lastIndex);
          regex.lastIndex += regex.unicode && cp !== undefined && cp > 0xffff ? 2 : 1;
        }
      }
    } else {
      const match = regex.exec(text);
      if (match) response.matches.push({ index: match.index, text: match[0], groups: match.slice(1) });
    }

    try {
      response.replaced = text.replace(new RegExp(pattern, flags), replacement);
    } catch (err) {
      response.replaced = `Replacement error: ${err instanceof Error ? err.message : String(err)}`;
    }
  } catch (err) {
    response.error = err instanceof Error ? err.message : 'Invalid regular expression';
  }

  response.timeMs = performance.now() - start;
  (self as unknown as { postMessage: (msg: RegexWorkerResponse) => void }).postMessage(response);
};
