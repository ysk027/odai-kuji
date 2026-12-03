const titleElement = document.querySelector("#app-title");
const sentenceElement = document.querySelector("#sentence");
const counterElement = document.querySelector("#counter");
const statusElement = document.querySelector("#status");
const drawButton = document.querySelector("#draw-button");
const repeatToggle = document.querySelector("#repeat-toggle");
const genrePicker = document.querySelector("#genre-picker");
const resetHistoryButton = document.querySelector("#reset-history");

const HISTORY_STORAGE_KEY = "kotoba-kuji-history";
let genres = [];
let sentencesByGenre = new Map();
let activeGenre = "";
let allowRepeat = false;
const shownIndices = new Map();
const previousIndices = new Map();

function parseCsv(source) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < source.length; i += 1) {
    const character = source[i];

    if (quoted) {
      if (character === '"' && source[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && source[i + 1] === "\n") i += 1;
      row.push(field);
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }

  if (quoted) {
    throw new Error("CSVの引用符が閉じられていません。");
  }

  row.push(field);
  if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  return rows;
}

function showExhaustedStatus() {
  const sentences = sentencesByGenre.get(activeGenre) ?? [];
  const shown = shownIndices.get(activeGenre) ?? new Set();
  const exhausted = !allowRepeat && shown.size >= sentences.length;
  drawButton.disabled = exhausted;
  statusElement.textContent = exhausted
    ? "このジャンルのお題はすべて表示しました。お題の再表示をオンにするか、ジャンルを切り替えてください。"
    : "";
}

function saveHistoryEntry(genre, text) {
  const savedHistory = sessionStorage.getItem(HISTORY_STORAGE_KEY);
  const history = savedHistory === null ? [] : JSON.parse(savedHistory);
  if (!Array.isArray(history)) {
    throw new Error("保存された履歴の形式が正しくありません。");
  }

  history.push({ genre, text, timestamp: new Date().toISOString() });
  sessionStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
}

function drawSentence() {
  const sentences = sentencesByGenre.get(activeGenre) ?? [];
  const shown = shownIndices.get(activeGenre) ?? new Set();
  const candidates = sentences
    .map((_, index) => index)
    .filter((index) => allowRepeat || !shown.has(index));

  if (candidates.length === 0) {
    showExhaustedStatus();
    return;
  }

  const previousIndex = previousIndices.get(activeGenre);
  const eligible = allowRepeat && candidates.length > 1
    ? candidates.filter((index) => index !== previousIndex)
    : candidates;
  const index = eligible[Math.floor(Math.random() * eligible.length)];
  const text = sentences[index];
  try {
    saveHistoryEntry(activeGenre, text);
  } catch (error) {
    statusElement.textContent = `お題を履歴に保存できませんでした: ${error.message}`;
    return;
  }

  shown.add(index);
  shownIndices.set(activeGenre, shown);
  previousIndices.set(activeGenre, index);
  sentenceElement.textContent = text;
  counterElement.textContent = `${activeGenre} · ${String(index + 1).padStart(2, "0")} / ${String(sentences.length).padStart(2, "0")}`;
  showExhaustedStatus();
}

function selectGenre(genre) {
  activeGenre = genre;
  for (const button of genrePicker.querySelectorAll(".genre-button")) {
    button.setAttribute("aria-pressed", String(button.dataset.genre === genre));
  }
  showExhaustedStatus();
}

async function loadSentences() {
  try {
    const response = await fetch("./sentences.csv", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`CSVを読み込めませんでした (${response.status})`);
    }

    const rows = parseCsv((await response.text()).replace(/^\uFEFF/, ""));
    const titleRow = rows.shift();
    if (titleRow?.[0]?.trim().toLowerCase() !== "title" || !titleRow[1]?.trim()) {
      throw new Error("CSVの1行目を title,アプリのタイトル の形式にしてください。");
    }

    const genreRow = rows.shift();
    genres = genreRow?.[0]?.trim().toLowerCase() === "genres"
      ? genreRow.slice(1).map((genre) => genre.trim()).filter(Boolean)
      : [];
    if (genres.length !== 3 || new Set(genres).size !== 3) {
      throw new Error("CSVの2行目に genres,ジャンル1,ジャンル2,ジャンル3 の形式で3つ設定してください。");
    }

    const headers = rows.shift();
    const genreColumn = headers?.findIndex((header) => header.trim().toLowerCase() === "genre");
    const textColumn = headers?.findIndex((header) => header.trim().toLowerCase() === "text");
    if (genreColumn === undefined || genreColumn < 0 || textColumn === undefined || textColumn < 0) {
      throw new Error("CSVの3行目に genre,text の列名を設定してください。");
    }

    sentencesByGenre = new Map(genres.map((genre) => [genre, []]));
    for (const row of rows) {
      const genre = row[genreColumn]?.trim() ?? "";
      const text = row[textColumn]?.trim() ?? "";
      if (!genre && !text) continue;
      if (!sentencesByGenre.has(genre)) {
        throw new Error(`CSVに未設定のジャンル「${genre}」があります。`);
      }
      if (text) sentencesByGenre.get(genre).push(text);
    }

    if (genres.some((genre) => sentencesByGenre.get(genre).length === 0)) {
      throw new Error("設定した3つのジャンルすべてに、文章を1つ以上登録してください。");
    }

    titleElement.textContent = titleRow[1].trim();
    document.title = titleRow[1].trim();
    genrePicker.replaceChildren(...genres.map((genre) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "genre-button";
      button.dataset.genre = genre;
      button.textContent = genre;
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => selectGenre(genre));
      return button;
    }));

    repeatToggle.disabled = false;
    selectGenre(genres[0]);
  } catch (error) {
    sentenceElement.textContent = "文章を読み込めませんでした";
    statusElement.textContent = `${error.message} ローカルサーバーから開いてください。`;
    drawButton.disabled = true;
    repeatToggle.disabled = true;
  }
}

drawButton.addEventListener("click", drawSentence);
repeatToggle.addEventListener("click", () => {
  allowRepeat = !allowRepeat;
  repeatToggle.textContent = `お題の再表示：${allowRepeat ? "する" : "しない"}`;
  repeatToggle.setAttribute("aria-pressed", String(allowRepeat));
  showExhaustedStatus();
});
resetHistoryButton.addEventListener("click", () => {
  try {
    sessionStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch (error) {
    statusElement.textContent = `お題の履歴をリセットできませんでした: ${error.message}`;
    return;
  }

  shownIndices.clear();
  previousIndices.clear();
  showExhaustedStatus();
  statusElement.textContent = "お題の履歴と表示済みの記録をリセットしました。";
});
loadSentences();
