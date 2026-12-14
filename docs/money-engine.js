/**
 * PengeLeg Money & Shop Engine (0. klasse -> 3. klasse+)
 * Danish krone coins (1, 2, 5, 10, 20 kr.) and banknotes (50, 100 kr.),
 * interactive checkout ("Betal præcis") and change calculation ("Byttepenge").
 */
(function (globalScope) {
  "use strict";

  const LEVEL_INFO = [
    { level: 1, title: "Niveau 1", grade: "0. klasse", desc: "Betal 2–10 kr. med 1-, 2- og 5-kroner" },
    { level: 2, title: "Niveau 2", grade: "0.–1. kl.", desc: "Betal 11–20 kr. (med 10-krone)" },
    { level: 3, title: "Niveau 3", grade: "1. klasse", desc: "Betal 21–50 kr. (med 20-krone)" },
    { level: 4, title: "Niveau 4", grade: "1.–2. kl.", desc: "Byttepenge fra 10 kr. og 20 kr." },
    { level: 5, title: "Niveau 5", grade: "2. klasse", desc: "Køb 2 varer sammen og betal i kassen" },
    { level: 6, title: "Niveau 6+", grade: "2.–3. kl.", desc: "Byttepenge & indkøb op til 100 kr." }
  ];

  const SHOP_ITEMS = [
    { name: "is", def: "isen", emoji: "🍦" },
    { name: "æble", def: "æblet", emoji: "🍎" },
    { name: "banan", def: "bananen", emoji: "🍌" },
    { name: "slik", def: "slikket", emoji: "🍬" },
    { name: "kage", def: "kagen", emoji: "🎂" },
    { name: "pizza", def: "pizzaen", emoji: "🍕" },
    { name: "popcorn", def: "popcornene", emoji: "🍿" },
    { name: "fodbold", def: "fodbolden", emoji: "⚽️" },
    { name: "basketball", def: "basketballen", emoji: "🏀" },
    { name: "ballon", def: "ballonen", emoji: "🎈" },
    { name: "gave", def: "gaven", emoji: "🎁" },
    { name: "legetøjsbil", def: "bilen", emoji: "🚗" },
    { name: "klodser", def: "klodserne", emoji: "🧱" },
    { name: "bog", def: "bogen", emoji: "📖" },
    { name: "blyant", def: "blyanten", emoji: "✏️" },
    { name: "jordbær", def: "jordbærrene", emoji: "🍓" },
    { name: "pandekage", def: "pandekagen", emoji: "🥞" },
    { name: "bamse", def: "bamsen", emoji: "🧸" }
  ];

  const DENOMINATIONS = {
    1:  { val: 1,  kind: "silver", hole: true,  label: "1 kr" },
    2:  { val: 2,  kind: "silver", hole: true,  label: "2 kr" },
    5:  { val: 5,  kind: "silver", hole: true,  label: "5 kr" },
    10: { val: 10, kind: "gold",   hole: false, label: "10 kr" },
    20: { val: 20, kind: "gold",   hole: false, label: "20 kr" },
    50: { val: 50, kind: "bill50", hole: false, label: "50 kr" },
    100:{ val: 100,kind: "bill100",hole: false, label: "100 kr" }
  };

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildChangeChoices(answer, count, minVal, maxVal) {
    const set = new Set([answer]);
    const deltas = [-1, 1, -2, 2, -3, 3, -5, 5, -10, 10, 4, -4];
    for (const d of shuffle(deltas)) {
      if (set.size >= count) break;
      const cand = answer + d;
      if (cand >= minVal && cand <= maxVal) set.add(cand);
    }
    let off = 1;
    while (set.size < count && off < 100) {
      if (answer + off <= maxVal) set.add(answer + off);
      if (set.size < count && answer - off >= minVal) set.add(answer - off);
      off += 1;
    }
    return shuffle(Array.from(set)).map((val, i) => ({
      id: `ch_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      value: val,
      label: `${val} kr.`,
      isCorrect: val === answer,
      eliminated: false
    }));
  }

  function nextSmartCoin(remaining, availableCoins) {
    const sorted = [...availableCoins].sort((a, b) => b - a);
    for (const c of sorted) {
      if (c <= remaining) return c;
    }
    return sorted[sorted.length - 1] || 1;
  }

  function genLevel1() {
    // 0. klasse: Pay 2-10 kr with 1, 2, 5 kr coins
    const item = pick(SHOP_ITEMS);
    const price = randInt(2, 10);
    return {
      key: `pay1:${price}:${item.name}`,
      level: 1,
      mode: "pay",
      items: [{ ...item, price }],
      targetAmount: price,
      coins: [1, 2, 5],
      spokenPrompt: `Læg ${price} kroner for ${item.def}.`,
      answerSpoken: `Det kostede ${price} kroner!`
    };
  }

  function genLevel2() {
    // 0.-1. kl.: Pay 11-20 kr with 1, 2, 5, 10 kr coins
    const item = pick(SHOP_ITEMS);
    const price = randInt(11, 20);
    return {
      key: `pay2:${price}:${item.name}`,
      level: 2,
      mode: "pay",
      items: [{ ...item, price }],
      targetAmount: price,
      coins: [1, 2, 5, 10],
      spokenPrompt: `Læg ${price} kroner for ${item.def}.`,
      answerSpoken: `Det kostede ${price} kroner!`
    };
  }

  function genLevel3() {
    // 1. klasse: Pay 21-49 kr with 1, 2, 5, 10, 20 kr coins
    const item = pick(SHOP_ITEMS);
    const price = randInt(21, 49);
    return {
      key: `pay3:${price}:${item.name}`,
      level: 3,
      mode: "pay",
      items: [{ ...item, price }],
      targetAmount: price,
      coins: [1, 2, 5, 10, 20],
      spokenPrompt: `Læg ${price} kroner for ${item.def}.`,
      answerSpoken: `Det kostede ${price} kroner!`
    };
  }

  function genLevel4() {
    // 1.-2. kl.: Change from 10 kr or 20 kr
    const item = pick(SHOP_ITEMS);
    const paidWith = Math.random() < 0.5 ? 10 : 20;
    const price = paidWith === 10 ? randInt(2, 9) : randInt(6, 18);
    const change = paidWith - price;
    return {
      key: `chg4:${paidWith}-${price}`,
      level: 4,
      mode: "change",
      items: [{ ...item, price }],
      paidWith,
      targetAmount: change,
      spokenPrompt: `${item.def.charAt(0).toUpperCase() + item.def.slice(1)} koster ${price} kroner. Du betaler med ${paidWith} kroner. Hvor meget får du tilbage?`,
      answerSpoken: `Du får ${change} kroner tilbage!`,
      hintText: `Tænk: ${paidWith} kr. − ${price} kr. = ?`,
      choices: buildChangeChoices(change, 6, 1, paidWith - 1)
    };
  }

  function genLevel5() {
    // 2. klasse: Buy 2 items together (sum 12-55 kr) and pay exact coins/50-bill
    const shuffled = shuffle(SHOP_ITEMS);
    const it1 = shuffled[0];
    const it2 = shuffled[1];
    const p1 = randInt(4, 24);
    const p2 = randInt(4, 25);
    const total = p1 + p2;
    const coins = total >= 40 ? [1, 2, 5, 10, 20, 50] : [1, 2, 5, 10, 20];
    return {
      key: `pay5:${p1}+${p2}`,
      level: 5,
      mode: "pay",
      items: [{ ...it1, price: p1 }, { ...it2, price: p2 }],
      targetAmount: total,
      coins,
      spokenPrompt: `Du køber to ting til ${p1} kroner og ${p2} kroner. Betal i kassen!`,
      answerSpoken: `Samlet pris var ${total} kroner!`
    };
  }

  function genLevel6Plus(level) {
    // 2.-3. kl.+: Mix of 50/100 kr change & bigger 2-item checkout up to 95 kr
    if (Math.random() < 0.6) {
      const item = pick(SHOP_ITEMS);
      const paidWith = level === 6 ? 50 : pick([50, 100]);
      const price = paidWith === 50 ? randInt(12, 44) : randInt(25, 88);
      const change = paidWith - price;
      return {
        key: `chg6:${paidWith}-${price}`,
        level,
        mode: "change",
        items: [{ ...item, price }],
        paidWith,
        targetAmount: change,
        spokenPrompt: `Varen koster ${price} kroner. Du betaler med ${paidWith} kroner. Hvor meget får du tilbage?`,
        answerSpoken: `Du får ${change} kroner tilbage!`,
        hintText: `Tænk: ${paidWith} kr. − ${price} kr. = ?`,
        choices: buildChangeChoices(change, 6, 2, paidWith - 5)
      };
    }

    const shuffled = shuffle(SHOP_ITEMS);
    const p1 = randInt(15, 48);
    const p2 = randInt(12, Math.min(45, 95 - p1));
    const total = p1 + p2;
    return {
      key: `pay6:${p1}+${p2}`,
      level,
      mode: "pay",
      items: [{ ...shuffled[0], price: p1 }, { ...shuffled[1], price: p2 }],
      targetAmount: total,
      coins: [1, 2, 5, 10, 20, 50],
      spokenPrompt: `To varer koster ${p1} kroner og ${p2} kroner. Betal det samlede beløb!`,
      answerSpoken: `Samlet pris var ${total} kroner!`
    };
  }

  function generateTask(level, recentKeys) {
    const lvl = Math.max(1, level);
    const makeOne = () => {
      switch (lvl) {
        case 1: return genLevel1();
        case 2: return genLevel2();
        case 3: return genLevel3();
        case 4: return genLevel4();
        case 5: return genLevel5();
        default: return genLevel6Plus(lvl);
      }
    };
    let task = makeOne();
    if (recentKeys && recentKeys.size > 0) {
      for (let tries = 0; tries < 14; tries++) {
        if (!recentKeys.has(task.key)) break;
        task = makeOne();
      }
    }
    return task;
  }

  globalScope.PengeLegEngine = {
    LEVEL_INFO,
    DENOMINATIONS,
    nextSmartCoin,
    generateTask
  };
})(typeof window !== "undefined" ? window : globalThis);
