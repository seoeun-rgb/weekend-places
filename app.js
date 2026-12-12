const regionsEl = document.getElementById("regions");
const areasEl = document.getElementById("areas");
const cardsEl = document.getElementById("cards");
const statusEl = document.getElementById("status");

const css = getComputedStyle(document.documentElement);
const COLOR = {
  base: css.getPropertyValue("--khaki").trim(),
  dark: css.getPropertyValue("--khaki-dark").trim(),
};

let data = { regions: [], places: [] };
let map = null;
let markerLayer = null;
let markers = new Map(); // place.name -> { marker, card }
let activeName = null;
let indoorOnly = false;
let current = { region: null, area: null };
const indoorBtn = document.getElementById("indoor-btn");

function initMap() {
  if (typeof L === "undefined") {
    document.getElementById("map").textContent =
      "지도를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.";
    return;
  }
  // 터치 기기에서는 한 손가락 드래그가 페이지 스크롤과 겹치지 않도록 지도 이동을 끈다.
  // 확대/축소 버튼과 두 손가락 확대는 그대로 쓸 수 있다.
  map = L.map("map", {
    scrollWheelZoom: false,
    dragging: !L.Browser.mobile,
  }).setView([36.3, 128], 7);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  markerLayer = L.layerGroup().addTo(map);
}

function markerStyle(active) {
  return {
    radius: active ? 11 : 8,
    color: "#fff",
    weight: 2,
    fillColor: active ? COLOR.dark : COLOR.base,
    fillOpacity: 1,
  };
}

function setActive(name, { pan } = {}) {
  activeName = name;
  markers.forEach((entry, key) => {
    const on = key === name;
    entry.card.classList.toggle("active", on);
    if (entry.marker) {
      entry.marker.setStyle(markerStyle(on));
      if (on) entry.marker.bringToFront();
    }
  });
  const entry = markers.get(name);
  if (pan && window.matchMedia("(max-width: 760px)").matches) {
    document.getElementById("map").scrollIntoView({ behavior: "smooth", block: "center" });
  }
  if (entry && entry.marker && map) {
    if (pan) map.flyTo(entry.marker.getLatLng(), Math.max(map.getZoom(), 13), { duration: 0.6 });
    entry.marker.openPopup();
  }
}

function renderRegions(selected) {
  regionsEl.replaceChildren();
  data.regions.forEach((region) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "region-btn";
    btn.textContent = region;
    btn.setAttribute("aria-pressed", String(region === selected));
    btn.addEventListener("click", () => select(region));
    regionsEl.appendChild(btn);
  });
}

function buildCard(p) {
  const card = document.createElement("article");
  card.className = "card";
  card.tabIndex = 0;

  const kind = document.createElement("span");
  kind.className = "kind";
  kind.textContent = p.kind;

  const name = document.createElement("h2");
  name.textContent = p.name;

  const desc = document.createElement("p");
  desc.textContent = p.desc;

  const link = document.createElement("a");
  link.href = p.source;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "참고 링크";

  card.append(kind, name, desc, link);

  card.addEventListener("click", (e) => {
    if (e.target.closest("a")) return;
    setActive(p.name, { pan: true });
  });
  card.addEventListener("keydown", (e) => {
    if (e.target !== card) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setActive(p.name, { pan: true });
    }
  });
  return card;
}

function renderAreas(region, area) {
  if (!areasEl) return; // 예전 index.html 이 저장돼 있어도 나머지 화면은 동작하게 한다.
  areasEl.replaceChildren();
  const list = (data.areas && data.areas[region]) || [];
  areasEl.hidden = list.length === 0;
  if (list.length === 0) return;

  [null, ...list].forEach((name) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "area-btn";
    btn.textContent = name === null ? "전체" : name;
    btn.setAttribute("aria-pressed", String(name === area));
    btn.addEventListener("click", () => selectArea(region, name));
    areasEl.appendChild(btn);
  });
}

function renderPlaces(region, area) {
  cardsEl.replaceChildren();
  markers = new Map();
  activeName = null;
  if (markerLayer) markerLayer.clearLayers();

  const places = data.places.filter(
    (p) =>
      p.region === region && (!area || p.area === area) && (!indoorOnly || p.indoor === true)
  );
  const label = area ? `${region} ${area}` : region;

  if (places.length === 0) {
    statusEl.textContent = indoorOnly
      ? `${label}의 실내 장소는 준비 중입니다.`
      : `${label}의 장소는 준비 중입니다.`;
    return;
  }
  statusEl.textContent = `${label} ${indoorOnly ? "실내 " : ""}추천 ${places.length}곳`;

  const points = [];
  places.forEach((p) => {
    const card = buildCard(p);
    cardsEl.appendChild(card);

    let marker = null;
    if (map && typeof p.lat === "number" && typeof p.lng === "number") {
      marker = L.circleMarker([p.lat, p.lng], markerStyle(false)).addTo(markerLayer);
      const pop = document.createElement("div");
      const b = document.createElement("b");
      b.textContent = p.name;
      pop.append(b, document.createElement("br"), document.createTextNode(p.desc));
      marker.bindPopup(pop);
      marker.on("click", () => {
        setActive(p.name);
        card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
      points.push([p.lat, p.lng]);
    }
    markers.set(p.name, { marker, card });
  });

  if (map && points.length) {
    map.fitBounds(points, { padding: [40, 40], maxZoom: 14 });
  }
}

function select(region) {
  current = { region, area: null };
  renderRegions(region);
  renderAreas(region, null);
  renderPlaces(region, null);
}

function selectArea(region, area) {
  current = { region, area };
  renderAreas(region, area);
  renderPlaces(region, area);
}

if (indoorBtn) {
  indoorBtn.addEventListener("click", () => {
    indoorOnly = !indoorOnly;
    indoorBtn.setAttribute("aria-pressed", String(indoorOnly));
    if (current.region) renderPlaces(current.region, current.area);
  });
}

async function init() {
  statusEl.textContent = "불러오는 중...";
  initMap();
  try {
    // 저장된 예전 데이터를 쓰지 않도록 매번 서버에 변경 여부를 확인한다.
    const res = await fetch("data/places.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    data = await res.json();
    statusEl.textContent = "지역을 골라 주세요.";
    renderRegions(null);
  } catch (err) {
    statusEl.textContent =
      "데이터를 불러오지 못했습니다. 파일을 직접 열지 말고 로컬 서버로 열어 주세요.";
  }
}

init();
