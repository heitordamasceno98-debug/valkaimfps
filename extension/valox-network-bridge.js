(() => {
  const SCORE_KEYS = new Set([
    "score", "points", "totalscore", "totalpoints", "highscore",
    "pointsearned", "resultscore", "exercisescore", "scorevalue",
    "score_value", "points_earned", "result_score", "total_score",
    "total_points", "bestscore", "best_score"
  ]);
  const NAME_KEYS = [
    "exercisename", "exercise_name", "drillname", "drill_name",
    "activityname", "activity_name", "exercisetitle", "exercise_title"
  ];
  const GENERIC_NAME_KEYS = ["exercise", "drill", "title", "name"];
  const ID_KEYS = ["resultid", "result_id", "sessionid", "session_id", "attemptid", "attempt_id", "runid", "run_id", "id"];
  const MAP_KEYS = ["map", "mapname", "map_name", "mapid", "map_id"];
  const DURATION_KEYS = ["durationseconds", "duration_seconds", "duration", "time_seconds", "elapsedseconds", "elapsed_seconds"];
  const METRIC_MAP = {
    accuracy: "accuracyPercent",
    accuracypercent: "accuracyPercent",
    accuracy_percent: "accuracyPercent",
    averagetimetokill: "averageTimeToKillMs",
    average_time_to_kill: "averageTimeToKillMs",
    averagetimetokillms: "averageTimeToKillMs",
    firstshotaccuracy: "firstShotAccuracyPercent",
    first_shot_accuracy: "firstShotAccuracyPercent",
    firstshotaccuracypercent: "firstShotAccuracyPercent",
    flickovershoot: "flickOvershootPercent",
    flick_overshoot: "flickOvershootPercent"
  };
  const seen = new Set();

  function keyNorm(key) {
    return String(key).replace(/[^a-z0-9_]/gi, "").toLowerCase();
  }
  function getField(obj, keys) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
    const pairs = Object.entries(obj);
    for (const wanted of keys) {
      const found = pairs.find(([key]) => keyNorm(key) === wanted);
      if (found && found[1] !== null && found[1] !== undefined) return found[1];
    }
    return null;
  }
  function numberValue(value) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && /^\s*\d[\d.,\s]*\s*$/.test(value)) {
      const digits = value.replace(/[^\d]/g, "");
      const parsed = Number(digits);
      return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
  }
  function stringValue(value) {
    if (typeof value === "string" && value.trim() && value.length <= 140) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return null;
  }
  function safeDate(value) {
    if (typeof value === "number" && value > 1000000000) {
      const date = new Date(value < 100000000000 ? value * 1000 : value);
      return Number.isNaN(date.getTime()) ? null : date.toISOString();
    }
    if (typeof value === "string" && value.length < 48) {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? null : date.toISOString();
    }
    return null;
  }
  function collectMetrics(obj) {
    const metrics = {};
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return metrics;
    for (const [key, value] of Object.entries(obj)) {
      const mapped = METRIC_MAP[keyNorm(key)];
      if (mapped) {
        const parsed = numberValue(value);
        if (parsed !== null) metrics[mapped] = parsed;
      }
    }
    return metrics;
  }
  function findScore(obj) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
    for (const [key, value] of Object.entries(obj)) {
      if (SCORE_KEYS.has(keyNorm(key))) {
        const parsed = numberValue(value);
        if (parsed !== null && parsed >= 0) return { key: key, value: parsed };
      }
    }
    return null;
  }
  function candidateFromObject(obj, ancestors, path, contextName, allowLeaderboardSubmission) {
    const scoreField = findScore(obj);
    if (!scoreField) return null;
    let name = stringValue(getField(obj, NAME_KEYS));
    const pathLooksLikeExercise = /exercise|drill|training|result|session|attempt|score|history|progress/i.test(path) || Boolean(allowLeaderboardSubmission);
    if (!name && contextName) name = stringValue(contextName);
    if (!name && pathLooksLikeExercise) name = stringValue(getField(obj, GENERIC_NAME_KEYS));
    if (!name && !pathLooksLikeExercise) return null;
    if (!name) name = "Exercício VALOX";

    const id = stringValue(getField(obj, ID_KEYS));
    const map = stringValue(getField(obj, MAP_KEYS));
    const duration = numberValue(getField(obj, DURATION_KEYS));
    const metrics = Object.assign(
      {},
      collectMetrics(obj),
      collectMetrics(getField(obj, ["metrics", "stats", "performance"]))
    );
    const dateRaw = getField(obj, ["createdAt", "created_at", "completedAt", "completed_at", "date", "timestamp"]);
    const capturedAt = safeDate(dateRaw);

    return {
      captureId: id || ("valox-api-" + Date.now() + "-" + Math.random().toString(16).slice(2)),
      capturedAt: capturedAt || new Date().toISOString(),
      pageTitle: document.title,
      sourceUrl: location.origin + path,
      parsed: {
        name: name,
        score: scoreField.value,
        map: map || "",
        durationSeconds: duration,
        metrics: metrics
      },
      source: "valox-account-network"
    };
  }
  function findCandidates(data, path, allowLeaderboardSubmission) {
    const found = [];
    const visited = new WeakSet();
    const maxNodes = 5000;
    let visitedCount = 0;
    function walk(value, ancestors, depth, contextName) {
      if (!value || typeof value !== "object" || depth > 8 || visitedCount >= maxNodes) return;
      if (visited.has(value)) return;
      visited.add(value);
      visitedCount++;
      if (!Array.isArray(value)) {
        const candidate = candidateFromObject(value, ancestors, path, contextName, allowLeaderboardSubmission);
        if (candidate) found.push(candidate);
      }
      const nextAncestors = Array.isArray(value) ? ancestors : ancestors.concat([value]);
      const genericKeys = new Set(["data", "result", "results", "items", "records", "sessions", "exercises", "history", "payload", "response", "account", "user", "profile"]);
      for (const [key, child] of Object.entries(value)) {
        if (!child || typeof child !== "object") continue;
        const looksLikeExerciseKey = !/^\d+$/.test(key) && !genericKeys.has(keyNorm(key)) && key.length <= 60;
        const nextContext = looksLikeExerciseKey ? key.replace(/[_-]+/g, " ").trim() : contextName;
        walk(child, nextAncestors, depth + 1, nextContext);
      }
    }
    walk(data, [], 0, null);
    return found.slice(0, 20);
  }
  function shapeSummary(data) {
    if (Array.isArray(data)) {
      return {
        root: "array",
        count: data.length,
        keys: data[0] && typeof data[0] === "object" ? Object.keys(data[0]).slice(0, 40) : []
      };
    }
    if (data && typeof data === "object") return { root: "object", keys: Object.keys(data).slice(0, 60) };
    return { root: typeof data, keys: [] };
  }
  function sendDiagnostic(path, method, kind, summary, candidateCount) {
    chrome.runtime.sendMessage({
      type: "VALOX_API_DIAGNOSTIC",
      diagnostic: {
        path: path,
        method: method,
        kind: kind,
        root: summary.root,
        keys: summary.keys,
        count: summary.count || 0,
        candidateCount: candidateCount,
        at: new Date().toISOString()
      }
    });
  }

  window.addEventListener("message", event => {
    if (event.source !== window || event.origin !== window.location.origin) return;
    const message = event.data;
    if (!message || message.source !== "valkaim-valox-main" || message.type !== "VALKAIM_VALOX_NETWORK_DATA") return;
    const path = String(message.path || "").slice(0, 180);
    if (!path || path.includes("?") || path.includes("#")) return;

    const summary = shapeSummary(message.data);
    const isLeaderboardSubmission =
      /leaderboard/i.test(path) &&
      message.kind === "request" &&
      /^(POST|PUT|PATCH)$/i.test(String(message.method || ""));
    const isLeaderboardRead = /leaderboard/i.test(path) && !isLeaderboardSubmission;
    const candidates = isLeaderboardRead ? [] : findCandidates(message.data, path, isLeaderboardSubmission);
    sendDiagnostic(path, message.method, message.kind, summary, candidates.length);

    for (const payload of candidates) {
      const fingerprint = [path, payload.parsed.name, payload.parsed.score, payload.parsed.map || "", payload.captureId].join("|");
      if (seen.has(fingerprint)) continue;
      seen.add(fingerprint);
      if (seen.size > 400) seen.clear();
      chrome.runtime.sendMessage({ type: "CAPTURE_VALOX_RESULT", payload: payload }, response => {
        if (chrome.runtime.lastError) {
          console.warn("[ValkAim Sync] Não foi possível guardar o resultado da conta VALOX:", chrome.runtime.lastError.message);
          return;
        }
        if (response && response.ok) {
          console.info("[ValkAim Sync] Resultado da conta VALOX detectado:", payload.parsed.name, payload.parsed.score);
        }
      });
    }
  });
})();
