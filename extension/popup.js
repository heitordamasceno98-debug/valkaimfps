const statusNode = document.getElementById("status");
const capturedNode = document.getElementById("captured");
const pendingNode = document.getElementById("pending");
const observedNode = document.getElementById("observed");
const candidatesNode = document.getElementById("candidates");
const latestNode = document.getElementById("latest");
const routeNode = document.getElementById("route");
const keysNode = document.getElementById("keys");
const recentNode = document.getElementById("recent");
const errorNode = document.getElementById("error");

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("pt-BR");
}

function refresh() {
  chrome.runtime.sendMessage({ type: "GET_STATUS" }, response => {
    if (chrome.runtime.lastError || !response) {
      statusNode.textContent = "Não foi possível consultar a extensão.";
      return;
    }

    capturedNode.textContent = String(response.capturedCount || 0);
    pendingNode.textContent = String(response.pending || 0);

    const diag = response.diagnostics || {};
    observedNode.textContent = String(diag.responseCount || 0);
    candidatesNode.textContent = String(diag.candidateCount || 0);

    if (response.pending > 0) {
      statusNode.textContent = "Extensão ativa — há resultados aguardando sincronização.";
    } else if ((diag.responseCount || 0) > 0) {
      statusNode.textContent = "Extensão ativa — respostas da conta VALOX estão sendo analisadas.";
    } else {
      statusNode.textContent = "Extensão ativa — abra o VALOX para iniciar a leitura da conta.";
    }

    if (response.lastCapture) {
      latestNode.textContent = response.lastCapture.name + " — " +
        Number(response.lastCapture.score).toLocaleString("pt-BR") + " pontos" +
        (formatDate(response.lastCapture.capturedAt) ? " · " + formatDate(response.lastCapture.capturedAt) : "");
    } else {
      latestNode.textContent = "Nenhum resultado estruturado encontrado ainda.";
    }

    if (diag.last) {
      routeNode.textContent = diag.last.method + " " + diag.last.path + " · " + diag.last.kind;
      const structure = Array.isArray(diag.last.structure) ? diag.last.structure : [];
      keysNode.textContent = structure.length
        ? structure.join(" · ").slice(0, 1800)
        : (Array.isArray(diag.last.keys) && diag.last.keys.length ? diag.last.keys.join(", ") : "(sem campos no objeto)");
    } else {
      routeNode.textContent = "Aguardando acesso ao VALOX";
      keysNode.textContent = "—";
    }

    if (recentNode) {
      const recent = Array.isArray(diag.recent) ? diag.recent.slice(0, 6) : [];
      recentNode.textContent = recent.length
        ? recent.map(item => {
            const structure = Array.isArray(item.structure) && item.structure.length
              ? item.structure.join(" · ")
              : (Array.isArray(item.keys) ? item.keys.join(", ") : "(sem campos)");
            const newline = String.fromCharCode(10);
            return item.method + " " + item.path + " · " + item.kind + newline + structure;
          }).join(String.fromCharCode(10) + String.fromCharCode(10)).slice(0, 2600)
        : "Nenhuma chamada recente.";
    }

    if (response.lastError) {
      errorNode.hidden = false;
      errorNode.textContent = response.lastError;
    } else {
      errorNode.hidden = true;
      errorNode.textContent = "";
    }
  });
}

document.getElementById("open").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "OPEN_VALKAIM" });
});

refresh();
