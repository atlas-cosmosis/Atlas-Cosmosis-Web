// Atlas Cosmosis shared MarketSimKit (v5.0 genre micro-engine)
// Reusable multi-hub turn-based trading, heat/audit, upgrade, and 15/30/endless loop engine.
window.AtlasMarketSimKit = (function () {
  function randInt(lo, hi) {
    return Math.floor(lo + Math.random() * (hi - lo + 1));
  }

  function createMarket(config) {
    const cfg = config || {};
    const gameId = cfg.gameId || 'offset-syndicate';
    const commodities = cfg.commodities || [];
    const hubs = cfg.hubs || [];
    const events = cfg.events || [];
    const bridge = window.AtlasGameBridge;
    if (bridge) bridge.hello(gameId);

    const state = {
      mode: '15',
      maxTurns: 15,
      turn: 1,
      hubIndex: 0,
      cash: cfg.startCash || 2500,
      debt: cfg.startDebt || 2000,
      interestRate: cfg.interestRate || 0.08,
      capacity: cfg.startCapacity || 80,
      heat: 0,
      inventory: {},
      avgCost: {},
      prices: {},
      headline: '',
      finished: false
    };

    function rollPrices(hubIdx) {
      const hub = hubs[hubIdx] || {};
      const next = {};
      for (const c of commodities) {
        const mult = (hub.bias && hub.bias[c.id]) || 1;
        const base = randInt(c.min, c.max);
        next[c.id] = Math.max(5, Math.round(base * mult));
      }
      let headline = 'Standard market clearing across Australian registries.';
      if (events.length && Math.random() < 0.62) {
        const ev = events[Math.floor(Math.random() * events.length)];
        headline = ev.text;
        if (ev.target && next[ev.target] != null) {
          next[ev.target] = Math.max(5, Math.round(next[ev.target] * (ev.mult || 1)));
        }
        if (ev.heatDelta) state.heat = Math.max(0, Math.min(100, state.heat + ev.heatDelta));
      }
      state.prices = next;
      state.headline = headline;
    }

    function start(mode) {
      state.mode = String(mode || '15');
      state.maxTurns = state.mode === 'endless' ? Infinity : (state.mode === '30' ? 30 : 15);
      state.turn = 1;
      state.hubIndex = 0;
      state.cash = cfg.startCash || 2500;
      state.debt = cfg.startDebt || 2000;
      state.capacity = cfg.startCapacity || 80;
      state.heat = 0;
      state.inventory = {};
      state.avgCost = {};
      for (const c of commodities) {
        state.inventory[c.id] = 0;
        state.avgCost[c.id] = 0;
      }
      state.finished = false;
      rollPrices(0);
      return state;
    }

    function usedSpace() {
      let sum = 0;
      for (const k of Object.keys(state.inventory)) sum += state.inventory[k] || 0;
      return sum;
    }

    function netWorth() {
      let invVal = 0;
      for (const c of commodities) {
        invVal += (state.inventory[c.id] || 0) * (state.prices[c.id] || c.min);
      }
      return Math.round(state.cash + invVal - state.debt);
    }

    function buy(id, qty) {
      const p = state.prices[id];
      const free = state.capacity - usedSpace();
      const n = Math.min(Math.max(0, Math.floor(qty)), free, Math.floor(state.cash / Math.max(1, p)));
      if (n <= 0) return false;
      const prevQty = state.inventory[id] || 0;
      const prevVal = prevQty * (state.avgCost[id] || 0);
      state.cash -= n * p;
      state.inventory[id] = prevQty + n;
      state.avgCost[id] = Math.round((prevVal + n * p) / (prevQty + n));
      const item = commodities.find(x => x.id === id);
      if (item && item.shady) state.heat = Math.min(100, state.heat + Math.ceil(n * 0.45));
      if (bridge) bridge.sfx('cash');
      return true;
    }

    function sell(id, qty) {
      const p = state.prices[id];
      const owned = state.inventory[id] || 0;
      const n = Math.min(Math.max(0, Math.floor(qty)), owned);
      if (n <= 0) return false;
      state.cash += n * p;
      state.inventory[id] = owned - n;
      if (state.inventory[id] === 0) state.avgCost[id] = 0;
      if (bridge) bridge.sfx('cash');
      return true;
    }

    function payDebt(amount) {
      const n = Math.min(state.debt, Math.max(0, Math.floor(amount)), state.cash);
      if (n <= 0) return false;
      state.cash -= n;
      state.debt -= n;
      if (bridge) bridge.sfx('signalOK');
      return true;
    }

    function travel(hubIdx) {
      if (state.finished) return null;
      state.hubIndex = hubIdx;
      state.turn++;
      if (state.debt > 0) state.debt = Math.round(state.debt * (1 + state.interestRate));
      state.heat = Math.max(0, state.heat - 6);
      rollPrices(hubIdx);
      let raid = null;
      if (state.heat >= 35 && Math.random() < (state.heat - 20) / 140) {
        const fine = Math.round(Math.min(state.cash * 0.35, 400 + state.heat * 18));
        state.cash = Math.max(0, state.cash - fine);
        state.heat = Math.max(0, state.heat - 25);
        raid = { fine, text: 'Clean Energy Regulator audit! Fined $' + fine.toLocaleString() + ' for questionable credit claims.' };
        if (bridge) bridge.sfx('alert');
      } else if (bridge) {
        bridge.sfx('click');
      }
      if (state.turn > state.maxTurns) {
        finish();
      }
      return { raid, finished: state.finished };
    }

    function finish() {
      if (state.finished) return;
      state.finished = true;
      const nw = netWorth();
      const won = nw >= (cfg.winNetWorth || 5000);
      if (bridge) {
        bridge.sfx(won ? 'achievement' : 'alert');
        bridge.reportScore(gameId, {
          score: Math.max(0, nw),
          won,
          correct: won ? 1 : 0,
          total: 1,
          fragment: won,
          mode: state.mode
        });
      }
    }

    return { state, start, usedSpace, netWorth, buy, sell, payDebt, travel, finish };
  }

  return Object.freeze({ createMarket, randInt });
})();
