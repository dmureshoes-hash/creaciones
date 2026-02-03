const state = {
  champion: "Kai'Sa",
  role: "ADC",
  enemy: "Caitlyn",
  threat: "armor",
  minute: "12:40",
  gold: 1450,
  lockedItems: ["Ocaso de Alba", "Grebas de Berserker"],
  nextItems: [],
  reason: "",
  changeReason: "",
  confidence: 0,
  matchups: [],
  itemReasons: {},
  runes: null,
  enemyAdvice: null,
  lastThreat: "armor",
};

const lockedItemsEl = document.getElementById("locked-items");
const nextItemsEl = document.getElementById("next-items");
const reasonEl = document.getElementById("reason");
const changeReasonEl = document.getElementById("change-reason");
const confidenceEl = document.getElementById("confidence");

const championEl = document.getElementById("champion");
const enemyEl = document.getElementById("enemy");
const minuteEl = document.getElementById("minute");
const goldEl = document.getElementById("gold");
const threatEl = document.getElementById("threat");
const lastUpdateEl = document.getElementById("last-update");
const matchupsEl = document.getElementById("matchups");
const runesEl = document.getElementById("runes");
const enemyAdviceEl = document.getElementById("enemy-advice");
const backendToggleEl = document.getElementById("backend-toggle");
const liveToggleEl = document.getElementById("live-toggle");
const autoRefreshToggleEl = document.getElementById("auto-refresh-toggle");
const backendUrlEl = document.getElementById("backend-url");
const liveStatusEl = document.getElementById("live-status");

const championInput = document.getElementById("champion-input");
const roleInput = document.getElementById("role-input");
const enemyInput = document.getElementById("enemy-input");
const threatInput = document.getElementById("threat-input");
const goldInput = document.getElementById("gold-input");

const renderLockedItems = () => {
  lockedItemsEl.innerHTML = "";
  state.lockedItems.forEach((item) => {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = item;
    lockedItemsEl.appendChild(chip);
  });
};

const renderNextItems = () => {
  nextItemsEl.innerHTML = "";
  state.nextItems.forEach((item) => {
    const li = document.createElement("li");
    const title = document.createElement("strong");
    title.textContent = item;
    const detail = document.createElement("span");
    detail.className = "muted";
    detail.textContent = state.itemReasons[item]
      ? ` — ${state.itemReasons[item]}`
      : " — Sin detalle disponible.";
    li.appendChild(title);
    li.appendChild(detail);
    nextItemsEl.appendChild(li);
  });
  reasonEl.textContent = `Motivo: ${state.reason}`;
  changeReasonEl.textContent = state.changeReason
    ? `Cambio de build: ${state.changeReason}`
    : "Cambio de build: sin cambios recientes.";
  confidenceEl.textContent = `${state.confidence}%`;
};

const renderHeader = () => {
  championEl.textContent = `${state.champion} (${state.role})`;
  enemyEl.textContent = state.enemy;
  minuteEl.textContent = state.minute;
  goldEl.textContent = state.gold.toString();
  threatEl.textContent = threatInput.options[threatInput.selectedIndex].text;
};

const renderMatchups = () => {
  matchupsEl.innerHTML = "";
  state.matchups.forEach((matchup) => {
    const card = document.createElement("div");
    card.className = "matchup-card";
    const title = document.createElement("h3");
    title.textContent = matchup.champion;
    const detail = document.createElement("p");
    detail.textContent = matchup.detail;
    card.appendChild(title);
    card.appendChild(detail);
    matchupsEl.appendChild(card);
  });
};

const renderRunes = () => {
  if (!state.runes) {
    runesEl.textContent = "Sin runas recomendadas para este campeón.";
    return;
  }
  runesEl.innerHTML = `
    <strong>${state.runes.keystone}</strong>
    <span class="muted">(${state.runes.primary} + ${state.runes.secondary})</span>
    <p>${state.runes.notes}</p>
  `;
};

const renderEnemyAdvice = () => {
  enemyAdviceEl.innerHTML = "";
  if (!state.enemyAdvice) {
    enemyAdviceEl.textContent =
      "Sin consejos específicos; juega seguro y ajusta visión.";
    return;
  }
  const title = document.createElement("p");
  title.innerHTML = `<strong>${state.enemy}</strong>: ${state.enemyAdvice.summary}`;
  const list = document.createElement("ul");
  state.enemyAdvice.play.forEach((tip) => {
    const li = document.createElement("li");
    li.textContent = tip;
    list.appendChild(li);
  });
  enemyAdviceEl.appendChild(title);
  enemyAdviceEl.appendChild(list);
};

const getBackendConfig = () => ({
  enabled: backendToggleEl.checked,
  url: backendUrlEl.value.trim(),
});

const formatGameTime = (seconds) => {
  if (typeof seconds !== "number" || Number.isNaN(seconds)) {
    return state.minute;
  }
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);
  return `${minutes}:${remaining.toString().padStart(2, "0")}`;
};

const normalizeLiveItems = (items) =>
  Array.isArray(items)
    ? items.map((item) => item.displayName).filter(Boolean)
    : [];

const applyLiveData = (liveData) => {
  if (!liveData) {
    return;
  }
  const activePlayer = liveData.activePlayer;
  if (!activePlayer) {
    return;
  }
  const players = Array.isArray(liveData.allPlayers) ? liveData.allPlayers : [];
  const activeChampion =
    activePlayer.championName || liveData.activePlayer?.championName;
  const activeTeam = activePlayer.team;
  const enemyPlayer =
    players.find((player) => player.team !== activeTeam) || null;
  if (activeChampion) {
    state.champion = activeChampion;
    championInput.value = activeChampion;
  }
  if (enemyPlayer && enemyPlayer.championName) {
    state.enemy = enemyPlayer.championName;
    enemyInput.value = enemyPlayer.championName;
  }
  if (typeof activePlayer.currentGold === "number") {
    state.gold = Math.floor(activePlayer.currentGold);
    goldInput.value = state.gold;
  }
  if (typeof liveData.gameData?.gameTime === "number") {
    state.minute = formatGameTime(liveData.gameData.gameTime);
  }
  if (Array.isArray(activePlayer.items)) {
    const liveItems = normalizeLiveItems(activePlayer.items);
    if (liveItems.length) {
      state.lockedItems = liveItems;
      renderLockedItems();
    }
  }
};

const fetchOpggData = async () => {
  const backend = getBackendConfig();
  try {
    if (backend.enabled && backend.url) {
      const response = await fetch(
        `${backend.url}/api/opgg?champion=${encodeURIComponent(state.champion)}`,
        { cache: "no-store" }
      );
      if (!response.ok) {
        throw new Error("No se pudo cargar el dataset desde el backend.");
      }
      const payload = await response.json();
      return payload.data;
    }
    const response = await fetch("./data/opgg-data.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error("No se pudo cargar el dataset.");
    }
    return await response.json();
  } catch (error) {
    return {
      version: "offline",
      error: error instanceof Error ? error.message : "Error desconocido",
      champions: {},
    };
  }
};

const fetchBackendRecommendation = async () => {
  const backend = getBackendConfig();
  if (!backend.enabled || !backend.url) {
    return null;
  }
  const url = new URL(`${backend.url}/api/recommendations`);
  url.searchParams.set("champion", state.champion);
  url.searchParams.set("enemy", state.enemy);
  url.searchParams.set("threat", state.threat);
  const response = await fetch(url.toString(), { cache: "no-store" });
  if (!response.ok) {
    throw new Error("No se pudo obtener recomendación del backend.");
  }
  return response.json();
};

const fetchLiveClientData = async () => {
  const backend = getBackendConfig();
  if (!backend.enabled || !backend.url || !liveToggleEl.checked) {
    return null;
  }
  const response = await fetch(`${backend.url}/api/live`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("No se pudo obtener data en vivo.");
  }
  return response.json();
};

const aiRecommend = (dataset) => {
  const championData = dataset.champions[state.champion];
  if (!championData) {
    return {
      nextItems: ["Filo infinito", "Cañón de fuego rápido", "Sanguinaria"],
      reason:
        "No hay datos del campeón en OP.GG; se usa una build genérica de ADC.",
      confidence: 62,
      matchups: [],
      itemReasons: {},
      threatReasons: {},
      runes: null,
      enemyAdvice: null,
    };
  }

  const build = championData.builds[state.threat] || championData.builds.armor;
  return {
    nextItems: build,
    reason: `IA ajusta la prioridad según ${state.threat} y mantiene ítems bloqueados.`,
    confidence: state.threat === "armor" ? 84 : 79,
    matchups: championData.matchups,
    itemReasons: championData.itemReasons || {},
    threatReasons: championData.threatReasons || {},
    runes: championData.runes || null,
    enemyAdvice:
      (championData.enemyTips && championData.enemyTips[state.enemy]) || null,
  };
};

const refreshFromOpgg = async () => {
  let recommendation = null;
  try {
    const livePayload = await fetchLiveClientData();
    if (livePayload && livePayload.available) {
      applyLiveData(livePayload.data);
      liveStatusEl.textContent = "Conectado";
    }
    if (livePayload && !livePayload.available) {
      liveStatusEl.textContent = "Sin datos en vivo";
    }
  } catch (error) {
    // Silencioso: seguimos con los datos actuales.
    liveStatusEl.textContent = "Error en Live API";
  }
  try {
    recommendation = await fetchBackendRecommendation();
  } catch (error) {
    recommendation = null;
  }
  const dataset = await fetchOpggData();
  if (!recommendation) {
    recommendation = aiRecommend(dataset);
  }
  state.nextItems = recommendation.nextItems;
  state.reason = recommendation.reason;
  state.confidence = recommendation.confidence;
  const fallbackMatchups =
    dataset.champions[state.champion] &&
    dataset.champions[state.champion].matchups;
  state.matchups = recommendation.matchups || fallbackMatchups || [];
  state.itemReasons = recommendation.itemReasons;
  state.runes = recommendation.runes;
  state.enemyAdvice = recommendation.enemyAdvice;
  if (state.lastThreat !== state.threat) {
    const reason =
      (recommendation.threatReasons &&
        recommendation.threatReasons[state.threat]) ||
      recommendation.changeReason ||
      "Se actualiza la prioridad por cambios en la partida.";
    state.changeReason = reason;
  }
  state.lastThreat = state.threat;
  lastUpdateEl.textContent = new Date().toLocaleTimeString("es-ES");
  renderHeader();
  renderNextItems();
  renderMatchups();
  renderRunes();
  renderEnemyAdvice();
};

const simulateChange = () => {
  const sequence = ["armor", "burst", "poke"];
  const minuteSequence = ["12:40", "15:05", "18:20"];
  const goldSequence = [1450, 2100, 1650];
  const nextIndex = (sequence.indexOf(state.threat) + 1) % sequence.length;
  state.threat = sequence[nextIndex];
  threatInput.value = state.threat;
  state.minute = minuteSequence[nextIndex];
  state.gold = goldSequence[nextIndex];
  refreshFromOpgg();
};

const resetState = () => {
  state.champion = "Kai'Sa";
  state.role = "ADC";
  state.enemy = "Caitlyn";
  state.threat = "armor";
  state.minute = "12:40";
  state.gold = 1450;
  championInput.value = state.champion;
  roleInput.value = state.role;
  enemyInput.value = state.enemy;
  threatInput.value = state.threat;
  goldInput.value = state.gold;
  refreshFromOpgg();
};

const handleFormSubmit = (event) => {
  event.preventDefault();
  state.champion = championInput.value.trim() || "Kai'Sa";
  state.role = roleInput.value;
  state.enemy = enemyInput.value.trim() || "Caitlyn";
  state.threat = threatInput.value;
  state.gold = Number(goldInput.value) || 0;
  refreshFromOpgg();
};

document.getElementById("simulate").addEventListener("click", simulateChange);
document.getElementById("reset").addEventListener("click", resetState);
document.getElementById("refresh").addEventListener("click", refreshFromOpgg);
document.getElementById("setup-form").addEventListener("submit", handleFormSubmit);
backendToggleEl.addEventListener("change", () => {
  localStorage.setItem("viora-backend-enabled", backendToggleEl.checked);
});
liveToggleEl.addEventListener("change", () => {
  localStorage.setItem("viora-live-enabled", liveToggleEl.checked);
});
autoRefreshToggleEl.addEventListener("change", () => {
  localStorage.setItem(
    "viora-auto-refresh-enabled",
    autoRefreshToggleEl.checked
  );
});
backendUrlEl.addEventListener("change", () => {
  localStorage.setItem("viora-backend-url", backendUrlEl.value.trim());
});

renderLockedItems();
backendToggleEl.checked = localStorage.getItem("viora-backend-enabled") === "true";
liveToggleEl.checked = localStorage.getItem("viora-live-enabled") === "true";
autoRefreshToggleEl.checked =
  localStorage.getItem("viora-auto-refresh-enabled") === "true";
const storedUrl = localStorage.getItem("viora-backend-url");
if (storedUrl) {
  backendUrlEl.value = storedUrl;
}
refreshFromOpgg();

setInterval(() => {
  if (autoRefreshToggleEl.checked) {
    refreshFromOpgg();
  }
}, 10000);
