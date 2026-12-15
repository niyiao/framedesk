// Dev-only network fault injection for the urql client (e2e scenarios A & C
// and live review demos). Rules and the request log live on
// window.__framedeskSim so Playwright (or a reviewer's console) can drive them.

export type SimFault =
  | { kind: "delay-response"; delayMs: number }
  | { kind: "timeout"; timeoutMs: number };

export type SimRule = {
  operationName: string;
  /** every listed key must equal the request's variable to match */
  variables?: Record<string, unknown>;
  fault: SimFault;
};

// One entry per faulted request, appended once the fault has played out:
// delivery time for delay-response, withholding time for timeout. Unfaulted
// requests are logged as "seen" when they leave toward the server.
export type SimLogEntry = {
  operationName: string;
  variables: Record<string, unknown> | null;
  fault: SimFault["kind"] | "seen";
  at: number;
};

// removeRule target: a rule is removed when its operationName matches and its
// variables agree on every listed key — omitting variables removes every
// rule for that operation.
export type SimRuleTarget = Pick<SimRule, "operationName" | "variables">;

export type SimHandle = {
  addRule: (rule: SimRule) => void;
  removeRule: (target: SimRuleTarget) => void;
  clearRules: () => void;
  getRules: () => SimRule[];
  getLog: () => SimLogEntry[];
};

const SIM_RULE_LIMIT = 8;
const SIM_LOG_LIMIT = 100;

const simRules: SimRule[] = [];
const simLog: SimLogEntry[] = [];

function addRule(rule: SimRule): void {
  simRules.push(rule);
  while (simRules.length > SIM_RULE_LIMIT) {
    simRules.shift();
  }
}

function removeRule(target: SimRuleTarget): void {
  for (let index = simRules.length - 1; index >= 0; index--) {
    const rule = simRules[index];
    if (rule.operationName !== target.operationName) {
      continue;
    }
    const matches = Object.entries(target.variables ?? {}).every(
      ([key, value]) => rule.variables?.[key] === value,
    );
    if (matches) {
      simRules.splice(index, 1);
    }
  }
}

function log(entry: SimLogEntry): void {
  simLog.push(entry);
  while (simLog.length > SIM_LOG_LIMIT) {
    simLog.shift();
  }
}

function logSeen(operation: {
  operationName: string | null;
  variables: Record<string, unknown> | null;
}): void {
  log({
    operationName: operation.operationName ?? "anonymous",
    variables: operation.variables,
    fault: "seen",
    at: Date.now(),
  });
}

type GraphqlRequestBody = {
  operationName?: string | null;
  variables?: Record<string, unknown> | null;
};

function readOperation(init: RequestInit | undefined): {
  name: string | null;
  variables: Record<string, unknown> | null;
} {
  try {
    const body =
      typeof init?.body === "string"
        ? (JSON.parse(init.body) as GraphqlRequestBody)
        : null;
    return {
      name: typeof body?.operationName === "string" ? body.operationName : null,
      variables: body?.variables ?? null,
    };
  } catch {
    return { name: null, variables: null };
  }
}

function matchesRule(
  rule: SimRule,
  name: string,
  variables: Record<string, unknown> | null,
): boolean {
  if (rule.operationName !== name) {
    return false;
  }
  return Object.entries(rule.variables ?? {}).every(
    ([key, value]) => variables?.[key] === value,
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

// The urql client's fetch (preferGetMethod stays false so every operation is a
// JSON POST simFetch can read). Matched requests are still forwarded to the
// server — the fault only controls when (or whether) the response reaches urql.
export const simFetch: typeof fetch = async (input, init) => {
  const { name, variables } = readOperation(init);
  const rule =
    name === null
      ? null
      : (simRules.find((candidate) =>
          matchesRule(candidate, name, variables),
        ) ?? null);

  if (!name || !rule) {
    logSeen({ operationName: name, variables });
    return globalThis.fetch(input, init);
  }

  // forward without the abort signal: urql tears requests down on unmount,
  // but a simulated late or lost response must still complete server-side
  const response = await globalThis.fetch(input, {
    ...init,
    signal: undefined,
  });

  if (rule.fault.kind === "delay-response") {
    await sleep(rule.fault.delayMs);
    log({
      operationName: name,
      variables,
      fault: "delay-response",
      at: Date.now(),
    });
    return response;
  }

  await sleep(rule.fault.timeoutMs);
  log({
    operationName: name,
    variables,
    fault: "timeout",
    at: Date.now(),
  });
  throw new Error(
    `simulated timeout: the ${name} response never reached the client`,
  );
};

declare global {
  interface Window {
    __framedeskSim?: SimHandle;
  }
}

if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
  window.__framedeskSim = {
    addRule,
    removeRule,
    clearRules: () => {
      simRules.length = 0;
    },
    getRules: () => [...simRules],
    getLog: () => [...simLog],
  };
}
