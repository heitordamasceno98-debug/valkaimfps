const statusNode = document.getElementById("status");
const capturedNode = document.getElementById("captured");
const pendingNode = document.getElementById("pending");
const latestNode = document.getElementById("latest");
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
    statusNode.textContent = response.pending > 0
      ? "Extensão ativa — há resultados aguardando sincronização."
      : "Extensão ativa — aguardando um exercício no VALOX.";

    if (response.lastCapture) {
      latestNode.textContent = response.lastCapture.name + " — " +
        Number(response.lastCapture.score).toLocaleString("pt-BR") + " pontos" +
        (formatDate(response.lastCapture.capturedAt) ? " · " + formatDate(response.lastCapture.capturedAt) : "");
    } else {
      latestNode.textContent = "Nenhum resultado capturado ainda.";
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
