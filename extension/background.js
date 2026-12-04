const QUEUE_KEY = "valoxPendingResults";
const META_KEY = "valoxSyncMeta";
const VALKAIM_URL = "https://valkaimfps.vercel.app/";

async function readState() {
  const stored = await chrome.storage.local.get([QUEUE_KEY, META_KEY]);
  return {
    queue: Array.isArray(stored[QUEUE_KEY]) ? stored[QUEUE_KEY] : [],
    meta: stored[META_KEY] && typeof stored[META_KEY] === "object" ? stored[META_KEY] : {
      capturedCount: 0,
      lastCapture: null,
      lastError: ""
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
      .then(({ queue, meta }) => sendResponse({
        pending: queue.length,
        capturedCount: Number(meta.capturedCount) || 0,
        lastCapture: meta.lastCapture || null,
        lastError: meta.lastError || ""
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
