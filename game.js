"use strict";

const symbols = [
  { icon: "💎", name: "宝石", multiplier: 30, weight: 1 },
  { icon: "🌟", name: "星星", multiplier: 20, weight: 2 },
  { icon: "🔔", name: "铃铛", multiplier: 12, weight: 3 },
  { icon: "🍇", name: "葡萄", multiplier: 8, weight: 4 },
  { icon: "🍋", name: "柠檬", multiplier: 6, weight: 5 },
  { icon: "🍒", name: "樱桃", multiplier: 4, weight: 6 },
];
const initialBalance = 500;
const stakes = [5, 10, 20, 50, 100];
const tickets = symbols.flatMap(symbol => Array(symbol.weight).fill(symbol));
const reels = [...document.querySelectorAll(".reel")];
const ui = Object.fromEntries(
  ["balance", "won", "bet", "status", "minus", "plus", "spin", "reset", "payouts"]
    .map(id => [id, document.getElementById(id)])
);
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let balance = initialBalance;
let stakeIndex = 1;
let reward = 0;
let spinning = false;

function showSymbol(reel, symbol) {
  const display = reel.firstElementChild;
  display.textContent = symbol.icon;
  display.setAttribute("aria-label", symbol.name);
}

function chooseSymbol() {
  return tickets[Math.floor(Math.random() * tickets.length)];
}

function renderControls() {
  ui.balance.textContent = balance.toLocaleString("zh-CN");
  ui.won.textContent = reward.toLocaleString("zh-CN");
  ui.bet.textContent = stakes[stakeIndex];
  ui.spin.disabled = spinning || balance < stakes[stakeIndex];
  ui.minus.disabled = spinning || stakeIndex === 0;
  ui.plus.disabled = spinning || stakeIndex === stakes.length - 1 || stakes[stakeIndex + 1] > balance;
  ui.reset.disabled = spinning;
}

function settle(results, stake) {
  const matched = results.filter((symbol, index) =>
    results.some((other, otherIndex) => otherIndex !== index && symbol === other)
  );
  const multiplier = matched.length === 3 ? matched[0].multiplier : Number(matched.length === 2);
  reward = stake * multiplier;
  balance += reward;

  while (stakeIndex > 0 && stakes[stakeIndex] > balance) {
    stakeIndex--;
  }

  reels.forEach((reel, index) => reel.classList.toggle("match", matched.includes(results[index])));
  ui.status.classList.toggle("win", reward > 0);
  if (multiplier > 1) {
    ui.status.textContent = `三枚${matched[0].name}！获得 ${reward} 积分（×${multiplier}）。`;
  } else if (reward) {
    ui.status.textContent = `两枚${matched[0].name}！返还 ${reward} 积分。`;
  } else if (balance < stakes[0]) {
    ui.status.textContent = "积分不足，点击「重新开始」再玩一局。";
  } else {
    ui.status.textContent = "本轮未中奖，再试一次吧。";
  }
  spinning = false;
  renderControls();
}

function spin() {
  const stake = stakes[stakeIndex];
  if (spinning || balance < stake) return;
  spinning = true;
  balance -= stake;
  reward = 0;
  ui.status.classList.remove("win");
  ui.status.textContent = "转轮旋转中…";
  renderControls();

  const results = reels.map(chooseSymbol);
  const animate = !reducedMotion.matches;
  const stops = reels.map((reel, index) => new Promise(resolve => {
    reel.classList.remove("match");
    reel.classList.toggle("rolling", animate);
    const interval = animate ? setInterval(() => showSymbol(reel, chooseSymbol()), 85) : null;
    setTimeout(() => {
      clearInterval(interval);
      reel.classList.remove("rolling");
      showSymbol(reel, results[index]);
      resolve();
    }, animate ? 480 + 150 * index : 0);
  }));
  Promise.all(stops).then(() => settle(results, stake));
}

function reset() {
  balance = initialBalance;
  reward = 0;
  stakeIndex = 1;
  reels.forEach((reel, index) => {
    reel.classList.remove("match");
    showSymbol(reel, [symbols[5], symbols[1], symbols[0]][index]);
  });
  ui.status.classList.remove("win");
  ui.status.textContent = "设置本轮积分，然后开始旋转。";
  renderControls();
}

for (const symbol of symbols) {
  const item = document.createElement("li");
  const icons = document.createElement("span");
  icons.className = "symbols";
  icons.setAttribute("role", "img");
  icons.setAttribute("aria-label", `三枚${symbol.name}`);
  icons.textContent = symbol.icon.repeat(3);
  const multiplier = document.createElement("strong");
  multiplier.textContent = `×${symbol.multiplier}`;
  item.append(icons, multiplier);
  ui.payouts.append(item);
}

ui.minus.addEventListener("click", () => { stakeIndex--; renderControls(); });
ui.plus.addEventListener("click", () => { stakeIndex++; renderControls(); });
ui.spin.addEventListener("click", spin);
ui.reset.addEventListener("click", reset);
renderControls();
