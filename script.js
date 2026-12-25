
"use strict";

// ---------- 保存 ----------
function loadData(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn("保存できませんでした:", error);
  }
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

// ---------- HTML要素 ----------
const $ = id => document.getElementById(id);

const todoInput = $("todoInput");
const priorityInput = $("priorityInput");
const addButton = $("addButton");
const todoList = $("todoList");
const count = $("count");

const trashBackground = $("trashBackground");
const trashCount = $("trashCount");
const trashMessage = $("trashMessage");
const cleanButton = $("cleanButton");

const board = $("board");
const rollButton = $("rollButton");
const diceResult = $("diceResult");
const diceCube = $("diceCube");
const gameMessage = $("gameMessage");
const character = $("character");
const toast = $("toast");

// ---------- お知らせ・キャラ演出 ----------
let toastTimer = null;

function showToast(message, emoji = "✨") {
  toast.textContent = `${emoji} ${message}`;
  toast.classList.remove("show");
  void toast.offsetWidth;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2100);
}

function cheerCharacter(message, face = "😸") {
  character.textContent = face;
  gameMessage.textContent = message;

  character.classList.remove("cheer");
  void character.offsetWidth;
  character.classList.add("cheer");

  setTimeout(() => {
    character.classList.remove("cheer");
    updateCharacterDisplay();
  }, 900);
}

// ---------- ゲームデータ ----------
let diceCount = Math.max(0, Number(loadData("diceCount", 0)) || 0);
let position = Number(loadData("position", 1)) || 1;
let stage = Math.max(1, Number(loadData("stage", 1)) || 1);
let clearCount = Math.max(0, Number(loadData("clearCount", 0)) || 0);

position = Math.max(1, Math.min(30, position));

let isPlaying = false;
let isCleaning = false;

// ---------- キャラクター ----------
const characters = [
  { id: "cat", emoji: "🐱", name: "ぼうけんねこ", unlockAt: 1 },
  { id: "rabbit", emoji: "🐰", name: "ぴょんぴょんうさぎ", unlockAt: 6 },
  { id: "bear", emoji: "🐻", name: "もりのくま", unlockAt: 14 },
  { id: "fox", emoji: "🦊", name: "きつね探検家", unlockAt: 23 }
];

const trashEmojis = [
  { id: "can", emoji: "🥫", name: "空き缶", unlockAt: 10 },
  { id: "juice", emoji: "🧃", name: "ジュースパック", unlockAt: 18 },
  { id: "banana", emoji: "🍌", name: "バナナの皮", unlockAt: 25 }
];

let unlockedCharacters = loadData("unlockedCharacters", ["cat"]);
let unlockedTrash = loadData("unlockedTrash", []);
let selectedCharacter = loadData("selectedCharacter", "cat");

if (!Array.isArray(unlockedCharacters)) unlockedCharacters = ["cat"];
if (!Array.isArray(unlockedTrash)) unlockedTrash = [];

if (!unlockedCharacters.includes("cat")) {
  unlockedCharacters.unshift("cat");
}

if (!unlockedCharacters.includes(selectedCharacter)) {
  selectedCharacter = "cat";
}

function saveGame() {
  saveData("diceCount", diceCount);
  saveData("position", position);
  saveData("stage", stage);
  saveData("clearCount", clearCount);
  saveData("unlockedCharacters", unlockedCharacters);
  saveData("unlockedTrash", unlockedTrash);
  saveData("selectedCharacter", selectedCharacter);
}

function currentCharacter() {
  return characters.find(item => item.id === selectedCharacter) || characters[0];
}

function updateCharacterDisplay() {
  const selected = currentCharacter();
  character.textContent = selected.emoji;
  $("characterName").textContent = selected.name;
}

// ---------- ToDo ----------
let todos = loadData("todos", []);

if (!Array.isArray(todos)) todos = [];

todos = todos.map(todo => ({
  text: String(todo.text || ""),
  priority: ["高", "中", "低"].includes(todo.priority) ? todo.priority : "中",
  completed: Boolean(todo.completed)
}));

function saveTodos() {
  saveData("todos", todos);
}

function showTodos() {
  todoList.innerHTML = "";

  let remaining = 0;

  todos.forEach((todo, index) => {
    const li = document.createElement("li");

    if (todo.completed) {
      li.classList.add("todo-done");
    }

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = todo.completed;
    checkbox.setAttribute("aria-label", `${todo.text}を完了`);

  
checkbox.addEventListener("change", () => {
  // 達成したら、そのToDoをすぐ削除
  todos.splice(index, 1);

  // サイコロは1個だけ獲得
  diceCount++;

  diceResult.textContent = "🎲 サイコロを1個ゲット！";

  cheerCharacter("やったね！すごろくを回そう！", "😸");
  showToast("ミッション達成！サイコロGET！", "🎉");

  saveTodos();
  saveGame();

  showTodos();
  showGame();
});


    const span = document.createElement("span");
    span.textContent = todo.text;
    span.className = "todo-text";

    if (todo.completed) {
      span.classList.add("completed");
    } else {
      remaining++;
    }

    const priority = document.createElement("span");
    priority.textContent = `重要度：${todo.priority}`;

    priority.className =
      `priority priority-${todo.priority === "高" ? "high" :
      todo.priority === "低" ? "low" : "medium"}`;

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "削除";
    deleteButton.className = "delete-button";

    deleteButton.addEventListener("click", () => {
      todos.splice(index, 1);
      saveTodos();
      showTodos();
    });

    li.append(checkbox, span, priority, deleteButton);
    todoList.appendChild(li);
  });

  count.textContent =
    `残り ${remaining} 件（全部で ${todos.length} 件）`;
}

function addTodo() {
  const text = todoInput.value.trim();

  if (!text) {
    showToast("やることを入力してね！", "📝");
    todoInput.focus();
    return;
  }

  todos.push({
    text,
    priority: priorityInput.value,
    completed: false
  });

  saveTodos();
  showTodos();

  todoInput.value = "";
  todoInput.focus();

  cheerCharacter("新しいミッションが増えたよ！", "😺");
  showToast("追加完了！今日も一歩前進！", "🌱");
}

addButton.addEventListener("click", addTodo);

todoInput.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    addTodo();
  }
});

// ---------- 盤面 ----------
const specialCells = {
  4: { emoji: "⭐", type: "advance", message: "ラッキー！2マス進もう！" },
  6: { emoji: "🐰", type: "character", reward: "rabbit" },
  8: { emoji: "🎁", type: "bonus", message: "プレゼント！サイコロを1個ゲット！" },
  10: { emoji: "🥫", type: "trash", reward: "can" },
  12: { emoji: "🌀", type: "back", message: "おっと！2マス戻っちゃった！" },
  14: { emoji: "🐻", type: "character", reward: "bear" },
  18: { emoji: "🧃", type: "trash", reward: "juice" },
  20: { emoji: "🌈", type: "bonus", message: "虹のパワー！サイコロを1個ゲット！" },
  23: { emoji: "🦊", type: "character", reward: "fox" },
  24: { emoji: "⭐", type: "advance", message: "またまたラッキー！2マス進もう！" },
  25: { emoji: "🍌", type: "trash", reward: "banana" },
  27: { emoji: "🎁", type: "bonus", message: "プレゼントだ！サイコロを1個ゲット！" }
};


function showGame() {
  $("stage").textContent = stage;
  $("position").textContent = position;
  $("diceCount").textContent = diceCount;
  $("clearCount").textContent = clearCount;

  rollButton.disabled = diceCount <= 0 || isPlaying;

  board.innerHTML = "";

  for (let i = 1; i <= 30; i++) {
    const cell = document.createElement("div");
    cell.className = "cell";

    const special = specialCells[i];

    let emoji = special ? special.emoji : "🌿";

    if (i === 1) emoji = "🏠";
    if (i === 30) emoji = "🏆";

   if (i === position) {
  cell.classList.add("current");
  emoji = currentCharacter().emoji;
}

    if (i === 30) {
      cell.classList.add("goal");
    }

    if (special) {
      cell.classList.add(`cell-${special.type}`);
    }

    const icon = document.createElement("span");
    icon.textContent = emoji;

    const number = document.createElement("small");
    number.textContent = i;

    cell.append(icon, number);
    board.appendChild(cell);
  }
}

// ---------- コレクション ----------
function showCollections() {
  const characterArea = $("characterCollection");
  const trashArea = $("trashCollection");

  characterArea.innerHTML = "";
  trashArea.innerHTML = "";

  characters.forEach(item => {
    const unlocked = unlockedCharacters.includes(item.id);

    const button = document.createElement("button");

    button.className =
      `collection-item ${unlocked ? "unlocked" : "locked"} ` +
      `${selectedCharacter === item.id ? "selected" : ""}`;

    button.disabled = !unlocked || isPlaying;

    button.innerHTML =
      `<span>${unlocked ? item.emoji : "🔒"}</span>` +
      `<small>${unlocked ? item.name : `マス${item.unlockAt}でGET`}</small>`;

    button.addEventListener("click", () => {
      if (!unlocked) return;

      selectedCharacter = item.id;

      saveGame();
      updateCharacterDisplay();
      showGame();
      showCollections();

      showToast(`${item.name}にチェンジ！`, item.emoji);
    });

    characterArea.appendChild(button);
  });

  trashEmojis.forEach(item => {
    const unlocked = unlockedTrash.includes(item.id);

    const badge = document.createElement("div");

    badge.className =
      `collection-item ${unlocked ? "unlocked" : "locked"}`;

    badge.innerHTML =
      `<span>${unlocked ? item.emoji : "🔒"}</span>` +
      `<small>${unlocked ? item.name : `マス${item.unlockAt}でGET`}</small>`;

    trashArea.appendChild(badge);
  });
}

// ---------- サイコロ・移動 ----------
const diceAngles = {
  1: [0, 0],
  2: [-90, 0],
  3: [0, -90],
  4: [0, 90],
  5: [90, 0],
  6: [0, 180]
};

async function roll3DDice(number) {
  const [x, y] = diceAngles[number];

  diceCube.style.transform = "rotateX(0deg) rotateY(0deg)";

  if (typeof diceCube.animate === "function") {
    const animation = diceCube.animate([
      {
        transform: "rotateX(0deg) rotateY(0deg) scale(1)"
      },
      {
        transform: "rotateX(540deg) rotateY(540deg) scale(1.18)",
        offset: 0.65
      },
      {
        transform:
          `rotateX(${x + 720}deg) rotateY(${y + 720}deg) scale(1)`
      }
    ], {
      duration: 1250,
      easing: "cubic-bezier(.2,.8,.3,1)"
    });

    try {
      await animation.finished;
    } catch (_) {
      // アニメーション中断時
    }

    animation.cancel();
  }

  diceCube.style.transform = `rotateX(${x}deg) rotateY(${y}deg)`;
}

async function moveCharacter(steps) {
  for (let i = 0; i < steps && position < 30; i++) {
    position++;
    showGame();

    const currentCell = board.querySelector(".current");

    if (currentCell && typeof currentCell.animate === "function") {
      currentCell.animate([
        { transform: "translateY(0) scale(1)" },
        { transform: "translateY(-16px) scale(1.12)" },
        { transform: "translateY(0) scale(1)" }
      ], {
        duration: 600,
        easing: "ease-in-out"
      });
    }

    if (typeof character.animate === "function") {
      character.animate([
        { transform: "translateY(0) rotate(0)" },
        { transform: "translateY(-18px) rotate(-8deg)" },
        { transform: "translateY(0) rotate(8deg)" },
        { transform: "translateY(0) rotate(0)" }
      ], {
        duration: 600,
        easing: "ease-in-out"
      });
    }

    await wait(700);
  }
}

// ---------- マスのイベント ----------
async function handleCellEvent() {
  const event = specialCells[position];

  if (!event) return;

  if (event.type === "advance") {
    gameMessage.textContent = `⭐ ${event.message}`;
    showToast(event.message, "⭐");
    await moveCharacter(2);

  } else if (event.type === "back") {
    gameMessage.textContent = `🌀 ${event.message}`;
    showToast(event.message, "🌀");
    position = Math.max(1, position - 2);

  } else if (event.type === "bonus") {
    diceCount++;
    gameMessage.textContent = event.message;
    diceResult.textContent = "🎲 ボーナスサイコロを1個獲得！";
    showToast(event.message, "🎁");

  } else if (event.type === "character") {
    const item = characters.find(
      characterItem => characterItem.id === event.reward
    );

    if (item && !unlockedCharacters.includes(item.id)) {
      unlockedCharacters.push(item.id);

      gameMessage.textContent = `${item.name}が仲間になったよ！`;
      cheerCharacter(`${item.name}が仲間になったよ！`, item.emoji);
      showToast(`${item.name}をGET！コレクションに追加！`, item.emoji);

    } else if (item) {
      gameMessage.textContent = `${item.name}にまた会えたね！`;
      showToast("仲間に再会！", item.emoji);
    }

  } else if (event.type === "trash") {
    const item = trashEmojis.find(
      trashItem => trashItem.id === event.reward
    );

    if (item && !unlockedTrash.includes(item.id)) {
      unlockedTrash.push(item.id);

      gameMessage.textContent = `${item.name}の絵文字が解放されたよ！`;
      showToast(`${item.name}のゴミ絵文字をGET！`, item.emoji);
      showTrash();

    } else if (item) {
      gameMessage.textContent = `${item.name}を発見！`;
      showToast("ゴミ図鑑の絵文字を発見！", item.emoji);
    }
  }

  saveGame();
  updateCharacterDisplay();
  showCollections();
  showGame();
}

// ---------- ゴール ----------
async function checkGoal() {
  if (position < 30) return false;

  clearCount++;
  diceCount++;

  gameMessage.textContent = "🎉 ゴール！！おめでとう！！";
  diceResult.textContent = "🏆 ステージクリア！ボーナスサイコロ1個！";

  cheerCharacter("ゴール！！すごい！", "🥳");
  showToast("ステージクリア！おめでとう！", "🏆");

  saveGame();
  showGame();

  await wait(1600);

  stage++;
  position = 1;

  gameMessage.textContent = `ステージ ${stage} に出発！`;
  diceResult.textContent = "新しい冒険が始まるよ！";

  updateCharacterDisplay();
  saveGame();
  showGame();

  return true;
}

// ---------- サイコロボタン ----------
rollButton.addEventListener("click", async () => {
  if (isPlaying || diceCount <= 0) return;

  isPlaying = true;
  diceCount--;

  saveGame();
  showGame();

  const roll = Math.floor(Math.random() * 6) + 1;

  diceResult.textContent = `🎲 ${roll} が出たよ！`;

  try {
    await roll3DDice(roll);
    await moveCharacter(roll);
    await handleCellEvent();
    await checkGoal();

  } catch (error) {
    console.error("サイコロ処理でエラー:", error);
    gameMessage.textContent = "もう一度サイコロを振ってみてね！";

  } finally {
    isPlaying = false;

    saveGame();
    showGame();
    showCollections();
  }
});


// ---------- ゴミ・掃除 ----------
let trash = Math.max(0, Number(loadData("trash", 0)) || 0);

let lastTrashUpdate = Number(
  loadData("lastTrashUpdate", Date.now())
);

if (!Number.isFinite(lastTrashUpdate) || lastTrashUpdate <= 0) {
  lastTrashUpdate = Date.now();
}

function saveTrash() {
  saveData("trash", trash);
  saveData("lastTrashUpdate", lastTrashUpdate);
}

function showTrash() {
  if (!trashBackground || isCleaning) return;

  trashBackground.innerHTML = "";

  trashCount.textContent = `ゴミ：${trash}個`;

  if (trash === 0) {
    trashMessage.textContent = "お部屋はきれいです！✨";
  } else if (trash < 10) {
    trashMessage.textContent = "少し散らかってきたかも！";
  } else if (trash < 30) {
    trashMessage.textContent = "そろそろ掃除しよう！";
  } else {
    trashMessage.textContent = "大変！お部屋がゴミだらけ！";
  }

  const baseEmojis = ["🗑️", "📰", "📦", "🧻"];

  const unlockedItems = trashEmojis
    .filter(item => unlockedTrash.includes(item.id))
    .map(item => item.emoji);

  const emojis = [...baseEmojis, ...unlockedItems];

  for (let i = 0; i < Math.min(trash, 120); i++) {
    const item = document.createElement("span");

    item.className = "floating-trash";

    item.textContent =
      emojis[Math.floor(Math.random() * emojis.length)];

    item.style.left = `${Math.random() * 96}%`;
    item.style.top = `${Math.random() * 96}%`;

    item.style.transform =
      `rotate(${Math.random() * 60 - 30}deg)`;

    trashBackground.appendChild(item);
  }
}

function updateTrash() {
  if (isCleaning) return;

  const now = Date.now();

  const elapsedMinutes = Math.floor(
    (now - lastTrashUpdate) / 60000
  );

  if (elapsedMinutes > 0) {
    trash += elapsedMinutes;
    lastTrashUpdate += elapsedMinutes * 60000;

    saveTrash();
    showTrash();
  }
}

// ---------- 掃除ボタン ----------
cleanButton.addEventListener("click", async () => {
  if (isCleaning) return;

  isCleaning = true;
  cleanButton.disabled = true;

  document.querySelectorAll(".floating-trash").forEach((item, index) => {
    item.classList.add("sweeping");
    item.style.animationDelay = `${(index % 8) * 0.035}s`;
  });

  const broom = document.createElement("div");
  broom.className = "cleaning-broom";
  broom.textContent = "🧹";

  document.body.appendChild(broom);

  await wait(1550);

  trash = 0;
  lastTrashUpdate = Date.now();

  saveTrash();

  trashBackground.innerHTML = "";
  trashCount.textContent = "ゴミ：0個";
  trashMessage.textContent = "お部屋はきれいです！✨";

  broom.remove();

  showToast("お掃除完了！お部屋ピカピカ！", "✨");

  const message = document.createElement("div");
  message.className = "clean-message";
  message.textContent = "✨ お掃除完了！ ✨";

  document.body.appendChild(message);

  await wait(1500);

  message.remove();

  isCleaning = false;
  cleanButton.disabled = false;
});

// ---------- 最初の表示 ----------
function updateCharacterDisplay() {
  const selected = currentCharacter();

  character.textContent = selected.emoji;
  $("characterName").textContent = selected.name;
}
showTodos();
showGame();
showCollections();
updateTrash();
showTrash();
saveTrash();

setInterval(updateTrash, 1000);
