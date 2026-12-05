const QUEUE_KEY = "valoxPendingResults";
const META_KEY = "valoxSyncMeta";
const DIAG_KEY = "valoxNetworkDiagnostics";
const VALKAIM_URL = "https://valkaimfps.vercel.app/";

async function readState() {
  const stored = await chrome.storage.local.get([QUEUE_KEY, META_KEY, DIAG_KEY]);
  return {
    queue: Array.isArray(stored[QUEUE_KEY]) ? stored[QUEUE_KEY] : [],
    meta: stored[META_KEY] && typeof stored[META_KEY] === "object" ? stored[META_KEY] : {
      capturedCount: 0,
      lastCapture: null,
      lastError: ""
    },
    diagnostics: stored[DIAG_KEY] && typeof stored[DIAG_KEY] === "object" ? stored[DIAG_KEY] : {
      responseCount: 0,
      candidateCount: 0,
      last: null,
      recent: []
    }
  };
}

async function notifyOpenValkAim() {
  const tabs = await chrome.tabs.query({ url: ["https://valkaimfps.vercel.app/*"] });
  await Promise.all(tabs.filter(tab => Number.isInteger(tab.id)).map(async tab => {
    try {
      await chrome.tabs.sendMessage(tab.id, { type: "VALOX_QUEUE_UPDATED" });
    } catch {
      // A tab may have navigated or its content script may not be ready yet.
    }
  }));
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== "string") return false;

  if (message.type === "CAPTURE_VALOX_RESULT") {
    (async () => {
      const payload = message.payload;
      if (
        !payload ||
        typeof payload.captureId !== "string" ||
        !payload.parsed ||
        typeof payload.parsed.name !== "string" ||
        !Number.isFinite(Number(payload.parsed.score)) ||
        Number(payload.parsed.score) < 0
      ) {
        sendResponse({ ok: false, error: "Dados do resultado incompletos." });
        return;
      }

      const { queue, meta } = await readState();
      const alreadyQueued = queue.some(item => item.captureId === payload.captureId);
      if (!alreadyQueued) {
        queue.push({
          captureId: payload.captureId,
          capturedAt: payload.capturedAt || new Date().toISOString(),
          payload
        });
        meta.capturedCount = (Number(meta.capturedCount) || 0) + 1;
        meta.lastCapture = {
          name: payload.parsed.name,
          score: Number(payload.parsed.score),
          capturedAt: payload.capturedAt || new Date().toISOString()
        };
        meta.lastError = "";
        await chrome.storage.local.set({ [QUEUE_KEY]: queue, [META_KEY]: meta });
        await notifyOpenValkAim();
      }
      sendResponse({ ok: true, queued: true, duplicate: alreadyQueued });
    })().catch(error => sendResponse({ ok: false, error: String(error?.message || error) }));
    return true;
  }

  if (message.type === "VALOX_API_DIAGNOSTIC") {
    (async () => {
      const senderUrl = String(sender.url || "");
      if (!/^https:\/\/(?:[a-z0-9-]+\.)*valox\.gg\//i.test(senderUrl)) {
        sendResponse({ ok: false, error: "Origem do diagnóstico não reconhecida." });
        return;
      }
      const stored = await chrome.storage.local.get(DIAG_KEY);
      const diagnostics = stored[DIAG_KEY] && typeof stored[DIAG_KEY] === "object"
        ? stored[DIAG_KEY]
        : { responseCount: 0, candidateCount: 0, last: null, recent: [] };
      const incoming = message.diagnostic && typeof message.diagnostic === "object"
        ? message.diagnostic
        : {};
      const safeDiagnostic = {
        path: String(incoming.path || "").slice(0, 180),
        method: String(incoming.method || "GET").slice(0, 12),
        kind: String(incoming.kind || "response").slice(0, 12),
        root: String(incoming.root || "unknown").slice(0, 12),
        keys: Array.isArray(incoming.keys)
          ? incoming.keys.filter(key => typeof key === "string").slice(0, 40).map(key => key.slice(0, 60))
          : [],
        structure: Array.isArray(incoming.structure)
          ? incoming.structure.filter(path => typeof path === "string").slice(0, 140).map(path => path.slice(0, 120))
          : [],
        count: Math.max(0, Number(incoming.count) || 0),
        candidateCount: Math.max(0, Number(incoming.candidateCount) || 0),
        at: String(incoming.at || new Date().toISOString())
      };
      diagnostics.responseCount = (Number(diagnostics.responseCount) || 0) + 1;
      diagnostics.candidateCount = (Number(diagnostics.candidateCount) || 0) + safeDiagnostic.candidateCount;
      diagnostics.last = safeDiagnostic;
      diagnostics.recent = [safeDiagnostic, ...(Array.isArray(diagnostics.recent) ? diagnostics.recent : [])].slice(0, 12);
      await chrome.storage.local.set({ [DIAG_KEY]: diagnostics });
      sendResponse({ ok: true });
    })().catch(error => sendResponse({ ok: false, error: String(error?.message || error) }));
    return true;
  }

  if (message.type === "GET_PENDING") {
    readState()
      .then(({ queue }) => sendResponse({ queue }))
      .catch(error => sendResponse({ queue: [], error: String(error?.message || error) }));
    return true;
  }

  if (message.type === "ACK_CAPTURE") {
    (async () => {
      const { queue, meta } = await readState();
      const captureId = String(message.captureId || "");
      const status = String(message.status || "");
      if (status === "saved" || status === "duplicate") {
        const nextQueue = queue.filter(item => item.captureId !== captureId);
        await chrome.storage.local.set({ [QUEUE_KEY]: nextQueue, [META_KEY]: meta });
        sendResponse({ ok: true, pending: nextQueue.length });
      } else {
        meta.lastError = String(message.message || "O ValkAim não conseguiu importar um resultado.");
        await chrome.storage.local.set({ [META_KEY]: meta });
        sendResponse({ ok: false, pending: queue.length, error: meta.lastError });
      }
    })().catch(error => sendResponse({ ok: false, error: String(error?.message || error) }));
    return true;
  }

  if (message.type === "GET_STATUS") {
    readState()
      .then(({ queue, meta, diagnostics }) => sendResponse({
        pending: queue.length,
        capturedCount: Number(meta.capturedCount) || 0,
        lastCapture: meta.lastCapture || null,
        lastError: meta.lastError || "",
        diagnostics
      }))
      .catch(error => sendResponse({ pending: 0, capturedCount: 0, lastCapture: null, lastError: String(error?.message || error) }));
    return true;
  }

  if (message.type === "OPEN_VALKAIM") {
    chrome.tabs.create({ url: VALKAIM_URL });
    sendResponse({ ok: true });
    return false;
  }

  return false;
});
