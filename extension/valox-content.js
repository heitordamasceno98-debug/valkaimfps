(() => {
  let lastFingerprint = "";

  function parseLocalizedNumber(raw, integer = false) {
    if (raw === null || raw === undefined || String(raw).trim() === "") return null;
    const cleaned = String(raw).trim().replace(/\s/g, "");
    const normalized = integer ? cleaned.replace(/[^\d]/g, "") : cleaned.replace(",", ".");
    const value = Number(normalized);
    return Number.isFinite(value) ? value : null;
  }

  function isVisible(element) {
    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return style.display !== "none" &&
      style.visibility !== "hidden" &&
      Number(style.opacity || 1) > 0 &&
      rect.width > 0 &&
      rect.height > 0 &&
      element.getClientRects().length > 0;
  }

  function directText(element) {
    return Array.from(element.childNodes || [])
      .filter(node => node.nodeType === Node.TEXT_NODE)
      .map(node => node.textContent || "")
      .join(" ")
      .trim();
  }

  function extractVisibleScore() {
    const candidates = [];

    for (const element of document.querySelectorAll("body *")) {
      if (!isVisible(element)) continue;

      const text = directText(element);
      if (!text || !/^\d[\d.,\s]*$/.test(text)) continue;

      const digits = text.replace(/[^\d]/g, "");
      if (digits.length < 5 || digits.length > 10) continue;

      const fontSize = Number.parseFloat(window.getComputedStyle(element).fontSize) || 0;
      const rect = element.getBoundingClientRect();

      // The main result is the prominent large score. Small chart labels such
      // as "Best 209061" and ticks are intentionally ignored.
      if (fontSize < 24) continue;

      candidates.push({
        score: Number(digits),
        fontSize,
        area: rect.width * rect.height,
        top: rect.top,
        left: rect.left
      });
    }

    candidates.sort((a, b) =>
      b.fontSize - a.fontSize ||
      b.area - a.area ||
      a.top - b.top ||
      a.left - b.left
    );

    return candidates[0]?.score ?? null;
  }

  function extractScoreFromText(bodyText) {
    const lines = bodyText.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const pointsIndex = lines.findIndex(line => /\bPoints\b/i.test(line));
    const completionIndex = lines.findIndex(line => /^Completion\s+time\b/i.test(line));
    const markerIndex = lines.findIndex(line => /COMMUNITY\s+EXERCISE\s+COMPLETE/i.test(line));

    const startIndex = completionIndex >= 0
      ? completionIndex + 1
      : Math.max(0, markerIndex + 1);
    const endIndex = pointsIndex >= 0 ? pointsIndex : lines.length;
    const candidateText = lines.slice(startIndex, endIndex).join(" ");
    // The large score is before the chart caption "Last 12 runs"; chart
    // values and the "Best" label must not be mistaken for this round.
    const scoreRegion = candidateText.split(/Last\s+\d+\s+runs/i)[0];
    const match = scoreRegion.match(/\b\d{5,10}\b/);
    if (match) return Number(match[0]);

    // Fallback for small markup changes where the chart caption is absent.
    const fallback = candidateText.match(/\b\d{5,10}\b/);
    return fallback ? Number(fallback[0]) : null;
  }

  function metricAfter(text, labelPattern) {
    const expression = new RegExp(
      labelPattern.source + "[\\s\\S]{0,70}?(\\d+(?:[.,]\\d+)?)\\s*(%|ms)?",
      "igm"
    );
    let match;
    let lastMatch = null;
    while ((match = expression.exec(text)) !== null) lastMatch = match;
    return lastMatch ? parseLocalizedNumber(lastMatch[1], false) : null;
  }

  function extractResult() {
    const bodyText = document.body?.innerText || "";
    const visibleMarker = Array.from(document.querySelectorAll("body *")).some(element => {
      if (!isVisible(element)) return false;
      const text = directText(element) || (element.childElementCount === 0 ? (element.textContent || "").trim() : "");
      return /COMMUNITY\s+EXERCISE\s+COMPLETE/i.test(text);
    });
    if (!visibleMarker) return null;

    // First use the actual visible large-number element; it is robust to
    // VALOX's chart layout. Text fallback handles minor DOM markup changes.
    const score = extractVisibleScore() ?? extractScoreFromText(bodyText);
    if (score === null || !Number.isFinite(score)) return null;

    const headings = Array.from(document.querySelectorAll("h1, h2, h3"))
      .filter(isVisible)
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
          !/^(completion time|time up|last \d+ runs|best \d|this round|points?)\b/i.test(line) &&
          !/^\d[\d,.\s]*$/.test(line)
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
      accuracyPercent: metricAfter(bodyText, /(?:^|\n)\s*Accuracy\b/i),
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
