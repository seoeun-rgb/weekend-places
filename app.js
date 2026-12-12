const regionsEl = document.getElementById("regions");
const cardsEl = document.getElementById("cards");
const statusEl = document.getElementById("status");

let data = { regions: [], places: [] };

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

function renderCards(region) {
  cardsEl.replaceChildren();
  const places = data.places.filter((p) => p.region === region);

  if (places.length === 0) {
    statusEl.textContent = `${region}의 장소는 준비 중입니다.`;
    return;
  }
  statusEl.textContent = `${region} 추천 ${places.length}곳`;

  places.forEach((p) => {
    const card = document.createElement("article");
    card.className = "card";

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
    cardsEl.appendChild(card);
  });
}

function select(region) {
  renderRegions(region);
  renderCards(region);
}

async function init() {
  statusEl.textContent = "불러오는 중...";
  try {
    const res = await fetch("data/places.json");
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
