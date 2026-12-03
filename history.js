const HISTORY_STORAGE_KEY = "kotoba-kuji-history";
const messageElement = document.querySelector("#history-message");
const historyList = document.querySelector("#history-list");

function showHistory() {
  try {
    const savedHistory = sessionStorage.getItem(HISTORY_STORAGE_KEY);
    const history = savedHistory === null ? [] : JSON.parse(savedHistory);
    if (!Array.isArray(history)) {
      throw new Error("保存された履歴の形式が正しくありません。");
    }

    if (history.length === 0) {
      messageElement.textContent = "この起動中に表示したお題はまだありません。";
      return;
    }

    const items = [...history].reverse().map((entry, index) => {
      if (
        typeof entry.genre !== "string"
        || typeof entry.text !== "string"
        || typeof entry.timestamp !== "string"
      ) {
        throw new Error("履歴に読み取れないデータがあります。");
      }

      const displayedAt = new Date(entry.timestamp);
      if (Number.isNaN(displayedAt.getTime())) {
        throw new Error("履歴の日時を読み取れません。");
      }

      const item = document.createElement("li");
      item.className = "history-item";

      const header = document.createElement("div");
      header.className = "history-item-header";

      const genre = document.createElement("span");
      genre.textContent = `${entry.genre} · ${history.length - index}`;

      const time = document.createElement("time");
      time.dateTime = entry.timestamp;
      time.textContent = displayedAt.toLocaleString("ja-JP", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });

      const text = document.createElement("p");
      text.className = "history-text";
      text.textContent = entry.text;

      header.append(genre, time);
      item.append(header, text);
      return item;
    });

    historyList.replaceChildren(...items);
  } catch (error) {
    messageElement.textContent = `履歴を読み込めませんでした: ${error.message}`;
  }
}

showHistory();
