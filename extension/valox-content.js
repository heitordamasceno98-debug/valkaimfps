(() => {
  let lastFingerprint = "";

  function parseLocalizedNumber(raw, integer = false) {
    if (!raw) return null;
    const cleaned = String(raw).trim().replace(/\s/g, "");
    const normalized = integer ? cleaned.replace(/[.,]/g, "") : cleaned.replace(",", ".");
    const value = Number(normalized);
    return Number.isFinite(value) ? value : null;
  }

  function metricAfter(text, labelPattern) {
    const expression = new RegExp(
      labelPattern.source + "[\\s\\S]{0,70}?(\\d+(?:[.,]\\d+)?)\\s*(%|ms)?",
      "ig"
    );
    let match;
    let lastMatch = null;
    while ((match = expression.exec(text)) !== null) lastMatch = match;
    return lastMatch ? parseLocalizedNumber(lastMatch[1], false) : null;
  }

  function extractResult() {
    const bodyText = document.body?.innerText || "";
    if (!/COMMUNITY\s+EXERCISE\s+COMPLETE/i.test(bodyText)) return null;

    const scoreMatch =
      bodyText.match(/(?:^|\n)\s*([0-9][0-9,.\s]*)\s*(?:\r?\n)+\s*Points\b/im) ||
      bodyText.match(/Points\s*[:\n]+\s*([0-9][0-9,.]*)/i);
    if (!scoreMatch) return null;

    const score = parseLocalizedNumber(scoreMatch[1], true);
    if (score === null) return null;

    const headings = Array.from(document.querySelectorAll("h1, h2, h3"))
      .map(node => (node.textContent || "").trim())
      .filter(Boolean);
    let name = headings.find(value =>
      !/community exercise complete|time up|points/i.test(value)
    ) || "";

    if (!name) {
      const lines = bodyText.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
      const marker = lines.findIndex(line => /COMMUNITY\s+EXERCISE\s+COMPLETE/i.test(line));
      if (marker >= 0) {
        name = lines.slice(marker + 1).find(line =>
          !/^(completion time|time up|last \d+ runs|best \d|this round|points?)\b/i.test(line)
        ) || "";
      }
    }
    if (!name) return null;
    name = name.replace(/[.]$/, "").replace(/\s+/g, " ").trim();

    const completionMatch = bodyText.match(/Completion\s+time\s*([0-9]+(?:[.,][0-9]+)?)\s*s/i);
    const durationSeconds = completionMatch
      ? parseLocalizedNumber(completionMatch[1], false)
      : null;

    const metrics = {
      accuracyPercent: metricAfter(bodyText, /(?:^|\\n)\\s*Accuracy\\b/i),
      averageTimeToKillMs: metricAfter(bodyText, /Average\s+time\s+to\s+kill/i),
      firstShotAccuracyPercent: metricAfter(bodyText, /First[- ]shot\s+accuracy/i),
      flickOvershootPercent: metricAfter(bodyText, /Flick\s+overshoot/i)
    };

    return { name, score, durationSeconds, metrics };
  }

  function checkForResult() {
    const parsed = extractResult();
    if (!parsed) {
      lastFingerprint = "";
      return;
    }

    const fingerprint = [
      location.href,
      parsed.name,
      parsed.score,
      parsed.durationSeconds ?? "",
      JSON.stringify(parsed.metrics)
    ].join("|");

    if (fingerprint === lastFingerprint) return;
    lastFingerprint = fingerprint;

    const captureId = typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : "valox-" + Date.now() + "-" + Math.random().toString(16).slice(2);

    const payload = {
      captureId,
      capturedAt: new Date().toISOString(),
      pageTitle: document.title,
      sourceUrl: location.href,
      parsed
    };

    chrome.runtime.sendMessage({ type: "CAPTURE_VALOX_RESULT", payload }, response => {
      if (chrome.runtime.lastError) {
        console.warn("[ValkAim Sync] Não foi possível colocar o resultado na fila:", chrome.runtime.lastError.message);
        return;
      }
      if (response?.ok) {
        console.info("[ValkAim Sync] Resultado VALOX capturado:", parsed.name, parsed.score);
      } else {
        console.warn("[ValkAim Sync] Falha ao capturar resultado:", response?.error || "erro desconhecido");
      }
    });
  }

  checkForResult();

  const observer = new MutationObserver(() => checkForResult());
  if (document.documentElement) {
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  window.addEventListener("pageshow", checkForResult);
  window.addEventListener("popstate", checkForResult);
})();
