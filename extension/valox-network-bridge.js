(() => {
  const SCORE_KEYS = new Set([
    "score", "points", "totalscore", "totalpoints", "highscore",
    "pointsearned", "resultscore", "exercisescore", "scorevalue",
    "score_value", "points_earned", "result_score", "total_score",
    "total_points", "bestscore", "best_score"
  ]);
  // Prefer fields that explicitly identify the exercise/workshop.
  // Generic fields such as "name" and "title" are considered only after
  // checking that their values are not placeholders (e.g. "Exercício VALOX").
  const SPECIFIC_NAME_KEYS = [
    "exercisename", "exercise_name", "exercisetitle", "exercise_title",
    "drillname", "drill_name", "activityname", "activity_name",
    "workshopname", "workshop_name", "workshoptitle", "workshop_title",
    "scenename", "scene_name", "scenetitle", "scene_title",
    "aimlabname", "aimlab_name", "aimlabtitle", "aimlab_title",
    "scenarioname", "scenario_name", "challengename", "challenge_name",
    "templatename", "template_name", "displayname", "display_name",
    "displaytitle", "display_title", "taskname", "task_name"
  ];
  const GENERIC_NAME_KEYS = ["exercise", "drill", "activity", "workshop", "title", "name"];
  const ANCESTOR_NAME_KEYS = [
    "exercisename", "exercise_name", "workshopname", "workshop_name",
    "workshoptitle", "workshop_title", "scenename", "scene_name",
    "scenetitle", "scene_title", "aimlabname", "aimlab_name",
    "aimlabtitle", "aimlab_title", "scenarioname", "scenario_name",
    "challengename", "challenge_name", "templatename", "template_name",
    "displayname", "display_name", "displaytitle", "display_title"
  ];
  const NON_LABEL_CONTEXT_KEYS = new Set([
    "id", "code", "score", "points", "totalscore", "totalpoints", "highscore",
    "date", "createdat", "created_at", "completedat", "completed_at",
    "timestamp", "duration", "map", "mapid", "userid", "user_id",
    "exerciseid", "exercise_id", "workshopid", "workshop_id", "sessionid",
    "session_id", "attemptid", "attempt_id", "rank", "accuracy", "count",
    "total", "page", "limit", "offset", "status", "type"
  ]);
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
  const GENERIC_LABELS = new Set([
    "valox", "exercicio", "exercicio valox", "exercise", "exercise valox", "name", "title",
    "exercise name", "drill name", "activity name", "workshop name", "scenario", "task",
    "treino", "treinamento", "workshop", "activity", "history", "run history",
    "workshop summary", "summary", "sync", "result", "results", "resultado", "run", "runs", "items", "records", "entries", "scores", "data", "list", "sessions", "tasks", "exercises",
    "resultado valox", "aimlab", "leaderboard", "unknown", "undefined"
  ]);
  function usefulExerciseName(value) {
    const label = stringValue(value);
    if (!label) return null;
    const normalized = label.normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
    if (!normalized || GENERIC_LABELS.has(normalized)) return null;
    if (/^(exercicio|exercise)(?: valox)?$/.test(normalized)) return null;
    if (/^(?:id|run|result|session|workshop) ?[0-9]+$/.test(normalized)) return null;
    return label;
  }
  function findUsefulField(obj, keys) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
    for (const wanted of keys) {
      const value = getField(obj, [wanted]);
      const label = usefulExerciseName(value);
      if (label) return label;
    }
    return null;
  }

  function findNestedExerciseName(obj) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
    const containers = ["exercise", "drill", "task", "workshop", "scenario", "activity"];
    for (const key of containers) {
      const nested = getField(obj, [key]);
      if (!nested || typeof nested !== "object" || Array.isArray(nested)) continue;
      const label = findUsefulField(nested, SPECIFIC_NAME_KEYS) ||
        findUsefulField(nested, ["displayname", "displaytitle", "title", "name"]);
      if (label) return label;
    }
    return null;
  }

  function findPageExerciseName() {
    const heading = document.querySelector("h1")?.textContent || "";
    const titleParts = String(document.title || "")
      .split(/\\s+(?:\\||–|—|·|:|-)\\s+/)
      .reverse();
    for (const candidate of [heading, ...titleParts, document.title || ""]) {
      const label = usefulExerciseName(candidate);
      if (label) return label;
    }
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
    let name = findUsefulField(obj, SPECIFIC_NAME_KEYS);
    if (!name) name = findNestedExerciseName(obj);
    if (!name) name = findUsefulField(obj, GENERIC_NAME_KEYS);
    if (!name) {
      for (let i = ancestors.length - 1; i >= 0 && !name; i--) {
        name = findUsefulField(ancestors[i], ANCESTOR_NAME_KEYS);
      }
    }
    if (!name && contextName) name = usefulExerciseName(contextName);
    if (!name) name = findPageExerciseName();
    // Do not save a score under a generic page/API label. Missing names should
    // remain visible in diagnostics until the real VALOX field is mapped.
    if (!name || name.length < 3 || /^\d+$/.test(name)) return null;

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
      const genericKeys = new Set(["data", "result", "results", "items", "records", "entries", "runs", "run", "tasks", "scores", "sessions", "exercises", "history", "payload", "response", "account", "user", "profile", "local", "msg", "code"]);
      for (const [key, child] of Object.entries(value)) {
        if (!child || typeof child !== "object") continue;
        const normalizedKey = keyNorm(key);
        const looksLikeExerciseKey =
          !/^\d+$/.test(key) &&
          !genericKeys.has(normalizedKey) &&
          !NON_LABEL_CONTEXT_KEYS.has(normalizedKey) &&
          key.length <= 60 &&
          !/^[a-f0-9-]{16,}$/i.test(key) &&
          usefulExerciseName(key);
        const nextContext = looksLikeExerciseKey ? key.replace(/[_-]+/g, " ").trim() : contextName;
        walk(child, nextAncestors, depth + 1, nextContext);
      }
    }
    walk(data, [], 0, null);
    return found.slice(0, 20);
  }
  function shapeSummary(data) {
    const paths = [];
    const visited = new WeakSet();
    function walk(value, path, depth) {
      if (!value || typeof value !== "object" || depth > 7 || paths.length >= 140) return;
      if (visited.has(value)) return;
      visited.add(value);
      if (Array.isArray(value)) {
        paths.push(path + "[]:array(" + value.length + ")");
        const first = value.find(item => item && typeof item === "object");
        if (first) walk(first, path + "[]", depth + 1);
        return;
      }
      for (const [key, child] of Object.entries(value)) {
        const childPath = path ? path + "." + key : key;
        if (child === null) paths.push(childPath + ":null");
        else if (Array.isArray(child)) {
          paths.push(childPath + ":array(" + child.length + ")");
          const first = child.find(item => item && typeof item === "object");
          if (first) walk(first, childPath + "[]", depth + 1);
        } else if (typeof child === "object") {
          paths.push(childPath + ":object");
          walk(child, childPath, depth + 1);
        } else {
          paths.push(childPath + ":" + typeof child);
        }
        if (paths.length >= 140) break;
      }
    }
    const root = Array.isArray(data) ? "array" : data && typeof data === "object" ? "object" : typeof data;
    walk(data, "data", 0);
    return {
      root: root,
      count: Array.isArray(data) ? data.length : 0,
      keys: data && typeof data === "object"
        ? Object.keys(data).slice(0, 80)
        : [],
      structure: paths
    };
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
        structure: summary.structure,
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
    const isAggregateWorkshopSummary = /workshop-summary/i.test(path);
    const candidates = isLeaderboardRead || isAggregateWorkshopSummary
      ? []
      : findCandidates(message.data, path, isLeaderboardSubmission);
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
