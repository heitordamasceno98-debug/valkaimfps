(() => {
  const inFlight = new Set();
  let loading = false;

  function enviarFila() {
    if (loading) return;
    loading = true;
    chrome.runtime.sendMessage({ type: "GET_PENDING" }, response => {
      loading = false;
      if (chrome.runtime.lastError || !Array.isArray(response?.queue)) return;

      for (const item of response.queue) {
        if (!item?.captureId || !item?.payload || inFlight.has(item.captureId)) continue;
        inFlight.add(item.captureId);
        window.postMessage({
          source: "valkaim-valox-extension",
          type: "IMPORT_VALOX_RESULT",
          captureId: item.captureId,
          payload: item.payload
        }, window.location.origin);
      }
    });
  }

  window.addEventListener("message", event => {
    if (event.source !== window || event.origin !== window.location.origin) return;
    const message = event.data || {};

    if (message.source === "valkaim-app" && message.type === "VALOX_BRIDGE_READY") {
      enviarFila();
      return;
    }

    if (message.source === "valkaim-app" && message.type === "VALOX_RESULT_ACK") {
      const captureId = String(message.captureId || "");
      if (!captureId || !inFlight.has(captureId)) return;
      chrome.runtime.sendMessage({
        type: "ACK_CAPTURE",
        captureId,
        status: message.status,
        message: message.message
      }, () => {
        if (chrome.runtime.lastError) return;
        inFlight.delete(captureId);
      });
    }
  });

  chrome.runtime.onMessage.addListener(message => {
    if (message?.type === "VALOX_QUEUE_UPDATED") enviarFila();
  });
})();
