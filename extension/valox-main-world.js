(() => {
  if (window.__valkaimValoxNetworkObserverInstalled) return;
  window.__valkaimValoxNetworkObserverInstalled = true;
  const SIGNAL = "VALKAIM_VALOX_NETWORK_DATA";
  const WATCH_PATH = /(?:api|result|exercise|session|account|history|score|training|aim|performance|progress|sync|stat|record|leaderboard)/i;
  const SKIP_PATH = /(?:leaderboard|favorites|\/maps?(?:\/|$)|\/assets?\/|\.m?js$|\.css$|\.svg$|\.png$|\.jpe?g$|\.webp$|\.woff2?$)/i;
  const MAX_BODY_CHARS = 600000;

  function endpointPath(rawUrl) {
    try {
      const url = new URL(rawUrl, location.href);
      if (url.protocol !== "https:" || !(url.hostname === "valox.gg" || url.hostname.endsWith(".valox.gg"))) return null;
      const path = url.pathname || "/";
      if (!WATCH_PATH.test(path) || SKIP_PATH.test(path)) return null;
      return path;
    } catch { return null; }
  }

  function postData(kind, path, method, data, status) {
    if (!data || typeof data !== "object") return;
    try {
      const encoded = JSON.stringify(data);
      if (!encoded || encoded.length > MAX_BODY_CHARS) return;
      window.postMessage({
        source: "valkaim-valox-main",
        type: SIGNAL,
        kind: kind,
        path: path,
        method: String(method || "GET").toUpperCase(),
        status: Number(status) || 0,
        data: data
      }, location.origin);
    } catch {}
  }

  function parseJsonText(text) {
    if (typeof text !== "string" || !text.trim()) return null;
    const trimmed = text.trim();
    if (!(trimmed.startsWith("{") || trimmed.startsWith("["))) return null;
    try { return JSON.parse(trimmed); } catch { return null; }
  }

  function bodyFromInit(input, init, path, method) {
    const rawBody = init && Object.prototype.hasOwnProperty.call(init, "body") ? init.body : null;
    if (typeof rawBody === "string") {
      const parsed = parseJsonText(rawBody);
      if (parsed) return parsed;
    }
    if (input instanceof Request && method !== "GET" && method !== "HEAD") {
      try {
        input.clone().text().then(text => {
          const parsed = parseJsonText(text);
          if (path && parsed) postData("request", path, method, parsed, 0);
        }).catch(() => {});
      } catch {}
    }
    return null;
  }

  function methodFrom(input, init) {
    return String(init && init.method || (input instanceof Request ? input.method : "GET") || "GET").toUpperCase();
  }

  if (typeof window.fetch === "function") {
    const originalFetch = window.fetch;
    window.fetch = async function (...args) {
      const input = args[0];
      const init = args[1] || {};
      const path = endpointPath(input instanceof Request ? input.url : String(input || ""));
      const method = methodFrom(input, init);
      if (path) {
        const requestBody = bodyFromInit(input, init, path, method);
        if (requestBody) postData("request", path, method, requestBody, 0);
      }

      const response = await originalFetch.apply(this, args);
      if (path && response && response.ok) {
        const contentType = response.headers ? response.headers.get("content-type") || "" : "";
        if (/json|text\/plain/i.test(contentType)) {
          try {
            const text = await response.clone().text();
            const parsed = parseJsonText(text);
            if (parsed) postData("response", path, method, parsed, response.status);
          } catch {}
        }
      }
      return response;
    };
  }

  if (typeof XMLHttpRequest !== "undefined") {
    const originalOpen = XMLHttpRequest.prototype.open;
    const originalSend = XMLHttpRequest.prototype.send;

    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      this.__valkaimMethod = String(method || "GET").toUpperCase();
      this.__valkaimPath = endpointPath(String(url || ""));
      return originalOpen.call(this, method, url, ...rest);
    };

    XMLHttpRequest.prototype.send = function (body) {
      const path = this.__valkaimPath;
      const method = this.__valkaimMethod || "GET";
      if (path && typeof body === "string") {
        const parsedRequest = parseJsonText(body);
        if (parsedRequest) postData("request", path, method, parsedRequest, 0);
      }
      if (path) {
        this.addEventListener("load", () => {
          if (this.status < 200 || this.status >= 300) return;
          let parsed = null;
          try {
            parsed = this.responseType === "json" ? this.response : parseJsonText(this.responseText);
          } catch {}
          if (parsed && typeof parsed === "object") postData("response", path, method, parsed, this.status);
        }, { once: true });
      }
      return originalSend.call(this, body);
    };
  }
  window.dispatchEvent(new CustomEvent("valkaim-valox-observer-ready"));
})();
