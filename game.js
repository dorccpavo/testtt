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
  ["balance", "won", "bet", "status", "minus", "plus", "spin", "lever", "reset", "payouts"]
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

async function stopReel(reel, result, index) {
  reel.classList.remove("match");
  if (reducedMotion.matches || typeof reel.animate !== "function") {
    showSymbol(reel, result);
    return;
  }

  const display = reel.firstElementChild;
  const strip = document.createElement("div");
  strip.className = "reel-strip";
  strip.setAttribute("aria-hidden", "true");
  const steps = 11 + index * 4;
  const sequence = Array.from({ length: steps - 1 }, (_, step) =>
    symbols[(step + index * 2) % symbols.length].icon
  );
  for (const icon of [display.textContent, ...sequence, result.icon, symbols[index].icon]) {
    const cell = document.createElement("span");
    cell.textContent = icon;
    strip.append(cell);
  }

  reel.append(strip);
  reel.classList.add("rolling");
  try {
    const animation = strip.animate([
      { transform: "translateY(0)", filter: "blur(0)", easing: "cubic-bezier(.38, 0, .73, .6)" },
      { transform: `translateY(-${steps * 70}%)`, filter: "blur(2.5px)", offset: .58, easing: "cubic-bezier(.12, .52, .37, 1)" },
      { transform: `translateY(-${steps * 100 + 5}%)`, filter: "blur(0)", offset: .92, easing: "ease-out" },
      { transform: `translateY(-${steps * 100}%)`, filter: "blur(0)" },
    ], { duration: 1000 + index * 280, fill: "forwards" });
    await animation.finished;
  } finally {
    showSymbol(reel, result);
    strip.remove();
    reel.classList.remove("rolling");
  }
}

function renderControls() {
  ui.balance.textContent = balance.toLocaleString("zh-CN");
  ui.won.textContent = reward.toLocaleString("zh-CN");
  ui.bet.textContent = stakes[stakeIndex];
  ui.spin.disabled = spinning || balance < stakes[stakeIndex];
  ui.lever.disabled = ui.spin.disabled;
  ui.lever.classList.toggle("pulled", spinning);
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

async function spin() {
  const stake = stakes[stakeIndex];
  if (spinning || balance < stake) return;
  spinning = true;
  balance -= stake;
  reward = 0;
  ui.status.classList.remove("win");
  ui.status.textContent = "转轮旋转中…";
  renderControls();

  const results = reels.map(chooseSymbol);
  await Promise.allSettled(reels.map((reel, index) => stopReel(reel, results[index], index)));
  settle(results, stake);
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
  ui.status.textContent = "拉动侧杆或按下「旋转」开始。";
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
ui.lever.addEventListener("click", spin);
ui.reset.addEventListener("click", reset);
renderControls();
