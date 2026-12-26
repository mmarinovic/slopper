{
  const $ = (id) => document.getElementById(id),
    TAU = Math.PI * 2;
  const rng = (s) => () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* ---------- Rules. The world is W wide and y grows upward. The player hops by itself on every post it lands on. ---------- */
  let W = 360; /* 560 in a wide window */
  const DT = 1 / 120,
    G = 1150,
    JUMP = 610,
    RUN = 290,
    PUSH = 1150,
    REACH = 150,
    FULL = 640; /* REACH: the most one post may stand above the last, with room to spare */
  const MODES = {
    classic: { name: 'Classic', say: 'A new timeline every game.' },
    daily: { name: 'Daily', say: 'Same timeline all day. Beat your best.' },
  };
  const ACTS = {
    /* everything to pick up: from which post on, what it says, how long it lasts */
    like: { from: 2, name: 'Like', say: 'Like! A little lift' },
    repost: { from: 4, name: 'Repost', say: 'Repost! Up you go' },
    mute: { from: 9, name: 'Mute', say: 'All frozen. Smash them!', t: 6 },
    block: { from: 12, name: 'Block', say: 'Block ready: hits bounce back' },
    quote: { from: 16, name: 'Quote', say: 'Quote! Biggest launch' },
    reply: { from: 19, name: 'Reply', say: 'Reply! You shoot back', t: 8 },
    bookmark: { from: 24, name: 'Bookmark', say: 'Bookmarked! You have an extra life' },
    note: { from: 28, name: 'Community Note', say: 'Fake posts are marked', t: 18 },
    trending: { from: 32, name: 'Trending', say: 'Trending! Double points', t: 9 },
    del: { from: 36, name: 'Delete', say: 'Dragged to the trash!' },
    follow: { from: 40, name: 'Follow', say: 'A follower! It collects for you', t: 14 },
  };
  const BIRDS = [
    /* ids and prices are in people's saves, so they never change; free ones first, then by price, then by score; col: two colours for the bits that fly off */
    { id: 'crab', name: 'You', cost: 0, col: ['#1d8fe0', '#fff'] },
    { id: 'anon', name: 'Default Pic', cost: 0, col: ['#cfd9de', '#8295a3'] },
    { id: 'pip', name: 'Founder', cost: 0, col: ['#3a4256', '#ff5d3d'] },
    { id: 'mango', name: 'Reply Guy', cost: 20, col: ['#1d8fe0', '#0f8a6d'] },
    { id: 'buzz', name: 'Vibe Coder', cost: 30, col: ['#ff4fd8', '#35e0e8'] },
    { id: 'puff', name: 'Thread Guy', cost: 40, col: ['#ff5a70', '#c98a4b'] },
    { id: 'bubbles', name: 'Cold Plunge CEO', cost: 50, col: ['#dff6ff', '#9fdcf7'] },
    { id: 'minty', name: 'The VC', cost: 60, col: ['#2f9e62', '#c9f2d6'] },
    { id: 'mochi', name: 'Doomer', cost: 70, col: ['#7f8aa8', '#ffd34d'] },
    { id: 'hoot', name: 'Prompt Wizard', cost: 90, col: ['#5b3fc9', '#ffd34d'] },
    { id: 'comet', name: 'Ghostwriter', cost: 100, col: ['#f4f6ff', '#7cc4ff'] },
    { id: 'ace', name: 'Crypto Bro', cost: 120, col: ['#ff8a1f', '#ffd34d'] },
    { id: 'rose', name: 'Engagement Lord', goal: 1000, col: ['#ff2d63', '#ffc628'] },
    { id: 'king', name: 'AI Overlord', goal: 5000, col: ['#35e0e8', '#ff4fd8'] },
  ];
  const SKINS = ['#ffe0c2', '#f2c9a5', '#d99f74', '#a9714b', '#7a4d33', '#4f3022'],
    HAIRS = ['#1d1a2b', '#4a2c1a', '#8a5a34', '#e0b04a', '#c8502e', '#9aa1b3', '#ff5fa8', '#35c4e8'],
    TOPS = ['#1d8fe0', '#e2304f', '#0f8a6d', '#7a5cf0', '#e0921a', '#262b3d', '#f3f5fb', '#ff7ab8'];
  const STYLES = ['short', 'curls', 'long', 'bun', 'spikes', 'bald', 'cap', 'beanie'],
    EXTRAS = ['none', 'glasses', 'shades', 'beard', 'headset', 'crown', 'clown', 'halo'];
  const MEDALS = [
    [8000, 'Platinum', '#dff6ff', '#8fc4d9', 40],
    [4000, 'Gold', '#ffd75a', '#d99a1f', 20],
    [1500, 'Silver', '#e6ebf2', '#9aa7b8', 10],
    [500, 'Bronze', '#eda56d', '#b0653a', 5],
  ];
  const medalFor = (n) => MEDALS.find((m) => n >= m[0]);

  /* Post heights decide the course, so they come from this table of letter widths (from space to ~, in hundredths of the type size)
   and not from the font a device happens to draw with: everyone gets the same Daily. */
  const TYPE = 9.8,
    LEAD = 12.4,
    LEFT = 33;
  const WIDTHS =
    ' 21 24 41 60 60 92 78 24 29 29 38 56 21 38 21 34 69 46 60 64 65 65 66 60 67 66 21 23 54 56 54 52 83 73 70 71 72 63 60 74 73 29 42 70 60 91 76 76 69 76 70 64 64 71 71 104 69 67 63 29 34 29 48 52 28 55 60 54 60 58 38 60 58 24 24 56 24 91 58 60 60 60 38 51 39 58 55 80 54 53 48 30 26 30 57'
      .trim()
      .split(' ')
      .map(Number);
  const wide = (t) => {
    let n = 0;
    for (let i = 0; i < t.length; i++) n += WIDTHS[t.charCodeAt(i) - 32] || 60;
    return (n / 100) * TYPE;
  };
  const folded = (t, z, w, b = 1) => {
    const l = [''];
    for (const q of String(t).split(' ')) {
      const n = l.length - 1,
        k = l[n] ? l[n] + ' ' + q : q;
      if (l[n] && ((wide(k) * z) / TYPE) * b > w) l.push(q);
      else l[n] = k;
    }
    return l;
  };
  /* What is inside a post is drawn 232 wide and then fitted to the card. */
  const IN = 232;
  let PLAINW = 170,
    BIGW = 214,
    PAIRW = 170;
  const inside = (p) => {
    const m = POSTS[p][3];
    if (!m) return 0;
    const a = m.args;
    return (
      {
        guide: () => 30 + (a.length - 1) * 17,
        chart: () => 108,
        panes: () => 124,
        boxes: () => 116,
        term: () => 24 + a.length * 14.5,
        chat: () => 10 + a.length * 22,
        quote: () => 27 + folded(a[1], 10.9, IN - 20).length * 13.6 + 5,
      }[m.kind]?.() || 0
    );
  };
  const fitK = (w) =>
    W > 400
      ? (w - LEFT - 9) / IN
      : (w - 16) / IN; /* on a wide timeline a picture starts under the words, as in a real feed */
  const cardW = (p) => (POSTS[p][3] ? BIGW : PLAINW);
  const words1 = (p, w) => folded(POSTS[p][1], TYPE, w - LEFT - 9);
  const tall = (p, w = cardW(p)) => {
    const q = inside(p);
    return 21 + words1(p, w).length * LEAD + (q ? q * fitK(w) + 6 : 0) + 18;
  };

  const LINES = (id) =>
    $(id)
      .textContent.trim()
      .split('\n')
      .map((l) => l.split('|').map((q) => q.trim()));
  const STAIRS = LINES('steps'),
    STORY = LINES('story').map((q) => q[0]),
    BARKS = LINES('barks').map((q) => q[0]);
  let STEPW = 190;
  const STEPL = 11.8,
    stepRows = (t, n) =>
      folded(t, TYPE, STEPW - (n === 1 ? 40 : 36), n === 1 ? 1.09 : 1); /* a post in a thread */

  const MORE = {
    chart: [
      'Update: I held the chart upside down.',
      'Source: me, on a boat.',
      'The y-axis is feelings.',
      'Zoom out. No, further. Keep going.',
      "My mom says it's a good chart.",
      'The rest of the graph is suing me.',
    ],
    term: [
      'It then ordered 40 chairs.',
      'It has asked for a lawyer.',
      'It committed this. To production. On Friday.',
      "It says sorry. It's not sorry.",
      'P.S. That was your laptop.',
    ],
    chat: [
      "We're getting married in May.",
      'It has blocked me since.',
      'It then billed me for the talk.',
      'I read this at dinner. Alone now.',
      'It told the other bots.',
    ],
    guide: [
      'Step 9: apologize to everyone.',
      'Part 2 is a court date.',
      'This worked once, for a horse.',
      'Results may vary. Mine did not exist.',
      "I'm typing this from my car.",
    ],
    quote: [
      'I deleted my reply. Then I framed it.',
      'We are in the same room.',
      'He is my dentist.',
      'I also wrote the first post.',
    ],
    panes: [
      'One of them is a real person. Help him.',
      'The top left one is mining something.',
      "They voted. I'm not the boss now.",
      'The fan noise is a lifestyle.',
    ],
    boxes: [
      'The arrows cost extra.',
      'Box 3 is my cousin.',
      'It fell over while I drew it.',
      'This took four consultants.',
    ],
  }; /* behind Show more, by what the post shows */
  const mkBird = () => ({
    x: W / 2,
    y: 14,
    vx: 0,
    vy: 0,
    steer: 0,
    face: 1,
    alive: true,
    score: 0,
    flaps: [],
    row: 0,
    high: 0,
    hurt: 0,
    spin: 0,
    grace: 0,
    jump: 0,
    on: null,
    want: -99,
    off: -99,
  });
  let trial; /* one boss at once: only the test copy sets this */
  function mkWorld(mode, seed) {
    return {
      mode,
      seed,
      rnd: rng(seed),
      tick: 0,
      hand: false,
      mark: null,
      stood: null,
      markDue: 26 + (seed % 8),
      cam: -150,
      line: -150 + extra(save.set.diff, 'peek'),
      posts: [{ i: 0, kind: 'start', x: 0, w: W, h: 84, top: 14, vx: 0, fall: 0, gone: false }],
      row: 0,
      top: 14,
      last: W / 2,
      next: 0,
      stairs: seed % STAIRS.length,
      lastT: 0,
      step: 0,
      told: 0,
      coins: 0,
      due: 2,
      foes: [],
      shots: [],
      gifts: [],
      hero: mine().id,
      diff: save.set.diff,
      said: {},
      act: 0,
      boss: null,
      nextBoss: trial === undefined || mode === 'daily' ? FIRST : 3,
      trial: mode === 'daily' ? undefined : trial,
      stomps: 0,
      fire: [],
      blasts: [],
      toys: [],
      viral: 0,
      virals: 0,
      army: 0,
      boom: 0,
      bosses: 0,
      bolts: [],
      drops: [],
      walls: [],
      ult: 0,
      ults: 0,
      shout: null,
      perk: {},
      choice: null,
      extra: 0,
      net: 0,
      fx: { lurk: 0, slow: 0 },
      on: { mute: 0, reply: 0, note: 0, trending: 0, follow: 0 },
      shield: false,
      saved: false,
      pal: null,
      combo: 0,
      links: 0,
      comboEnd: 0,
      best: 0,
      got: null,
      met: {},
      thread: null,
      reading: 0,
      bark: 0,
      barks: shuffled(BARKS.length, seed ^ 0x2222),
      pops: [],
      birds: [mkBird()],
      ghost: null,
      ev: [],
      deck: dealt(seed ^ 0x51095109),
      mega: null,
      megas: 0,
      megaDue: 15 + (seed % 6),
      megaBag: shuffled(6, seed ^ 0x3e6a),
    };
  }
  /* One floor of the feed. Most floors are one post; polls and fakes put two side by side, and one of them holds. */
  function addRow(w) {
    const r = w.rnd,
      i = ++w.row,
      add = (o) => {
        const q = { i, vx: 0, fall: 0, gone: false, x0: o.x, ...o };
        w.posts.push(q);
        return q;
      },
      gap = 18 + Math.min(16, i * 0.25),
      low0 = w.top;
    const wide = W > 400,
      near = (x, cw, d) =>
        Math.max(3, Math.min(W - cw - 3, Math.max(w.last - cw / 2 - d, Math.min(w.last - cw / 2 + d, x))));
    const place = (cw, h) => {
      if (wide) {
        const s = r() < 0.5 ? -1 : 1,
          go = w.last + s * (cw / 2 + 90) > W - cw / 2 || w.last + s * (cw / 2 + 90) < cw / 2 ? -s : s;
        w.top += h + gap;
        const x = near(w.last - cw / 2 + go * (50 + r() * (cw / 2 + 10)), cw, cw / 2 + 60);
        w.last = x + cw / 2;
        return x;
      }
      const free = W - cw,
        at = w.last < W / 2 ? 0.5 + r() * 0.5 : r() * 0.5,
        x = r() < 0.22 ? r() * free : at * free;
      w.top += h + gap;
      w.last = x + cw / 2;
      return x;
    };
    const pair = (cw) => {
      if (!wide) return [3, W - cw - 3];
      const c = Math.max(cw + 12, Math.min(W - cw - 12, w.last));
      return [c - cw - 9, c + 9];
    };
    if (w.step) {
      /* a thread goes up like a staircase */
      const s = STAIRS[w.stairs % STAIRS.length],
        n = w.step,
        cw = STEPW,
        h = 19 + stepRows(s[n], n).length * STEPL + 7,
        dir = w.stairs % 2 ? -1 : 1;
      w.top += h + 18;
      const span = Math.min(W - cw, wide ? 420 : W);
      if (n === 1)
        w.stair = wide ? Math.max(0, Math.min(W - cw - span, w.last - cw / 2 - (dir > 0 ? 0 : span))) : 0;
      const x = w.stair + span * (dir > 0 ? (n - 1) / 4 : 1 - (n - 1) / 4);
      add({ kind: 'step', x, w: cw, h, top: w.top, text: s[n], who: s[0], n, th: w.stairs });
      w.last = x + cw / 2;
      if (++w.step > 5) {
        w.step = 0;
        w.stairs++;
      }
      return;
    }
    let p = w.deck[w.next++ % w.deck.length],
      kind = POSTS[p][3]?.kind || '';
    if (i > 6 && i % 9 === 0 && w.told < STORY.length) {
      const h = 21 + folded(STORY[w.told], TYPE, PLAINW + 14 - LEFT - 9).length * LEAD + 18,
        cw = PLAINW + 14;
      const x = place(cw, h);
      add({ kind: 'story', x, w: cw, h, top: w.top, n: w.told++ });
      gifts(w, i, r);
      return;
    }
    while (
      i < 7 ? kind : kind && !['thread', 'poll', 'ad', 'article'].includes(kind) && tall(p) > REACH * 1.5
    ) {
      p = w.deck[w.next++ % w.deck.length];
      kind = POSTS[p][3]?.kind || '';
    }
    if (kind === 'thread' || (i > 9 && i - w.lastT > 38)) {
      w.lastT = i;
      w.step = 1;
      w.row--;
      addRow(w);
      return;
    }
    if (kind === 'article') {
      w.top += 98 + gap;
      const cw = Math.min(W, 560),
        x = wide ? near(w.last - cw / 2, cw, 0) : 0;
      add({ kind, p, x, w: cw, h: 98, top: w.top });
      w.last = x + cw / 2;
    } else if (kind === 'poll') {
      const v = POSTS[p][3].args.slice(1, 3).map((q) => +q.slice(q.lastIndexOf(':') + 1)),
        cw = PAIRW,
        flip = r() < 0.5,
        h = 58;
      w.top += h + gap;
      const [L, R] = pair(cw);
      for (const k of [0, 1])
        add({
          kind,
          p,
          x: !!k !== flip ? R : L,
          w: cw,
          h,
          top: w.top,
          n: k,
          win: v[k] >= v[1 - k] && !(v[0] === v[1] && k),
          poll: 0,
        });
      w.last = (L + R + cw) / 2;
    } else if (kind === 'ad') {
      const cw = 184,
        h = 84,
        x = place(cw, h);
      add({ kind, p, x, w: cw, h, top: w.top });
    } else if (!kind && i > 21 && r() < 0.32) {
      let at = w.next + 200;
      while (POSTS[w.deck[at % w.deck.length]][3]) at++;
      const p2 = w.deck[at % w.deck.length],
        cw = PAIRW,
        h = Math.max(tall(p, cw), tall(p2, cw)),
        flip = r() < 0.5;
      w.next++;
      w.top += h + gap;
      const [L, R] = pair(cw),
        a = flip ? R : L;
      add({ kind: 'post', p, x: a, w: cw, h, top: w.top });
      add({ kind: 'fake', p: p2, x: flip ? L : R, w: cw, h, top: w.top });
      w.last = a + cw / 2;
    } else {
      const cw = cardW(p),
        h = tall(p),
        low = w.top;
      w.from = w.last;
      let x = place(cw, h);
      if (h + gap > REACH - 12 && wide) {
        /* too tall for one jump: a step beside it, near the last post */
        const mw = 190,
          from = x + cw / 2 - 0,
          at = Math.max(mw / 2 + 4, Math.min(W - mw / 2 - 4, w.from + (from > w.from ? 40 : -40))),
          right = at + mw / 2 + 14 + cw < W - 3 && (at - mw / 2 - 14 - cw < 3 || from >= at),
          l = MORE[kind] || MORE.chart;
        x = right ? at + mw / 2 + 14 : at - mw / 2 - 14 - cw;
        w.last = x + cw / 2;
        add({
          kind: 'more',
          text: l[(p + w.row) % l.length],
          open: 0,
          i: i - 1,
          x: at - mw / 2,
          w: mw,
          h: 24,
          top: low + (h + gap) * 0.52,
        });
      } else if (h + gap > REACH - 12) {
        x = x + cw / 2 > W / 2 ? W - cw - 3 : 3;
        w.last = x + cw / 2;
        const mw = W - cw > 150 ? 190 : W - cw - 14,
          l = MORE[kind] || MORE.chart;
        add({
          kind: 'more',
          text: l[(p + w.row) % l.length],
          open: 0,
          i: i - 1,
          x: x + cw / 2 > W / 2 ? Math.max(4, (x - mw) / 2) : Math.min(W - mw - 4, (x + cw + W - mw) / 2),
          w: mw,
          h: 24,
          top: low + (h + gap) * 0.52,
        });
      }
      add({ kind: 'post', p, x, w: cw, h, top: w.top });
      if (
        (i > 14 && r() < Math.min(0.4, 0.12 + i * 0.002)) ||
        (i > DIFFS[w.diff].foe && hash2(w.seed + i * 29) % 100 < extra(w.diff, 'guys'))
      ) {
        const left = x + cw / 2 > W / 2;
        w.foes.push({
          x: wide ? Math.max(26, Math.min(W - 26, left ? x - 70 : x + cw + 70)) : left ? 26 : W - 26,
          y: w.top - h / 2 + 6,
          p,
          wait: (60 + r() * 90) | 0,
          say: 0,
        });
      }
    }
    if (wide && i > 1) {
      const row = w.posts.filter((q) => q.i === i),
        a = Math.min(...row.map((q) => q.x)),
        b = Math.max(...row.map((q) => q.x + q.w));
      if (w.top - low0 > REACH - 12) {
        const m = w.posts.filter((q) => q.i === i - 1 && q.kind === 'more');
        sides(
          w,
          r,
          i - 1,
          Math.min(a, ...m.map((q) => q.x)),
          Math.max(b, ...m.map((q) => q.x + q.w)),
          low0 + (w.top - low0) * 0.52,
        );
      }
      sides(w, r, i, a, b, w.top);
    }
    gifts(w, i, r);
  }
  /* The rest of a wide timeline: more posts to jump on, some of them fake */
  function sides(w, r, i, a, b, top) {
    for (const s of [-1, 1]) {
      let e = s < 0 ? a - 18 - r() * 22 : b + 18 + r() * 22;
      while ((s < 0 ? e - PLAINW > 3 : e + PLAINW < W - 3) && r() < 0.93) {
        let n = w.next + 300 + ((r() * 90) | 0);
        while (POSTS[w.deck[n % w.deck.length]][3]) n++;
        const p = w.deck[n % w.deck.length],
          x = s < 0 ? e - PLAINW : e;
        w.posts.push({
          i,
          vx: 0,
          fall: 0,
          gone: false,
          x0: x,
          main: 0,
          kind: i > 21 && r() < 0.14 ? 'fake' : 'post',
          p,
          x,
          w: PLAINW,
          h: tall(p),
          top: top - r() * 12,
        });
        if (r() < 0.2) w.gifts.push({ kind: 'coin', x: x + PLAINW / 2, y: top + 34 });
        e += s * (PLAINW + 18 + r() * 22);
      }
    }
  }
  const seedOf = (w) => w.seed % 997;
  function gifts(w, i, r) {
    const a = r(),
      wide = W > 400,
      x = wide ? Math.max(30, Math.min(W - 30, w.last + (r() - 0.5) * 460)) : 30 + r() * (W - 60),
      b = r(),
      y = w.top + 34 + r() * 24;
    if (i >= w.megaDue && !w.step) {
      const n = (w.megaPut = (w.megaPut ?? -1) + 1);
      w.megaDue = i + 30 + ((seedOf(w) + n * 5) % 9);
      w.gifts.push({
        kind: Object.keys(MEGAS)[w.megaBag[n % 6]],
        x: wide ? Math.max(44, Math.min(W - 44, w.last + (b - 0.5) * 420)) : 44 + b * (W - 88),
        y: y + 14,
      });
      return;
    }
    if (i >= w.markDue && !w.step) {
      w.markDue = i + 80 + (seedOf(w) % 17);
      w.gifts.push({ kind: 'bookmark', x, y });
      return;
    }
    if (i >= w.due) {
      const all = Object.keys(ACTS).filter((k) => k !== 'bookmark' && ACTS[k].from <= i),
        fresh = all.filter((k) => !w.met[k]),
        k = fresh.length ? fresh[0] : all[(b * all.length) | 0];
      w.met[k] = 1;
      w.due = i + (fresh.length > 1 ? 3 : 5) + ((a * 4) | 0);
      w.gifts.push({ kind: k, x, y });
    } else if (a < 0.6) w.gifts.push({ kind: 'coin', x, y });
  }
  /* how long nobody has steered, in ticks. Holding a side counts as steering */
  const still4 = (w) => (w.birds[0].steer ? 0 : w.tick - (w.birds[0].moved ?? 0));
  function steer(w, d) {
    const b = w.birds[0];
    if (b.steer !== d) {
      b.moved = w.tick;
      b.steer = d;
      b.flaps.push(w.tick * 16 + d + 1);
    }
  }
  const BUYS = [
    'Chief Vibes Officer',
    'A .ai domain',
    'Rebrand no. 4',
    'Office slide',
    '90 more agents',
    'Launch video',
    'Team hoodies',
    'A second logo',
    'Offsite in Bali',
    'AI for the AI',
  ];
  const canSpend = (w) =>
    layer(w, 'seed') &&
    !flying(w) &&
    w.mega.k !== 'grass' &&
    w.birds[0].alive &&
    w.tick - w.mega.from > 20 &&
    w.tick >= w.mega.y;
  function spend(w) {
    /* saved with the run like a tap on a message: no message can be open during a Seed Round. mega.y: ready again at */
    if (!canSpend(w)) return;
    const b = w.birds[0],
      m = w.mega;
    b.flaps.push(w.tick * 16 + 3);
    m.y = w.tick + 58;
    m.end -= 72;
    m.spent++;
    m.burn = 60;
    hop(w, 980);
    points(w, 25);
    pop(w, 'Bought: ' + BUYS[(w.seed + m.n * 3 + m.ate++) % BUYS.length], W / 2, 1, '#3ee08f', 19, true);
    w.ev.push('spend');
    if (m.spent === 8) burnAll(w);
  }
  /* The run is saved as a list: tick * 16, plus what happened: 0 to 2 steer, 3 spend, 4 and 5 jump down and up, 6 bookmark, 7 super, 8 to 10 the card you chose. */
  const replay = (w, f) => {
    while (w.at < f.length && Math.floor(f[w.at] / 16) === w.tick) {
      const k = f[w.at++] % 16;
      k > 7
        ? pick(w, k - 8)
        : k === 7
          ? ultimate(w)
          : k === 3
            ? spend(w)
            : k === 6
              ? pin(w)
              : k > 3
                ? jump(w, k === 4)
                : steer(w, k - 1);
    }
  };
  /* Two ways to play. With keys (w.hand) you stand on a post until you jump; holding the key jumps again on every landing.
   By touch the player jumps by itself. A press just before landing, or just after running off an edge, still counts. */
  function jump(w, down) {
    const b = w.birds[0],
      d = down ? 1 : 0;
    if (!w.hand || b.jump === d || !b.alive) return;
    b.jump = d;
    b.flaps.push(w.tick * 16 + (d ? 4 : 5));
    if (d) b.want = w.tick;
  }
  function leap(w) {
    const b = w.birds[0];
    b.want = b.off = -99;
    hop(w, (JUMP + Math.abs(b.vx) * 0.98) * (1 + 0.06 * has(w, 'spring')));
    w.ev.push(Math.abs(b.vx) > 200 ? 'big' : 'flap');
  }
  /* A bookmark is rare. It saves the post you last stood on, and dying brings you back to it, once. */
  const canMark = (w) => w.saved && w.birds[0].alive && !passing(w) && w.mega?.k !== 'grass';
  function pin(w) {
    if (!canMark(w)) return;
    const b = w.birds[0],
      ok = (q) => q && w.posts.includes(q) && !q.gone && q.kind !== 'fake';
    const q = ok(w.stood) ? w.stood : w.posts.find((q) => ok(q) && q.top > w.line + 40);
    if (!q) return;
    b.flaps.push(w.tick * 16 + 6);
    w.saved = false;
    w.mark = q;
    if (q.kind === 'poll') q.win = true;
    points(w, 20);
    w.ev.push('mark');
    pop(w, 'Saved! Dying brings you back here', W / 2, 1, '#7cc4ff', 16, true);
  }
  function rewind(w) {
    /* the bookmark is an extra life: up again on a post in the middle of the screen, with the score kept */
    const b = w.birds[0];
    endCombo(w);
    w.mark = null;
    w.mega = null;
    w.toys = [];
    w.fire = [];
    w.blasts = [];
    w.walls = [];
    w.shots = [];
    const goal = w.cam + 250,
      q = w.posts
        .filter(
          (q) =>
            !['fake', 'more', 'quoted', 'toy'].includes(q.kind) &&
            !(q.kind === 'poll' && !q.win) &&
            q.top > w.cam + 130 &&
            q.top < w.cam + 430,
        )
        .sort((p, q) => Math.abs(p.top - goal) - Math.abs(q.top - goal) || p.x - q.x)[0];
    if (q) {
      q.gone = false;
      q.fall = 0;
      q.due = 0;
      q.vx = 0;
      q.zap = 0;
      q.trash = 0;
      b.x = Math.max(16, Math.min(W - 16, q.x + q.w / 2));
      b.y = q.top + 1;
      b.row = q.i;
      hop(w, 1010);
    } else {
      b.y = w.cam + 200;
      hop(w, 1300);
    }
    w.foes = w.foes.filter((f) => f.y > w.cam + FULL);
    b.vx = 0;
    b.spin = 0;
    b.on = null;
    b.hurt = 240;
    w.line = w.cam + peek(w) * 0.4;
    w.on.mute = Math.max(w.on.mute, 240);
    w.ev.push('rewind');
    pop(w, 'Your bookmark saved you!', W / 2, 1, '#7cc4ff', 20, true);
  }
  const pop = (w, t, x, y, c = '#fff', z = 15, big = false) =>
    w.pops.push({ t, x, y, c, z, big, age: 0 }); /* big: stays put near the top of the screen */
  const lazy = (w) => w.mega && w.mega.k !== 'grass' && still4(w) > 200;
  const worth = (w, n) =>
      Math.round(
        (lazy(w) ? 0.3 : 1) * (w.on.trending ? n * 2 : n) * (w.mega?.plus ? 2 : 1) * DIFFS[w.diff].pay,
      ),
    points = (w, n) => {
      w.birds[0].score += worth(w, n);
    };
  const TIERS = [
    [60, 'MEGACOOK!'],
    [40, 'ZERG IT!'],
    [25, 'SWARM IT!'],
    [14, 'COOKING!'],
    [7, 'LFG!'],
  ];
  function endCombo(w) {
    if (w.combo >= 4) {
      const n = w.combo < 20 ? w.combo * w.combo : 400 + (w.combo - 20) * 30,
        t = TIERS.find((q) => w.combo >= q[0])?.[1] || 'COMBO';
      points(w, n);
      pop(w, `${t} +${worth(w, n)}`, W / 2, 0, '#ffd34d', 25, true);
      w.ev.push('combo');
    }
    w.best = Math.max(w.best, w.combo);
    w.combo = 0;
    w.links = 0;
  }
  function hop(w, v) {
    const b = w.birds[0];
    b.vy = v;
    b.on = null;
    b.spin = v > 800 ? 1 : 0;
  }
  function hurt(w, why) {
    if (w.fx.lurk || w.fx.uni) return false;
    const b = w.birds[0];
    if (b.hurt > 0 || (w.mega && (w.mega.k !== 'seed' || w.mega.plus))) return false;
    b.hurt = 110;
    if (w.boss) w.boss.ouch = w.boss.t;
    if (w.shield) {
      w.shield = false;
      w.ev.push('block');
      const f = w.boss
        ? null
        : w.foes
            .filter((f) => f.y < w.cam + FULL && f.y > w.cam)
            .sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0];
      if (w.boss) {
        bolt(w);
        bolt(w, -9);
      } else if (f) {
        const dx = f.x - b.x,
          dy = f.y - b.y - 13,
          d = Math.hypot(dx, dy) || 1;
        w.shots.push({
          x: b.x,
          y: b.y + 13,
          vx: (dx / d) * 620,
          vy: (dy / d) * 620,
          mine: true,
          back: true,
          age: 0,
        });
      }
      points(w, 20);
      pop(w, w.boss || f ? 'Return to sender!' : 'Blocked!', b.x, b.y + 30, '#7cc4ff', 18);
      return false;
    }
    if (w.boss && !w.boss.dead) w.line = Math.max(w.line, Math.min(w.line + 60, b.y - 80));
    b.on = null;
    b.vy = Math.min(b.vy, -90);
    b.vx *= -0.5;
    b.grace = 40;
    w.ev.push('ouch');
    pop(w, why, b.x, b.y + 34, '#ff8a9d');
    endCombo(w);
    return true;
  }
  function take(w, g) {
    const b = w.birds[0],
      k = g.kind;
    if (k in MEGAS) {
      takeMega(w, k);
      return;
    }
    if (k === 'coin') {
      const p = has(w, 'paid');
      w.coins += p ? 2 : 1;
      if (p) points(w, 5);
      w.ev.push('coin');
      return;
    }
    if (k === 'bolt') {
      bolt(w);
      points(w, 10);
      w.ev.push('orb');
      return;
    }
    const a = ACTS[k];
    w.ev.push(k);
    if (!w.said[k]) {
      w.said[k] = 1;
      pop(w, a.say, W / 2, 1, '#fff', 18, true);
    }
    points(w, 5);
    charge(w, 4);
    if (k in w.on) w.on[k] = a.t * 120;
    if (k === 'like' || k === 'repost') {
      if (++w.viral < 3) pop(w, `${w.viral} of 3 to go viral`, b.x, b.y + 40, '#ff9ab0', 15);
    }
    if (k === 'like') hop(w, Math.max(b.vy, 820));
    if (k === 'repost') hop(w, 1080);
    if (w.viral >= 3) goViral(w);
    if (k === 'quote') {
      hop(w, 1180);
      w.posts.push({
        i: b.row,
        kind: 'quoted',
        p: w.got?.p ?? w.deck[0],
        x: Math.max(0, Math.min(W - 150, b.x - 75)),
        w: 150,
        h: 44,
        top: b.y - 30,
        vx: 0,
        fall: 0,
        gone: false,
      });
    }
    if (k === 'block') w.shield = true;
    if (k === 'bookmark') {
      w.mark = { top: 1e9, gone: true };
      points(w, 20);
      w.ev.push('mark');
    }
    if (k === 'follow') w.pal = { x: b.x, y: b.y - 30 };
    if (k === 'del') {
      let n = 0;
      for (const q of w.posts)
        if (q.kind === 'fake' && !q.gone && q.top < w.cam + FULL + 80) {
          q.gone = true;
          q.trash = w.tick + n * 9;
          n++;
        }
      w.del = w.tick;
      w.line = Math.max(w.cam + peek(w), w.line - 90);
      n += w.foes.length + w.shots.length;
      w.foes = w.foes.filter((f) => f.y > w.cam + FULL + 80);
      w.shots = [];
      points(w, 20 + n * 20);
    }
  }
  /* ---------- Touch Grass: a sunny place outside. Heights in here count from the ground. Part of the rules, so no Math.random. ---------- */
  const HOME = [
    'Grandma called. We talked for an hour.',
    'Made soup. It was good.',
    'A dog looked at me today.',
    'Went for a walk. No podcast.',
    'Read a book. It was made of paper.',
    "Learned my neighbour's name.",
    'Took a nap. No regrets.',
    'The bread came out great.',
    'Lost my phone. Found a frog.',
    'We just sat there. It was nice.',
    'Saw a cloud shaped like a cloud.',
    'No lesson here. Just a nice day.',
    'My tomato is trying its best.',
    'Mom is fine. She says hi.',
  ];
  const BAG = ['trending', 'reply', 'follow', 'note', 'mute'],
    SNACK = ['melon', 'sandwich', 'lemonade'];
  function goOutside(w) {
    const m = w.mega,
      b = w.birds[0],
      s0 = w.tick * 31,
      h = (n) => (hash2(w.seed + s0 + n * 97) % 1000) / 1000;
    Object.assign(m, {
      pads: [],
      things: [],
      bag: [],
      hops: 0,
      snot: 0,
      dog: { x: W * 0.3, vx: 0, face: 1, pet: -999 },
    });
    let was = W / 2,
      basket = 0;
    const lane = W > 400 ? 2 : 1,
      put = (k, x, y, o) => m.things.push({ k, x: Math.max(24, Math.min(W - 24, x)), y, ...o });
    for (let r = 0; r < 36; r++) {
      const y = 165 + r * 140;
      for (let l = 0; l < lane; l++) {
        const n = r * 9 + l * 331;
        let x = lane > 1 ? W * (l ? 0.74 : 0.26) + (h(n) - 0.5) * W * 0.3 : 58 + h(n) * (W - 116);
        if (lane === 1 && Math.abs(x - was) < 70)
          x = x < W / 2 ? Math.min(W - 58, was + 110) : Math.max(58, was - 110);
        if (l === 0) was = x;
        const zone = y < 950 ? 'shroom' : y < 2000 ? 'bloom' : 'cloud',
          k = r % 3 === 2 ? 'sign' : zone;
        m.pads.push({
          k,
          x: k === 'sign' ? Math.max(78, Math.min(W - 78, x)) : x,
          y,
          r: k === 'sign' ? 72 : 52,
          c: (h(n + 1) * 4) | 0,
          at: -999,
          fly: y >= 950,
          t: ((r / 3 + l * 5 + (s0 % 13)) | 0) % HOME.length,
        });
        if (r % 4 === 3 && l === 0) put(BAG[(basket++ + (s0 % 5)) % 5], x, y + 62, { basket: true });
        else if (r % 2) put('snack', x + (h(n + 2) - 0.5) * 90, y + 70, { c: (h(n + 3) * 3) | 0 });
        else for (let i = 0; i < 3; i++) put('coin', x, y + 44 + i * 30);
        put('fly', x + (h(n + 4) < 0.5 ? -1 : 1) * (70 + h(n + 5) * 50), y + 30 + h(n + 6) * 60, {
          c: (h(n + 7) * 4) | 0,
        });
        if (r % 3 === 0) put('coin', W - x, y + 70);
      }
    }
    b.y = m.y + 8;
    hop(w, 760);
  }
  function outside(w) {
    const b = w.birds[0],
      m = w.mega,
      age = w.tick - m.from,
      D = m.dog,
      left = m.end - w.tick;
    b.vy = Math.max(-620, b.vy - G * DT);
    const was = b.y;
    b.y += b.vy * DT;
    const y = b.y - m.y;
    if (b.vy < 0)
      for (const p of m.pads)
        if (was - m.y >= p.y && y < p.y && Math.abs(b.x - p.x) < p.r + 8) {
          /* higher each time */
          b.y = m.y + p.y;
          p.at = w.tick;
          m.hops++;
          hop(w, Math.min(1080, 700 + m.hops * 48));
          const n = Math.min(200, 20 * m.hops);
          points(w, n);
          pop(w, `+${worth(w, n)}`, b.x, b.y + 44, '#fff', 16);
          w.ev.push('boing');
          break;
        }
    if (b.y <= m.y) {
      b.y = m.y;
      m.hops = 0;
      const pet = Math.abs(D.x - b.x) < 60;
      if (pet) {
        D.pet = w.tick;
        points(w, 150);
        pop(w, `Good dog! +${worth(w, 150)}`, b.x, b.y + 50, '#ffd34d', 18);
        w.ev.push('woof');
      } else w.ev.push('boing');
      hop(w, pet ? 1000 : 620);
    }
    /* the dog comes running to where you come down */
    const go = b.vy < 0 && y < 700 ? b.x : W / 2 + Math.sin(age / 70) * W * 0.36,
      dx = go - D.x;
    D.vx += (Math.max(-230, Math.min(230, dx * 4)) - D.vx) * 0.05;
    D.x += D.vx * DT;
    if (Math.abs(D.vx) > 12) D.face = Math.sign(D.vx);
    /* all things out here come to you when you are near */
    m.things = m.things.filter((q) => {
      const dx = b.x - q.x,
        dy = y + 13 - q.y,
        d = Math.hypot(dx, dy);
      if (q.wait > 0) {
        q.wait--;
        q.x += q.vx * DT;
        q.y += q.vy * DT;
        return true;
      }
      if (d < 26) {
        m.ate++;
        if (q.basket) {
          m.bag.push(q.k);
          points(w, 100);
          w.ev.push('basket');
          pop(w, `${ACTS[q.k].name} for later!`, b.x, b.y + 46, '#ffe27a', 16);
        } else if (q.k === 'coin') take(w, { kind: 'coin' });
        else {
          const n = q.k === 'snack' ? 80 : 40;
          points(w, n);
          w.ev.push(q.k === 'snack' ? 'snack' : 'flutter');
          pop(w, `+${worth(w, n)}`, b.x, b.y + 40, q.k === 'snack' ? '#ffd34d' : '#ffb3e6', 15);
        }
        return false;
      }
      if (q.home || d < 86) {
        const v = ((q.home ? 760 : 430) * DT) / (d || 1);
        q.x += dx * Math.min(1, v);
        q.y += dy * Math.min(1, v);
      }
      return true;
    });
    /* he is allergic to all of this, and every sneeze costs him coins */
    if (age === 250 || age === 560 || age === 870) {
      m.snot++;
      m.sneeze = w.tick;
      w.ev.push('sneeze');
      for (let i = 0; i < 6; i++)
        m.things.push({
          k: 'coin',
          x: W - 54,
          y: y - 90 + i * 8,
          vx: -60 - i * 46,
          vy: 260 - i * 30,
          wait: 26 + i * 7,
          home: true,
        });
    }
    if (left === 170) w.ev.push('buzz');
    if (left === 100) w.ev.push('buzz');
  }
  function backInside(w, m) {
    const b = w.birds[0];
    b.y = b.ly = Math.max(m.y, w.cam + peek(w) + 120);
    w.line = w.cam + peek(w);
    w.fx.slow = Math.max(w.fx.slow || 0, 480);
    m.home = true;
    w.posts.push({
      i: b.row,
      kind: 'quoted',
      p: w.got?.p ?? w.deck[0],
      x: Math.max(0, Math.min(W - 150, b.x - 75)),
      w: 150,
      h: 44,
      top: b.y - 30,
      vx: 0,
      fall: 0,
      gone: false,
    });
    w.shield = true;
    for (const k of m.bag) if (k in w.on) w.on[k] = Math.max(w.on[k], ACTS[k].t * 120);
    if (m.bag.includes('follow')) w.pal = { x: b.x, y: b.y - 30 };
    w.pops = [];
    hop(w, 1480);
    pop(
      w,
      `Fresh air! +${(b.score - m.score).toLocaleString('en')}, ${w.coins - m.coins} coins`,
      W / 2,
      1,
      '#8be04e',
      19,
      true,
    );
  }
  /* ---------- Meme power-ups: rare, big and loud. The player steers all of them. Each is a layer, so that two can run at once: a fusion.
   zerg: you lead a swarm that eats its way up and grows. agi: the world slows down and you fly along golden thoughts. back: a rocket, and
   clouds to keep out of. seed: money to burn on launches. vibe: every post you touch turns into something. grass: a place outside. ---------- */
  const MEGAS = {
    zerg: { name: 'ZERG IT!', say: 'Lead the swarm. Eat everything!', t: 7, c: '#ff8a1f' },
    agi: { name: 'FELT THE AGI', say: 'Follow the golden thoughts', t: 7, c: '#ffe27a' },
    back: { name: "WE'RE SO BACK", say: "Dodge the 'so over' clouds!", t: 6, c: '#3ee08f' },
    seed: { name: 'SEED ROUND', say: '$8M. Launch 8 times to burn it all!', t: 11, c: '#ffd34d' },
    vibe: { name: 'VIBE MODE', say: 'Touch a post. See what it becomes.', t: 10, c: '#ff7ae3' },
    grass: { name: 'TOUCH GRASS', say: 'What is this green stuff?', t: 11, c: '#8be04e' },
  };
  const RETREAT = { name: 'COMPANY RETREAT', say: 'Mandatory fun. Double points.', c: '#8be04e' };
  const FUSE = {
    'agi+zerg': { name: 'HIVE MIND', say: '128 of you. One thought: up.', c: '#ffb347' },
    'back+zerg': { name: 'ALL SO BACK', say: 'Every single one of you is back', c: '#9fd84a' },
    'seed+zerg': { name: 'SERIES Z', say: '128 of you, all raining money', c: '#ffb52e' },
    'vibe+zerg': { name: 'MERGE CONFLICT', say: '128 agents. One repo.', c: '#ff6fa0' },
    'agi+back': { name: 'HARD TAKEOFF', say: 'Nobody is at the wheel', c: '#a6f06a' },
    'agi+seed': { name: '$4B SEED', say: 'No product. Very golden slides.', c: '#ffe27a' },
    'agi+vibe': { name: 'SELF-IMPROVING', say: 'It rewrote itself. Twice.', c: '#ffa6e8' },
    'back+seed': { name: 'BLITZSCALE', say: 'Burning $1M a second, upwards', c: '#7be08a' },
    'back+vibe': { name: 'PUSH TO PROD', say: 'On a Friday. At 5 pm.', c: '#c79bff' },
    'seed+vibe': { name: 'THE PIVOT', say: 'It is an AI company for cows now', c: '#ffb0c8' },
  };
  const FUSED = Object.keys(FUSE);
  const hash2 = (n) => {
    n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
    n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
    return (n ^ (n >>> 15)) >>> 0;
  };
  const layer = (w, k) => !!w.mega && (w.mega.k === k || w.mega.plus === k);
  const flying = (w) =>
      !!w.mega && w.mega.k !== 'grass' && (layer(w, 'zerg') || layer(w, 'agi') || layer(w, 'back')),
    passing = flying;
  const fuseOf = (m) =>
    !m.plus ? MEGAS[m.k] : m.k === 'grass' ? RETREAT : FUSE[[m.k, m.plus].sort().join('+')];
  const fits = (w, k) => !!k && !!w.mega && !w.mega.plus && w.mega.k !== 'grass' && w.mega.k !== k;
  const ULTMEGA = { buzz: 'vibe', minty: 'seed', hoot: 'agi', ace: 'back', king: 'zerg' };
  const JUNK = ['tramp', 'rocket', 'cow', 'duck', 'toaster', 'disco', 'pizza', 'merge'];
  const JUNKSAY = {
    tramp: 'It is a trampoline',
    rocket: 'It is a rocket now',
    cow: 'Moo. +5 coins',
    duck: 'Rubber duck. It fixed everything.',
    toaster: 'Toast-driven development',
    disco: 'Disco. Nobody asked.',
    pizza: 'Team lunch: free Block',
    merge: 'Merge conflict. Now there are 3.',
  };
  function takeMega(w, k) {
    const b = w.birds[0],
      m = MEGAS[k];
    b.on = null;
    endCombo(w);
    if (fits(w, k)) {
      /* two at once */
      const o = w.mega;
      o.plus = k;
      o.from = w.tick;
      o.end = w.tick + (k === 'grass' ? m.t : 9.5) * 120;
      w.ev.push('fuse');
      points(w, 100);
      if (k === 'grass') {
        o.plus = o.k;
        o.k = k;
        o.y = b.y - 30;
      }
      begin(w, k);
      if (k !== 'grass') {
        if (layer(w, 'agi')) layPath(w);
        if (layer(w, 'back')) layClouds(w);
        if (!flying(w)) hop(w, 1010);
      }
      return;
    }
    w.mega = {
      k,
      plus: null,
      from: w.tick,
      end: w.tick + m.t * 120,
      n: w.megas++,
      over: 0,
      ate: 0,
      y: k === 'seed' ? 0 : b.y - 30,
      buds: [],
      score: b.score,
      coins: w.coins,
      swarm: 0,
      run: 0,
      missed: 0,
      path: [],
      clouds: [],
      stall: 0,
      spent: 0,
      made: 0,
      offer: 0,
    };
    points(w, 50);
    w.ev.push('mega', k);
    begin(w, k);
    if (k === 'agi') layPath(w);
    if (k === 'back') layClouds(w);
  }
  function begin(w, k) {
    const m = w.mega;
    if (k === 'zerg') m.swarm = 16;
    if (k === 'seed') {
      m.spent = 0;
      m.y = 0;
    }
    if (k === 'grass') goOutside(w);
    if (k === 'vibe' && !flying(w)) hop(w, 900);
  }
  const speedOf = (w) => (layer(w, 'back') ? (layer(w, 'agi') ? 470 : 570) : layer(w, 'zerg') ? 430 : 330);
  function layPath(w) {
    /* golden thoughts, always within reach of the steering */
    const m = w.mega,
      b = w.birds[0],
      gap = speedOf(w) * 0.2,
      n = Math.floor((m.end - w.tick) / 24) - 4,
      ph = (hash2(w.seed + m.n * 71) % 628) / 100,
      U = Math.min(W, 430),
      at = (i) => U * 0.27 * Math.sin(i * 0.3 + ph) + U * 0.1 * Math.sin(i * 0.52 + ph * 2),
      c = Math.max(U * 0.4, Math.min(W - U * 0.4, b.x));
    m.path = [];
    m.run = m.missed = 0;
    for (let i = 0; i < n; i++)
      m.path.push({
        x: Math.max(22, Math.min(W - 22, c + at(i) + (b.x - c - at(0)) * Math.exp(-i / 6))),
        y: b.y + 150 + i * gap,
        hit: 0,
      });
  }
  function layClouds(w) {
    const m = w.mega,
      b = w.birds[0],
      v = speedOf(w),
      n = Math.floor((m.end - w.tick) / 120 / 0.72) - 1;
    m.clouds = [];
    let x = b.x;
    for (let i = 0; i < n; i++) {
      const y = b.y + 430 + i * v * 0.72,
        h = hash2(w.seed + m.n * 83 + i * 19),
        near = m.path.length
          ? m.path.reduce((p, q) => (Math.abs(q.y - y) < Math.abs(p.y - y) ? q : p))
          : null;
      if (near) x = near.x + (near.x < W / 2 ? 1 : -1) * (112 + (h % 30));
      else
        x =
          i % 2
            ? Math.max(56, Math.min(W - 56, x + (x < W / 2 ? 1 : -1) * (90 + (h % 60))))
            : 56 + (h % (W - 112));
      m.clouds.push({ x, y, k: h % 3 });
      if (W > 400) m.clouds.push({ x: x < W / 2 ? x + W * 0.5 : x - W * 0.5, y: y + 40, k: (h >>> 3) % 3 });
      if (!near)
        for (let j = 0; j < 3; j++)
          w.gifts.push({
            kind: 'coin',
            x: Math.max(24, Math.min(W - 24, x < W / 2 ? x + 120 : x - 120)),
            y: y - 30 + j * 30,
          });
    }
  }
  function eat(w, x, y, n) {
    /* something was smashed on the way up */
    const m = w.mega;
    m.ate++;
    points(w, n);
    if (layer(w, 'zerg')) {
      const was = m.swarm;
      m.swarm = Math.min(128, m.swarm + 3);
      if (was < 128 && m.swarm === 128) {
        w.ev.push('full');
        pop(w, '128! FULL SWARM', W / 2, 1, '#ff8a1f', 22, true);
      }
    }
    if (layer(w, 'seed')) {
      w.coins++;
      w.ev.push('coin');
    }
    if (layer(w, 'vibe')) {
      m.made++;
      points(w, 10);
      w.toys.push({
        k: JUNK[hash2(w.seed + m.made * 13 + w.tick) % 8],
        x,
        y,
        at: w.tick,
        d: (hash2(w.tick + m.made) % 200) - 100,
      });
    }
    if (w.boss && m.ate % 4 === 0) bolt(w);
  }
  function endMega(w) {
    const b = w.birds[0],
      m = w.mega,
      Z = layer(w, 'zerg'),
      A = layer(w, 'agi'),
      R = layer(w, 'back'),
      V = layer(w, 'vibe'),
      S = layer(w, 'seed'),
      fly = flying(w),
      F = fuseOf(m);
    w.mega = null;
    w.toys = [];
    if (m.k === 'grass') backInside(w, m);
    if (fly || V) {
      let r = b.row;
      for (const q of w.posts) if (q.top <= b.y && q.i > r) r = q.i;
      b.row = r;
    }
    const got = () => '+' + (b.score - m.score).toLocaleString('en');
    let up = fly ? 1000 : 0,
      say = '',
      c = F.c;
    if (Z) {
      const n = m.swarm;
      up = 1000 + n * 3;
      if (w.boss && !w.boss.dead) {
        for (let i = 0; i < Math.min(9, Math.ceil(n / 15)); i++) bolt(w, -i * 8);
        say = `${n} of you hit the boss!`;
      } else {
        points(w, n * 2);
        w.army = Math.max(w.army, n);
        say = n >= 128 ? `Swarm of 128! ${got()}` : `Swarm of ${n}. ${got()}`;
      }
    }
    if (A) {
      const all = m.path.length > 4 && !m.missed;
      if (all) {
        points(w, 300);
        w.coins += 10;
        w.ev.push('perfect');
      }
      say = all ? `You predicted all of it! ${got()}` : 'It was autocomplete';
    }
    if (R) {
      if (!m.over) {
        points(w, 300);
        w.coins += 10;
        up = 1750;
        w.ev.push('again');
        say = `EVEN MORE BACK! ${got()}`;
        c = '#3ee08f';
      } else say = 'Never mind';
    }
    if (S && !fly && m.spent < 8) say = 'Runway: 0. Time to pivot.';
    if (V && !fly) {
      let n = 0;
      for (const q of w.posts)
        if (!q.gone && q.top < b.y && q.top > w.line - 20) {
          q.gone = true;
          n++;
        }
      up = 1180;
      w.ev.push('oops');
      say = `Shipped ${m.made}. Deleted ${n} posts. Oops.`;
    }
    if (m.plus && m.k !== 'grass') {
      say = `${F.name}! ${got()}`;
      up = Math.max(up, 1480);
      w.coins += 10;
    }
    if (up) hop(w, up);
    if (say) pop(w, say, W / 2, 1, c, 19, true);
    b.hurt = Math.max(b.hurt, 70);
  }
  function megaStep(w) {
    /* true: the rest of the world stands still */
    const b = w.birds[0],
      m = w.mega;
    if (!m) return false;
    if (m.k === 'grass') {
      outside(w);
      if (w.tick >= m.end) endMega(w);
      return !!w.mega;
    }
    const Z = layer(w, 'zerg'),
      A = layer(w, 'agi'),
      R = layer(w, 'back'),
      S = layer(w, 'seed'),
      V = layer(w, 'vibe'),
      age = w.tick - m.from;
    /* a second one comes by, to fuse with the first */
    if (!m.offer && !m.plus && !w.boss && age >= 150) {
      m.offer = 1;
      if (m.n === 0 || hash2(w.seed + m.n * 53) % 5 < 2) {
        const all = ['zerg', 'agi', 'back', 'seed', 'vibe', 'grass'].filter((k) => k !== m.k),
          k = all[hash2(w.seed + m.n * 37) % all.length];
        w.gifts.push({
          kind: k,
          fuse: true,
          x: Math.max(
            50,
            Math.min(
              W - 50,
              b.x + (hash2(w.seed + m.n) % 2 ? 1 : -1) * (60 + (hash2(w.seed + m.n * 5) % 50)),
            ),
          ),
          y: w.cam + FULL + (flying(w) ? speedOf(w) * 1.1 : 40),
          v: flying(w) ? 0 : 70,
        });
      }
    }
    if (Z || A || R) {
      if (m.stall > 0) m.stall--;
      const idle = still4(w) > 170;
      if (idle) m.end -= 1.5;
      const v = m.stall > 0 ? 120 : idle ? 170 : speedOf(w);
      b.vy += (v - b.vy) * 0.16 + G * DT;
      b.spin = 0;
      const reach = Z ? 46 + m.swarm * 0.42 : 44;
      w.foes = w.foes.filter((f) => {
        if (Math.abs(f.x - b.x) < reach + 8 && Math.abs(f.y - b.y) < reach) {
          eat(w, f.x, f.y, 25);
          w.ev.push('stomp');
          return false;
        }
        return true;
      });
      w.shots = w.shots.filter((s) => s.mine || Math.abs(s.x - b.x) > reach || Math.abs(s.y - b.y) > reach);
      for (const q of w.posts)
        if (
          !q.gone &&
          q.kind !== 'start' &&
          q.top > b.y - 26 &&
          q.top - q.h < b.y + 34 &&
          b.x > q.x - reach + 14 &&
          b.x < q.x + q.w + reach - 14
        ) {
          q.gone = true;
          q.smash = w.tick;
          eat(w, q.x + q.w / 2, q.top, 10);
          w.ev.push('crumble');
        }
      for (const g of w.gifts)
        if (!(g.kind in MEGAS) && Math.abs(g.y - b.y) < 130 && Math.abs(g.x - b.x) < 130) {
          g.x += (b.x - g.x) * 0.07;
          g.y += (b.y + 13 - g.y) * 0.07;
        }
      if (A)
        for (const q of m.path)
          if (!q.hit && q.y <= b.y + 13) {
            if (Math.abs(q.x - b.x) < 42) {
              q.hit = w.tick;
              m.run++;
              points(w, Math.min(30, 5 * m.run));
              w.ev.push('node');
              if (S) w.coins++;
            } else {
              q.hit = -1;
              m.missed++;
              m.run = 0;
            }
          }
      if (R)
        for (const c of m.clouds)
          if (!c.hit && Math.abs(c.x - b.x) < 58 && Math.abs(c.y - b.y - 13) < 30) {
            c.hit = w.tick;
            if (m.sure) {
              points(w, 30);
              w.ev.push('stomp');
            } else {
              m.over++;
              m.stall = 45;
              w.ev.push('over');
              pop(w, "IT'S SO OVER", W / 2, 0, '#ff5a70', 30, true);
            }
          }
    } else {
      if (S && age % 34 === 0)
        w.gifts.push({
          kind: 'coin',
          x: 24 + (hash2(w.seed + w.tick) % (W - 48)),
          y: w.cam + FULL + 20,
          v: 150,
        });
      if (m.burn > 0 && --m.burn % 5 === 0) w.fire.push({ x: b.x, y: b.y, at: w.tick });
      if (b.y < w.line + 14 && b.vy < 0) {
        hop(w, 900);
        pop(w, V ? 'It meant to do that' : 'Emergency funding', b.x, b.y + 36, '#ff7ae3', 16);
      }
    }
    if (w.tick >= m.end) endMega(w);
    return false;
  }
  function junk(w, q) {
    /* vibe mode: it compiles, nobody knows why */
    const b = w.birds[0],
      m = w.mega;
    b.row = q.i;
    w.stood = q;
    if (q.i > b.high) {
      points(w, (q.i - b.high) * (10 + 5 * has(w, 'farm')));
      b.high = q.i;
    }
    if (q.toy) {
      hop(w, 1010);
      w.ev.push('boing');
      return;
    }
    const k = (q.toy = JUNK[(hash2(w.seed + m.n * 7) + m.made * 3) % 8]);
    q.toyAt = w.tick;
    q.kind = 'toy';
    q.win = true;
    m.made++;
    points(w, 30);
    w.ev.push('toy', k);
    w.toys.push({
      k,
      x: q.x + q.w / 2,
      y: b.y,
      at: w.tick,
      d: (b.x < W / 2 ? 1 : -1) * (50 + (hash2(w.tick) % 70)),
      big: true,
    });
    pop(w, JUNKSAY[k], b.x, b.y + 46, '#ffa6ee', 16);
    hop(
      w,
      {
        tramp: 1250,
        rocket: 1480,
        cow: 960,
        duck: 1010,
        toaster: 1010,
        disco: 1010,
        pizza: 960,
        merge: 1100,
      }[k],
    );
    if (k === 'cow') w.coins += 5;
    if (k === 'disco') points(w, 120);
    if (k === 'pizza') w.shield = true;
    if (k === 'duck') {
      const n = w.foes.filter((f) => f.y < w.cam + FULL + 80).length;
      w.foes = w.foes.filter((f) => f.y > w.cam + FULL + 80);
      w.shots = w.shots.filter((s) => s.mine);
      points(w, 50 + n * 25);
    }
    if (k === 'toaster')
      for (let i = 0; i < 5; i++)
        w.gifts.push({
          kind: 'coin',
          x: Math.max(20, Math.min(W - 20, b.x + (i - 2) * 26)),
          y: b.y + 150 + (2 - Math.abs(i - 2)) * 24,
        });
    if (k === 'merge')
      for (let i = 0; i < 2; i++)
        w.posts.push({
          i: b.row,
          kind: 'quoted',
          p: w.deck[(w.next + i * 7) % w.deck.length],
          x: i ? W - 150 : 0,
          w: 150,
          h: 44,
          top: b.y + 110 + i * 70,
          vx: 0,
          fall: 0,
          gone: false,
        });
    if (w.boss) bolt(w);
  }
  function burnAll(w) {
    /* all the money is gone, in time */
    const b = w.birds[0];
    w.mega.end = w.tick;
    endMega(w);
    w.fx.uni = 600;
    points(w, 200);
    hop(w, 1350);
    w.ev.push('uni');
    pop(w, 'UNICORN! Nothing can touch you', W / 2, 1, '#ffb3f4', 21, true);
    b.on = null;
  }
  function goViral(w) {
    w.viral = 0;
    w.boom = 130;
    hop(w, 1180);
    w.virals++;
    w.ev.push('viral');
    pop(w, 'YOU WENT VIRAL!', W / 2, 1, '#ff5a8a', 24, true);
  }
  function sparks(w) {
    /* what burns and what blows up */
    const b = w.birds[0];
    if (w.fx.uni) w.fx.uni--;
    if (w.boom && --w.boom % 13 === 0) {
      const h = hash2(w.seed + w.tick),
        X = 36 + (h % (W - 72)),
        Y = w.cam + 190 + ((h >> 8) % (FULL - 240));
      w.blasts.push({ x: X, y: Y, at: w.tick });
      w.ev.push('blow');
      points(w, 20);
      if (w.boom % 39 === 0) {
        bolt(w);
      }
      const near = (a, c, r) => Math.hypot(a - X, c - Y) < r;
      let n = 0;
      w.foes = w.foes.filter((f) => !near(f.x, f.y, 130) || (n++, false));
      w.shots = w.shots.filter((s) => s.mine || !near(s.x, s.y, 130));
      for (const q of w.posts)
        if (q.kind === 'fake' && !q.gone && near(q.x + q.w / 2, q.top, 130)) {
          q.gone = true;
          n++;
        }
      points(w, n * 25);
      for (let i = 0; i < 2; i++)
        w.gifts.push({ kind: 'coin', x: Math.max(20, Math.min(W - 20, X + (i * 2 - 1) * 22)), y: Y, v: 60 });
    }
    if (w.blasts.length && w.tick - w.blasts[0].at > 60) w.blasts.shift();
    if (w.fire.length) {
      if (w.tick - w.fire[0].at > 130) w.fire.shift();
      if (w.tick % 6 === 0)
        for (const f of w.fire) {
          w.foes = w.foes.filter(
            (o) =>
              Math.hypot(o.x - f.x, o.y - f.y) > 40 || (points(w, 25), w.coins++, w.ev.push('stomp'), false),
          );
          w.shots = w.shots.filter((o) => o.mine || Math.hypot(o.x - f.x, o.y - f.y) > 34);
          for (const q of w.posts)
            if (
              q.kind === 'fake' &&
              !q.gone &&
              f.x > q.x - 10 &&
              f.x < q.x + q.w + 10 &&
              f.y < q.top + 20 &&
              f.y > q.top - q.h - 20
            ) {
              q.gone = true;
              points(w, 15);
              w.coins++;
              w.ev.push('coin');
            }
        }
    }
    if (w.army && w.boss && w.boss.t === 230) {
      const n = Math.min(4, Math.ceil(w.army / 32));
      for (let i = 0; i < n; i++) bolt(w, -i * 9);
      w.army = 0;
      pop(w, 'Your swarm came back for this!', W / 2, 1, '#ff8a1f', 19, true);
    }
  }
  function land(w, q) {
    const b = w.birds[0];
    b.y = q.top;
    q.hit = w.tick;
    if (layer(w, 'vibe')) {
      junk(w, q);
      return;
    }
    if (q.kind === 'toy') {
      b.row = q.i;
      hop(w, 1010);
      w.ev.push('boing');
      return;
    }
    if (w.fx.uni) {
      b.row = q.i;
      w.stood = q;
      if (q.i > b.high) {
        points(w, (q.i - b.high) * 20);
        b.high = q.i;
      }
      w.coins += 2;
      hop(w, 1080);
      w.ev.push('gallop');
      return;
    }
    if (cooked(w, q) && !w.fx.lurk && !w.shield) {
      q.gone = true;
      w.ev.push('crumble');
      pop(w, 'Cracked!', b.x, b.y + 30, '#ff8a9d');
      endCombo(w);
      b.vy = -40;
      return;
    }
    if (q.tone !== undefined && w.boss?.k === 11 && w.boss.tint !== q.tone) {
      w.boss.tint = q.tone;
      w.ev.push('swap');
    }
    if (q.kind === 'fake' && !w.fx.lurk) {
      if (w.shield) {
        w.shield = false;
        w.ev.push('block');
        pop(w, 'Blocked a fake!', b.x, b.y + 30, '#7cc4ff');
      } else {
        q.gone = true;
        w.ev.push('crumble', 'fake');
        pop(w, 'Fake post!', b.x, b.y + 30, '#ff8a9d');
        endCombo(w);
        b.vy = -40;
        return;
      }
    }
    if (twist(w) === 0 && !q.due && !['start', 'quoted', 'more', 'thread'].includes(q.kind) && !q.n)
      q.due = w.tick + (w.hand ? 170 : 46);
    w.stood = q;
    const jump = q.i - b.row;
    b.row = q.i;
    if (!['start', 'quoted', 'more'].includes(q.kind)) w.got = q;
    if (jump >= 2) {
      w.combo += jump;
      w.links++;
      w.comboEnd = w.tick + comboTime(w);
      charge(w, jump * 0.8);
      if (w.boss) bolt(w);
      if (w.links > 1 || jump > 2) {
        w.ev.push('link');
        pop(w, `x${w.combo}`, b.x, b.y + 36, '#ffd34d', 18);
      }
    } else if (jump !== 0 || w.tick > w.comboEnd) endCombo(w);
    if (q.i > b.high) {
      points(w, (q.i - b.high) * (10 + 5 * has(w, 'farm')));
      charge(w, (q.i - b.high) * 1.9);
      b.high = q.i;
    }
    if (q.kind === 'article') {
      b.vx *= 0.15;
      if (!w.met.bored) {
        w.met.bored = 1;
        pop(w, 'So. Many. Words.', b.x, b.y + 34, '#ffd34d');
      }
    }
    if (q.kind === 'step') {
      /* reading a thread: the feed slows down, and the punchline pays */
      if (w.thread?.id !== q.th) w.thread = { id: q.th, seen: 0 };
      if (!q.read) {
        q.read = true;
        w.thread.seen++;
      }
      w.reading = w.tick + 200;
      if (q.n === 5 && !q.paid) {
        q.paid = true;
        const all = w.thread.seen === 5,
          n = all ? 150 : 40;
        points(w, n);
        if (all) w.coins += 5;
        pop(
          w,
          all ? `Whole thread read! +${worth(w, n)}, 5 coins` : `Thread done +${worth(w, n)}`,
          W / 2,
          1,
          '#ffd34d',
          18,
          true,
        );
        w.reading = 0;
        hop(w, all ? 1010 : 800);
        w.ev.push('thread');
        return;
      }
    }
    if (q.good) {
      q.good = false;
      bolt(w);
      points(w, 20);
      hop(w, 900);
      w.ev.push('orb');
      pop(w, 'For you!', b.x, b.y + 36, '#3ee08f', 17);
      return;
    }
    if (q.kind === 'more' && !q.open) {
      q.open = w.tick;
      q.h = 15 + folded(q.text, TYPE, q.w - 18).length * LEAD;
      points(w, 20);
      hop(w, 960);
      w.ev.push('open');
      pop(w, `Show more! +${worth(w, 20)}`, b.x, b.y + 38, '#7cc4ff', 16);
      return;
    }
    if (w.hand && !b.jump && w.tick - b.want > 14) {
      b.on = q;
      b.vy = 0;
      b.spin = 0;
      return;
    }
    leap(w);
  }
  const extra = (d, k) => (W > 400 ? DIFFS[0][k] + (DIFFS[d][k] - DIFFS[0][k]) * 0.4 : DIFFS[d][k]),
    peek = (w) => extra(w.diff, 'peek'); /* how much of the Overlord always shows */
  const pace = (w) =>
    w.birds[0].high < 3
      ? 0
      : (1 - 0.12 * has(w, 'wifi')) *
        (w.fx.slow ? 0.35 : 1) *
        (w.boss
          ? [0.65, 0.8, 0.9][w.boss.stage] * [1, 0.9, 0.82][w.diff] * (w.hand && w.diff ? 0.92 : 1)
          : 1) *
        DIFFS[w.diff].pace *
        (twist(w) === 2 ? 1.15 : 1) *
        Math.min(235, extra(w.diff, 'from') + w.birds[0].high * 0.72) *
        (W > 400 ? 0.8 : 1); /* how fast the Overlord climbs */
  function step(w) {
    const b = w.birds[0];
    if (!w.tick++) w.line = w.cam + peek(w);
    while (w.top < w.cam + 1500) addRow(w);
    const low = Math.min(w.cam - 160, w.mark ? w.mark.top - 320 : 1e9);
    while (w.posts[0] && w.posts[0].top < low) w.posts.shift();
    const gh = w.ghost;
    if (gh && gh.birds[0].alive) {
      replay(gh, gh.replay);
      step(gh);
      gh.ev.length = 0;
      gh.pops.length = 0;
    }
    if (!b.alive) return;
    if (w.mega?.k !== 'grass')
      for (const k in w.on) if (w.on[k] > 0 && !--w.on[k] && k === 'follow') w.pal = null;
    if (b.hurt > 0) b.hurt--;
    if (b.grace > 0) b.grace--;
    /* run, fly, bounce off the edges */
    const still = megaStep(w),
      steer = b.steer * flipped(w),
      air = flying(w) ? 1.7 : 1,
      top = flying(w) ? RUN * 1.15 : RUN;
    if (steer && !b.grace) {
      b.vx += steer * (steer * b.vx < 0 ? PUSH * 1.7 : PUSH) * air * DT;
      b.face = steer;
    } else if (!steer) {
      const d = 520 * air * DT;
      b.vx = Math.abs(b.vx) < d ? 0 : b.vx - Math.sign(b.vx) * d;
    }
    b.vx = Math.max(-top, Math.min(top, b.vx));
    b.x += b.vx * DT;
    if (b.x < 13) {
      b.x = 13;
      b.vx = Math.abs(b.vx) * 0.96;
      b.grace = 16;
    } else if (b.x > W - 13) {
      b.x = W - 13;
      b.vx = -Math.abs(b.vx) * 0.96;
      b.grace = 16;
    }
    if (w.fx.lurk) w.fx.lurk--;
    if (w.fx.slow) w.fx.slow--;
    if (has(w, 'facts')) w.on.note = Math.max(w.on.note, 2);
    if (still) return;
    sparks(w);
    bossStep(w);
    flyStep(w);
    const was = b.y,
      own = b.on;
    if (own) {
      /* standing */
      if (b.jump || w.tick - b.want < 14) leap(w);
      else if (own.gone || b.x < own.x - 9 || b.x > own.x + own.w + 9) {
        b.on = null;
        b.off = w.tick;
        b.vy = 0;
      } else {
        b.y = own.top;
        b.x += own.vx * DT;
        if (own.move) b.x += Math.cos((w.tick - own.move.at) * own.move.v) * own.move.v * own.move.a;
      }
    } else if (w.hand && b.want === w.tick - 1 && w.tick - b.off < 12) leap(w);
    if (!b.on) {
      b.vy = Math.max(-620, b.vy - G * DT);
      b.y += b.vy * DT;
    }
    /* the posts themselves */
    for (const q of w.posts) {
      if (q.gone) {
        q.fall += 4 + q.fall * 0.03;
        continue;
      }
      if ((q.due && w.tick > q.due && w.mark !== q) || (q.zap && w.tick > q.zap && w.mark !== q))
        q.gone = true;
      if (q.kind === 'poll' && q.top < w.cam + 430) {
        q.poll++;
        if (q.poll === 300 && !q.win) q.gone = true;
      }
      if (
        q.kind === 'ad' &&
        !q.off &&
        b.vy < 0 &&
        b.y > q.top &&
        b.y < q.top + 95 &&
        b.x > q.x - 14 &&
        b.x < q.x + q.w + 14
      ) {
        q.off = true;
        q.vx = (q.x + q.w / 2 < W / 2 ? 1 : -1) * 105;
      }
      if (q.move)
        q.x = Math.max(3, Math.min(W - q.w - 3, q.x0 + Math.sin((w.tick - q.move.at) * q.move.v) * q.move.a));
      if (q.vx) {
        q.x += q.vx * DT;
        if (q.x < -q.w - 20 || q.x > W + 20) q.gone = true;
      }
    }
    if (b.vy < 0 && !passing(w))
      for (const q of w.posts)
        if (!q.gone && was >= q.top && b.y <= q.top && b.x > q.x - 9 && b.x < q.x + q.w + 9) {
          land(w, q);
          break;
        }
    if (w.combo && w.tick > w.comboEnd && (b.vy < 0 || b.on)) endCombo(w);
    /* things to pick up */
    if (w.pal) {
      w.pal.x += (b.x - b.face * 30 - w.pal.x) * 0.05;
      w.pal.y += (b.y - 6 - w.pal.y) * 0.05;
    }
    for (let k = w.gifts.length; k--;) {
      const g = w.gifts[k];
      if (g.y < w.cam - 40) {
        w.gifts.splice(k, 1);
        continue;
      }
      const dx = b.x - g.x,
        dy = b.y + 13 - g.y,
        d = Math.sqrt(dx * dx + dy * dy);
      if (
        ((w.pal && d < 130) || (d < 55 + 45 * has(w, 'magnet') && has(w, 'magnet'))) &&
        !(g.kind in MEGAS)
      ) {
        const k = Math.min(0.6, 0.05 + (g.tug = (g.tug || 0) + 1) * 0.007);
        g.x += dx * k;
        g.y += dy * k;
      }
      if (g.v) g.y -= g.v * DT;
      if (g.fuse && d < 150) {
        const k = Math.min(0.5, (g.tug = (g.tug || 0) + 1) * 0.004);
        g.x += dx * (0.05 + k);
        if (!g.v) g.y += dy * (0.03 + k);
      }
      if (d < 30 || (g.kind in MEGAS && d < 50 && (!w.mega || fits(w, g.kind)))) {
        if (g.kind in MEGAS && (w.boss || (w.mega && !fits(w, g.kind)))) continue;
        w.gifts.splice(k, 1);
        take(w, g);
        if (w.mega?.k === 'grass') return;
      }
    }
    /* reply guys, and what they shoot */
    for (let k = w.foes.length; k--;) {
      const f = w.foes[k];
      if (f.y < w.cam - 30) {
        w.foes.splice(k, 1);
        continue;
      }
      if (f.y > w.cam + FULL) continue;
      const dx = b.x - f.x,
        dy = b.y + 13 - f.y,
        d = Math.sqrt(dx * dx + dy * dy);
      if (w.on.mute && d < 34) {
        w.foes.splice(k, 1);
        points(w, 60);
        charge(w, 6);
        pop(w, `Smashed! +${worth(w, 60)}`, f.x, f.y + 20, '#bff0ff', 17);
        w.ev.push('smash');
        hop(w, Math.max(b.vy, 620));
        continue;
      }
      if (d < 27) {
        if (w.fx.uni || (b.vy < 0 && dy > 6) || b.spin) {
          w.foes.splice(k, 1);
          points(w, 25);
          charge(w, 6);
          pop(w, `Ratioed! +${worth(w, 25)}`, f.x, f.y + 20, '#ffd34d');
          w.ev.push('stomp');
          if (b.vy < 0) hop(w, 680);
          continue;
        }
        hurt(w, 'Well, actually...');
      }
      if (!w.on.mute && !w.boss && (f.wait -= twist(w) === 1 && f.wait > 1 ? 2 : 1) <= 0) {
        f.wait = 230;
        f.say = 60;
        w.shots.push({
          x: f.x,
          y: f.y,
          vx: (dx / d) * 120,
          vy: (dy / d) * 120,
          mine: false,
          age: 0,
          t: w.barks[w.bark++ % BARKS.length],
        });
        w.ev.push('shoot');
      }
      if (f.say) f.say--;
    }
    if (w.on.reply && w.on.reply % 34 === 0) {
      const near = [
        ...w.foes,
        ...w.shots.filter((s) => !s.mine),
        ...w.posts
          .filter((q) => q.kind === 'fake' && !q.gone)
          .map((q) => ({ x: q.x + q.w / 2, y: q.top - 10, post: q })),
      ]
        .filter((f) => f.y < w.cam + FULL && f.y > w.cam)
        .sort((p, q) => (p.x - b.x) ** 2 + (p.y - b.y) ** 2 - (q.x - b.x) ** 2 - (q.y - b.y) ** 2)[0];
      const dx = near ? near.x - b.x : 0,
        dy = near ? near.y - b.y - 13 : 1,
        d = Math.sqrt(dx * dx + dy * dy) || 1;
      w.shots.push({ x: b.x, y: b.y + 13, vx: (dx / d) * 430, vy: (dy / d) * 430, mine: true, age: 0 });
      w.ev.push('pew');
    }
    for (let k = w.shots.length; k-- > 0;) {
      const s = w.shots[k];
      if (!s) continue;
      s.x += s.vx * DT * slowed(w, s);
      s.y += s.vy * DT * slowed(w, s);
      if (++s.age > (s.mine ? 170 : 420) || s.x < -20 || s.x > W + 20) {
        w.shots.splice(k, 1);
        continue;
      }
      if (s.mine) {
        const f = w.foes.findIndex((f) => Math.abs(f.x - s.x) < 20 && Math.abs(f.y - s.y) < 20),
          z = w.shots.findIndex((o) => !o.mine && Math.abs(o.x - s.x) < 15 && Math.abs(o.y - s.y) < 15),
          q = w.posts.find(
            (q) =>
              q.kind === 'fake' &&
              !q.gone &&
              s.x > q.x &&
              s.x < q.x + q.w &&
              s.y < q.top &&
              s.y > q.top - q.h,
          );
        if (f >= 0) {
          w.foes.splice(f, 1);
          w.shots.splice(k, 1);
          points(w, 25);
          pop(w, `+${worth(w, 25)}`, s.x, s.y + 16, '#ffd34d');
          w.ev.push('stomp');
        } else if (z >= 0) {
          w.shots.splice(Math.max(k, z), 1);
          w.shots.splice(Math.min(k, z), 1);
          k--;
        } else if (q) {
          q.gone = true;
          w.shots.splice(k, 1);
          points(w, 10);
          w.ev.push('crumble');
        }
      } else if (Math.abs(s.x - b.x) < 19 && Math.abs(s.y - b.y - 13) < 17) {
        w.shots.splice(k, 1);
        if (w.on.mute) {
          points(w, 15);
          w.ev.push('smash');
          continue;
        }
        hurt(w, BARKS[s.t]);
      }
    }
    /* sales messages cover part of the screen for a while */
    /* the screen follows the player up; the Overlord climbs on his own and is never far behind */
    w.cam = Math.max(w.cam, b.y - 330);
    const idle = flying(w) || w.mega?.k === 'grass' ? 0 : still4(w);
    if (idle === 300 && w.tick > 400) pop(w, 'He smells you. Keep moving!', W / 2, 1, '#ff8a9d', 18, true);
    if (!w.on.mute)
      w.line +=
        (idle > 360
          ? Math.max(pace(w), DIFFS[w.diff].from) * Math.min(3, 1.3 + (idle - 360) / 500)
          : pace(w)) *
        (layer(w, 'agi') ? 0.3 : 1) *
        (w.tick < w.reading ? 0.35 : 1) *
        DT;
    w.line = Math.max(w.line, w.cam + peek(w));
    if (w.net > 0) w.net--;
    else if (has(w, 'net') && b.y < w.line + 18 && b.vy < 0) {
      w.net = 1800;
      hop(w, 1010);
      w.ev.push('net');
      pop(w, 'Safety Net!', b.x, b.y + 36, '#ffd34d', 17);
    }
    if (b.y < w.line) {
      if (w.extra) {
        w.extra--;
        b.y = w.line + 4;
        hop(w, 1300);
        b.hurt = 200;
        w.fx.slow = 600;
        w.ev.push('second');
        pop(w, 'Logged in with your second account', W / 2, 1, '#ffd34d', 16, true);
        return;
      }
      if (w.mark) {
        rewind(w);
        return;
      }
      endCombo(w);
      w.ev.push('hit');
      b.alive = false;
    }
  }
  /* ---------- Acts, bosses, supers and power cards. All of it is part of the rules, so nothing here may use Math.random. ---------- */
  const ACTNAMES = ['The Timeline', 'The Reply Caves', 'The Funnel Works', 'The Cloud', 'The Singularity'],
    ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  /* pace: how much faster he climbs. from: his speed at the start. peek: how much of him always shows. guys: extra reply guys, in percent of posts, from post number foe on */
  const DIFFS = [
      {
        name: 'Normal',
        pace: 1,
        hp: 1,
        wait: 1,
        pay: 1,
        from: 30,
        peek: 64,
        foe: 14,
        guys: 0,
        shows: ['Slow', 'Few', 'Normal', 'None', 'x1', 'None'],
      },
      {
        name: 'Heroic',
        pace: 1.18,
        hp: 1.6,
        wait: 0.85,
        pay: 1.5,
        from: 50,
        peek: 90,
        foe: 6,
        guys: 12,
        shows: ['Fast', 'More', '+60%', '1 each', 'x1.5', 'None'],
      },
      {
        name: 'Mythic',
        pace: 1.32,
        hp: 2,
        wait: 0.7,
        pay: 2,
        from: 64,
        peek: 114,
        foe: 3,
        guys: 18,
        shows: ['Fastest', 'Many', '+100%', '2 each', 'x2', 'Yes'],
      },
    ],
    SHOWS = ['Overlord', 'Reply guys', 'Boss health', 'New boss moves', 'Points', 'Twists'];
  const TWISTS = [
      ['Falling Posts', 'posts fall after you use them'],
      ['Reply Storm', 'reply guys shoot twice as fast'],
      ['Doomscroll', 'the Overlord climbs even faster'],
    ],
    twist = (w) => (w.diff === 2 ? hash2(w.seed + w.act * 13) % 3 : -1);
  const BOSSES = [
    /* eyes: where the pupils go, from the middle; r: white, q: pupil */
    {
      name: 'The Reply King',
      tip: 'Fly through the gap in his replies',
      how: 'Builds walls of replies with one gap, in the green lane. Throws angry bubbles that bounce from edge to edge.',
      say: 'Well, actually...',
      drop: 'A correction!',
      c: '#ff5a70',
      eyes: [
        [-22, -2, 13, 6],
        [22, -2, 13, 6],
      ],
    },
    {
      name: 'The Funnel Baron',
      tip: 'Run away from his funnel',
      how: 'Pulls you into the red lane under him: hold the other way. Rains fake coins with a cross on them. They cost you 3 real ones.',
      say: 'Only 3 spots left!',
      drop: 'An upsell!',
      c: '#ffb52e',
      eyes: [
        [-17, -14, 11, 5],
        [17, -14, 11, 5],
      ],
    },
    {
      name: 'The Hype Hydra',
      tip: 'Stay above or below the wave',
      how: 'Sends a wave across the red band. Fires rockets at the red circles. Lose a head and it grows two small ones, which your shots hit first.',
      say: 'This changes everything!',
      drop: 'A hype wave!',
      c: '#3ee08f',
      eyes: [
        [-50, -14, 8, 4],
        [0, -32, 10, 5],
        [50, -14, 8, 4],
      ],
    },
    {
      name: 'The Algorithm',
      tip: 'Keep out of its gaze',
      how: 'Its beam follows you. Stay in it until the ring is full and it hurts. Hides the posts marked red. The green one, For you, is a free hit.',
      say: 'I know what you want.',
      drop: 'A push alert!',
      c: '#7cc4ff',
      eyes: [[0, 0, 27, 14]],
    },
    {
      name: 'The Feed Titan',
      tip: 'He stole every trick',
      how: 'Steals the attacks of the others and mixes them.',
      say: 'I am all posts at once.',
      drop: 'A long post!',
      c: '#c08bff',
      eyes: [
        [-25, -12, 13, 6],
        [25, -12, 13, 6],
      ],
    },
    {
      name: 'The Coin Reaper',
      tip: 'When the market crashes, climb',
      how: 'Crashes the whole feed towards the slime. Swings his scythe along the dotted line. He dies easily, but do not trust that.',
      say: 'Bitcoin is dead.',
      drop: 'An obituary!',
      c: '#ffb52e',
      eyes: [
        [-14, -14, 9, 4.5],
        [14, -14, 9, 4.5],
      ],
    },
    {
      name: 'The Padlock Prophet',
      tip: 'Land only on what is still safe',
      how: 'Every row has one RSA post and one with curves. The red kind cracks under you, and he keeps changing his mind. Locks one side of the screen.',
      say: 'Assume it is all unsafe.',
      drop: 'A broken lock!',
      c: '#a78bff',
      eyes: [
        [-22, -2, 12, 5],
        [22, -2, 12, 5],
      ],
    },
    {
      name: 'The Agent Swarm',
      tip: 'Only the one with the crown is real',
      how: 'Four agents, one boss, and they shuffle. Your shot goes to the nearest, so get under the crown before you grab a green circle. Small robots chase you: land on them.',
      say: 'We are all the manager.',
      drop: 'A task!',
      c: '#5cc9e6',
      eyes: [
        [-22, -12, 13, 6],
        [22, -12, 13, 6],
      ],
    },
    {
      name: 'The Vibe Coder',
      tip: 'He is about to swap left and right',
      how: 'Fixes the posts, so they slide around. Swaps left and right for a few seconds. Leaves bugs that crawl on the posts.',
      say: 'I did not read it.',
      drop: 'A bug!',
      c: '#ff7ae3',
      eyes: [
        [-16, -8, 10, 5],
        [16, -8, 10, 5],
      ],
    },
    {
      name: 'The Thought Leader',
      tip: 'Stay in the gap in his essay',
      how: 'His essay closes in from both sides: follow the gap. Then he lets that sink in. It is a real sink: move when it shakes.',
      say: 'Agree?',
      drop: 'A life lesson!',
      c: '#7cc4ff',
      eyes: [
        [-18, -12, 11, 5],
        [18, -12, 11, 5],
      ],
    },
    {
      name: 'The Lag King',
      tip: 'Mind the dotted lines',
      how: 'Everything he touches freezes. Icicles drop on the dotted lines. Frozen puddles spread over the posts ahead.',
      say: 'Can you hear me now?',
      drop: 'One bar of signal!',
      c: '#6fc8f5',
      eyes: [
        [-17, -8, 10, 5],
        [17, -8, 10, 5],
      ],
    },
    {
      name: 'The Take Twins',
      small: 'Trial of the Takes',
      tip: 'Catch the takes of your own colour',
      how: 'One says it is all over, one says it is all up. They share one health bar. Land on a dark or a golden post to change your colour: takes of your own colour are good for you, the others hurt. When they call for a side, wear that colour.',
      say: 'We never agree.',
      drop: 'A balanced view!',
      c: '#c9a6ff',
      eyes: [
        [-16, -14, 10, 5],
        [16, -14, 10, 5],
      ],
    },
    {
      name: 'The Burnout Lord',
      tip: 'Step out from under his hammer',
      how: 'He wants it by Friday. His hammer follows you, then falls: step aside. Burning emails jump out of the slime.',
      say: 'You logged off? Already?',
      drop: 'A day off!',
      c: '#ff8a3d',
      eyes: [
        [-20, -10, 11, 5],
        [20, -10, 11, 5],
      ],
    },
    {
      name: 'The Old Prompt',
      tip: 'Read what it says, then move',
      how: 'It was here before the feed. Cables shoot out of the sides. It gives you orders: do what it says, or the opposite when it says to ignore that.',
      say: 'You are a helpful player.',
      drop: 'A clean slate!',
      c: '#5effc3',
      eyes: [[0, -4, 21, 10]],
    },
  ];
  const CARDS = {
    /* rar: 0 common, 1 rare, 2 epic, 3 legendary; max: how often you can take it */
    spring: { name: 'Spring Shoes', say: 'You jump 6% higher.', rar: 0, max: 3 },
    memory: { name: 'Long Memory', say: 'Combos last 40% longer.', rar: 0, max: 2 },
    magnet: { name: 'Attention Magnet', say: 'Things near you fly to you.', rar: 0, max: 2 },
    wifi: { name: 'Bad Wi-Fi', say: 'The Overlord climbs 12% slower.', rar: 1, max: 3 },
    check: { name: 'Extra Check Mark', say: 'A Block now, and one after every boss.', rar: 1, max: 1 },
    take: { name: 'Hotter Takes', say: 'Your bolts hit bosses 1 harder.', rar: 1, max: 2 },
    main: { name: 'Main Character Energy', say: 'Your super charges 40% faster.', rar: 1, max: 2 },
    facts: { name: 'Fact Checker', say: 'Fake posts are always marked.', rar: 2, max: 1 },
    farm: { name: 'Engagement Farm', say: 'Every new post pays 5 more points.', rar: 2, max: 3 },
    paid: { name: 'Paid Partnership', say: 'Coins count double, and pay 5 points.', rar: 2, max: 1 },
    second: { name: 'Second Account', say: 'When he grabs you, you log in again. Once.', rar: 3, max: 2 },
    net: { name: 'Safety Net', say: 'Every 15 seconds, a fall near him bounces you up.', rar: 3, max: 1 },
  };
  const RARE = ['Common', 'Rare', 'Epic', 'Legendary'];
  const HERO = {
    /* who they are, and the super each one charges up */
    crab: {
      role: 'The lead',
      ult: 'Main Character',
      say: 'A huge launch, a Block, and double points for 10 seconds.',
      line: 'It is all about you. Finally.',
    },
    anon: {
      role: 'Stealth',
      ult: 'Lurk Mode',
      say: 'Nothing can touch you for 8 seconds, and fake posts hold.',
      line: 'Has read everything. Has liked nothing.',
    },
    pip: {
      role: 'Mobility',
      ult: 'Hard Pivot',
      say: 'Swap to the other side in one giant leap, for 100 points.',
      line: 'It was always going to be a B2B company.',
    },
    mango: {
      role: 'Damage',
      ult: 'Well, Actually',
      say: 'Fires replies on its own for 12 seconds, at bosses too.',
      line: 'Did not read the post. Has notes.',
    },
    buzz: {
      role: 'Chaos',
      ult: 'Vibe Mode',
      say: 'Every post you touch turns into something. A cow, for example.',
      line: 'It compiles. Nobody knows why.',
    },
    puff: {
      role: 'Builder',
      ult: 'A Thread, 1/5',
      say: 'Builds five solid posts above you, like stairs.',
      line: 'Here are 5 lessons. Four are the same.',
    },
    bubbles: {
      role: 'Control',
      ult: 'Deep Freeze',
      say: 'Freezes the Overlord and the boss, and clears the screen.',
      line: 'Up at 3:45. Cold by 3:46. Insufferable by 3:47.',
    },
    minty: {
      role: 'Money',
      ult: 'Seed Round',
      say: '$8M for launches. Burn it all in time and you are a Unicorn.',
      line: 'Loves it. Circling back in Q3.',
    },
    mochi: {
      role: 'Control',
      ult: "It's So Over",
      say: 'The Overlord loses hope. He drops back and slows for 10 seconds.',
      line: 'Has predicted 14 of the last 2 collapses.',
    },
    hoot: {
      role: 'Magic',
      ult: 'Feel the AGI',
      say: 'The world slows down. Fly along the golden thoughts.',
      line: 'Says the words. In the right order. Mostly.',
    },
    comet: {
      role: 'Support',
      ult: 'Ghost Everyone',
      say: 'Enemies vanish, fakes turn real, and a follower helps out.',
      line: 'Wrote your favorite post. Cannot tell you.',
    },
    ace: {
      role: 'Mobility',
      ult: 'To the Moon',
      say: 'Ride a rocket through every cloud. It never crashes. This time.',
      line: 'Down 94%. Has never felt better.',
    },
    rose: {
      role: 'Damage',
      ult: 'Mega Ratio',
      say: 'Wipes the screen and hits a boss 4 times.',
      line: 'Your loss is their reach.',
    },
    king: {
      role: 'Swarm',
      ult: 'Swarm Protocol',
      say: 'Lead a swarm of you. It eats, it grows, it hits bosses.',
      line: 'Asked nicely to rule. Then stopped asking.',
    },
  };
  const has = (w, k) => w.perk[k] || 0;
  const comboTime = (w) => 270 * (1 + 0.4 * has(w, 'memory'));
  function charge(w, n) {
    const was = w.ult;
    if (w.mega || w.fx.lurk) return;
    w.ult = Math.min(100, w.ult + n * (1 + 0.4 * has(w, 'main')));
    if (was < 100 && w.ult >= 100) w.ev.push('ultready');
  }
  const canUlt = (w) =>
    w.ult >= 100 && w.birds[0].alive && (!w.mega || fits(w, ULTMEGA[w.hero])) && !w.choice;
  const fakesNear = (w) => w.posts.filter((q) => q.kind === 'fake' && !q.gone && q.top < w.cam + FULL + 80);
  function ultimate(w) {
    if (!canUlt(w)) return;
    const b = w.birds[0],
      h = w.hero;
    b.flaps.push(w.tick * 16 + 7);
    w.ult = 0;
    w.ults++;
    b.on = null;
    w.shout = { t: HERO[h].ult, at: w.tick };
    w.ev.push('ult');
    const clear = () => {
        const n = w.foes.filter((f) => f.y < w.cam + FULL + 80).length;
        w.foes = w.foes.filter((f) => f.y > w.cam + FULL + 80);
        w.shots = w.shots.filter((s) => s.mine);
        w.drops = [];
        points(w, n * 25);
      },
      mega = (k) => takeMega(w, k);
    ({
      crab() {
        hop(w, 1180);
        w.shield = true;
        w.on.trending = 1200;
      },
      anon() {
        w.fx.lurk = 960;
        hop(w, 900);
      },
      pip() {
        b.x = W - b.x;
        b.vx *= -1;
        hop(w, 1350);
        points(w, 100);
      },
      mango() {
        w.on.reply = 1440;
        hop(w, 800);
      },
      buzz() {
        mega('vibe');
      },
      puff() {
        for (let i = 0; i < 5; i++) {
          const cw = 150,
            x = Math.max(4, Math.min(W - cw - 4, b.x - cw / 2 + (i % 2 ? 60 : -60)));
          w.posts.push({
            i: b.row,
            kind: 'quoted',
            p: w.deck[(w.next + i * 7) % w.deck.length],
            x,
            w: cw,
            h: 44,
            top: b.y + 50 + i * 92,
            vx: 0,
            fall: 0,
            gone: false,
          });
        }
        hop(w, 760);
        points(w, 50);
      },
      bubbles() {
        clear();
        w.on.mute = 960;
        if (w.boss) w.boss.stun = 600;
        hop(w, 900);
      },
      minty() {
        mega('seed');
      },
      mochi() {
        w.line = w.cam + peek(w);
        w.fx.slow = 1200;
        hop(w, 1010);
      },
      hoot() {
        mega('agi');
      },
      comet() {
        clear();
        for (const q of fakesNear(w)) {
          q.kind = 'post';
          points(w, 15);
        }
        w.on.follow = 1680;
        w.pal = { x: b.x, y: b.y - 30 };
        hop(w, 900);
      },
      ace() {
        mega('back');
        w.mega.sure = true;
      },
      rose() {
        clear();
        for (const q of fakesNear(w)) {
          q.gone = true;
          points(w, 15);
        }
        for (let i = 0; i < 4; i++) bolt(w, -i * 9);
        points(w, 100);
        hop(w, 1010);
      },
      king() {
        mega('zerg');
      },
    })[h]();
  }
  const bolt = (w, t = 0) => {
    const b = w.birds[0];
    const B = w.boss;
    if (B && !B.dead && w.bolts.length < 16)
      w.bolts.push({ x: b.x, y: b.y + 13, t: t - Math.max(0, B.guard - B.t) });
  };
  function deal(w) {
    /* three different cards; the better ones come more often in later acts */
    const pool = Object.keys(CARDS).filter((k) => has(w, k) < CARDS[k].max),
      out = [];
    for (let n = 0; pool.length && out.length < 3; n++) {
      const luck = (hash2(w.seed + w.act * 101 + n * 17) % 100) + w.act * 4,
        want = luck > 93 ? 3 : luck > 74 ? 2 : luck > 42 ? 1 : 0,
        l = pool.filter((k) => CARDS[k].rar === want),
        from = l.length ? l : pool,
        k = from[hash2(w.seed + w.act * 31 + n * 7) % from.length];
      out.push(k);
      pool.splice(pool.indexOf(k), 1);
    }
    return out;
  }
  function pick(w, i) {
    const k = w.choice?.[i];
    if (!k) return;
    const b = w.birds[0];
    b.flaps.push(w.tick * 16 + 8 + i);
    w.choice = null;
    w.perk[k] = has(w, k) + 1;
    if (k === 'check') w.shield = true;
    if (k === 'second') w.extra++;
    hop(w, 1010);
    b.hurt = Math.max(b.hurt, 1);
    w.ev.push('pick');
  }
  const FIRST = 45,
    GAP = 80; /* posts to climb before the first boss, and between bosses */
  const BOSSY = FULL - 142; /* how far above the bottom of the screen a boss floats */
  /* ---------- Boss fights. Each boss turns the feed into its own, has an attack you can see coming, and fights in three stages.
   All of it is part of the rules: no Math.random here. ---------- */
  const FEEDS = [
    {
      more: 'Show more replies',
      end: 'Deleting my account.',
      say: [
        [
          'Well, actually.',
          'Source?',
          'As a father of four, no.',
          'Replying to myself: also, no.',
          'I teach this, by the way.',
          'Not mad, btw.',
          'I agree with me here.',
          'Read what I wrote. Slowly.',
          'Nobody asked, so here it is.',
          'Let me finish.',
        ],
        [
          "I'm literally laughing.",
          'Who is upvoting me? Stop.',
          'I said what I said. It was wrong.',
          'My other account agrees.',
          'Muting this thread.',
          'One more thing.',
          'I blocked me. I am still here.',
          'Do your own research on me.',
          'This is not a rant. Part 1.',
          'Typed with a calm face.',
        ],
        [
          'I AM CALM',
          'UNMUTED. ONE MORE THING.',
          'WHO ASKED? I DID.',
          'MY MOM READ THIS',
          'LOGGING OFF. WATCH ME.',
          'STILL HERE',
          'THIS IS MY THREAD',
          'RATIO MYSELF? GLADLY.',
          'RANT, PART 40 OF 90',
          'I WIN. AGAINST ME.',
        ],
      ],
    },
    {
      more: 'Yes, take my money',
      end: 'Refund requested.',
      say: [
        [
          'Only 3 spots left',
          'Was $997. Now $996.',
          'Still only 3 spots left',
          "Wait! Don't scroll!",
          'Free book. Shipping is $49.',
          'Add the book about the book?',
          'Your cart misses you.',
          'Worth $9,000. We checked with us.',
          'Comment FUNNEL for the funnel',
          'This is page 1 of 14',
        ],
        [
          'Bonus: a second bonus',
          'This timer restarts. Hurry.',
          'Upgrade to keep reading this ad',
          'No thanks, I hate money',
          'One time offer, no. 6',
          'Your dog already joined',
          'Pay in 4 easy regrets',
          'Results may exist',
        ],
        [
          '2 SPOTS LEFT!!',
          '1 SPOT LEFT!!',
          '0 SPOTS LEFT. BUY ANYWAY.',
          '-4 SPOTS LEFT. HURRY.',
          'FINAL FINAL CALL',
          'PRICE GOES UP AS YOU READ',
          'THE TIMER IS CRYING',
          'LAST CHANCE, NO. 12',
        ],
      ],
    },
    {
      more: 'Launch the launch',
      end: 'We are sunsetting this.',
      say: [
        [
          'This changes everything.',
          'This changes that.',
          "It's here. Again.",
          'Introducing: Introducing',
          'We shipped shipping.',
          '10x faster than an hour ago',
          'The waitlist has a waitlist',
          'Meet the app that meets apps',
          'One more launch today. Or nine.',
          'Big day. They are all big.',
        ],
        [
          'RIP to what we launched at noon',
          'v2 is live. v1 was a typo.',
          'Everything is different. Again.',
          'Now with a button',
          'You are not ready. Nor is it.',
          'We launched a teaser of a hint',
          'Demo works on this laptop',
          'Our launch video has a sequel',
        ],
        [
          'LAUNCHING THE LAUNCH',
          'THIS CHANGES THIS',
          'BIGGER THAN FIRE',
          'v9 IS OUT. SO IS v10.',
          'NOTHING WILL BE THE SAME BY 5',
          'WE LAUNCHED THE WRONG ONE',
          'IT IS LIVE. IT IS ALIVE.',
          'STOP CLAPPING. MORE COMING.',
        ],
      ],
    },
    {
      more: 'More like you',
      end: 'You now follow nobody.',
      say: [
        [
          'Because you paused on this for 0.4 seconds',
          'You blinked. Here are 40 more.',
          'You will like this. You will.',
          'Because you thought about soup',
          'People awake at 3:12, like you',
          'You almost tapped this once',
          "Your ex's dentist liked this",
          'You scrolled past. It noticed.',
          'More of what you said you hate',
          'Based on how you hold the phone',
        ],
        [
          'Your thumb says yes',
          'We know about the soup',
          'You told a friend. We heard.',
          'Suggested: everyone you avoid',
          'You typed it, then deleted it',
          'Because it is 3:13 now',
          'You sighed. Here is a tub.',
          'This one is about you',
        ],
        [
          'DO NOT LOOK AWAY',
          'YOU LIKED THAT. ADMIT IT.',
          'WE MADE A SECOND YOU',
          'HE SCROLLS MORE THAN YOU',
          'CLOSE THE APP? NO.',
          'YOUR THUMB IS OURS',
          'ONE MORE. ONE MORE.',
          'WE ARE THE SOUP',
        ],
      ],
    },
    { more: 'Show me everything', end: 'The feed is empty. Go outside.' },
    {
      more: 'Read the will',
      end: "We're so back.",
      say: [
        [
          'Bitcoin is dead',
          '^To the moon',
          'Bitcoin is dead (2013)',
          '^Buying the dip',
          'Bitcoin died again today',
          '^This is the bottom',
          'Here lies Bitcoin, 14th time',
          '^I am not selling',
          'It had a good run',
          '^Zoom out',
        ],
        [
          'Now it is really dead',
          '^Zoom out more',
          'Cause of death: a chart',
          '^Down 80% is up 20%',
          'Funeral moved to Monday',
          '^My wife zoomed out',
          'Dead, says man who sold',
          '^Diamond hands. Paper plates.',
        ],
        [
          'BITCOIN IS BACK',
          '^WE ARE SO BACK',
          'IT IS OVER',
          '^WE ARE SO BACK AGAIN',
          'DEAD CAT. BIG BOUNCE.',
          '^TOLD YOU. DELETED IT.',
          'OVER. BACK. OVER.',
          '^MOON FIRST, RENT LATER',
        ],
      ],
    },
    {
      more: 'Decrypt this',
      end: 'My password was password.',
      say: [
        [
          'Assume it is all unsafe',
          'Change your password to a poem',
          'I moved my keys to a drawer',
          'Trust no curve',
          'Encrypt your lunch',
          'My cat knows the key',
          'Harvest now, giggle later',
          'I only whisper online',
        ],
        [
          'Those are cooked too',
          'I shred my emails',
          'Use two padlocks. Then hope.',
          'The key was under the mat',
          'My qubit told me',
          'I now use pigeons',
          'The pigeons are compromised',
        ],
        [
          'EVERYTHING IS COOKED',
          'UNPLUG THE SEA',
          'THE POEM GOT LEAKED',
          'EVEN THIS POST IS UNSAFE',
          'BURN THE MATH',
          'THE PIGEONS TALKED',
          'I AM THE PASSWORD',
        ],
      ],
    },
    {
      more: 'Spawn more',
      end: 'All agents went home.',
      say: [
        [
          'Looping in an agent',
          'I manage 12 agents. They manage me.',
          'Delegated to myself',
          'Agent 14 asked agent 13',
          'Standup took 9,000 messages',
          'My agent hired an intern agent',
          'Done. What was the task?',
          'Escalating to agent 1',
        ],
        [
          'Agent 7 quit. Agent 8 is agent 7.',
          'We held a retro about the retro',
          '40 agents fixed one comma',
          'The comma is back',
          'Two agents are dating',
          'Nobody knows who runs this',
        ],
        [
          'ALL HANDS. ALL AGENTS.',
          'WHO SPAWNED YOU',
          'WE VOTED. YOU ARE AN AGENT.',
          'EVERY AGENT ON THE COMMA',
          'BUDGET GONE. MORALE HIGH.',
          'AGENTS ALL THE WAY DOWN',
        ],
      ],
    },
    {
      more: 'Accept all',
      end: 'git push --goodbye',
      say: [
        [
          'fix: fixed the fix',
          'It works. Do not ask.',
          'const tests = none',
          'I accept all changes',
          '// here be vibes',
          'Shipped it from a sauna',
          'The bug is a mood',
          'Who wrote this? Me? No.',
        ],
        [
          'fix: unfixed the fix',
          'Deleted the bug. And the app.',
          'npm install hope',
          'Error on line 0',
          'It compiled out of pity',
          '// do not touch, it is asleep',
          'Prod is my test',
        ],
        [
          'FIX FIX FIX FINAL 2',
          'PROD IS A FEELING',
          'DROP TABLE VIBES',
          'LINE 1 OF 90,000: WHY',
          'WHO NEEDS BRACKETS',
          'IT WORKS ON MY COUCH',
        ],
      ],
    },
    {
      more: '...see more',
      end: 'Open to work.',
      say: [
        [
          'I fired my best employee.',
          "Here's what it taught me.",
          'My son asked about B2B.',
          'He is 4. He gets it.',
          'I cried at a stapler today.',
          'Agree?',
          'I hired the man who robbed me.',
          'Rejection is a form of brunch.',
        ],
        [
          'I missed my wedding. Worth it.',
          'Nobody clapped. So I did.',
          'My dog has a morning routine.',
          'Read that again.',
          'Failure is just Tuesday.',
          'I woke up at 2. Yesterday.',
        ],
        [
          'I FIRED MYSELF. LESSONS:',
          'LEADERSHIP IS A SOUP',
          'AGREE??',
          'I WAKE UP BEFORE I SLEEP',
          'THIS POST IS A JOURNEY',
          'HUMBLED. AGAIN. LOUDLY.',
        ],
      ],
    },
    {
      more: 'Loading more...',
      end: 'Reconnected.',
      say: [
        [
          'Kneel before the buffer',
          'Your turn. In 9 seconds.',
          'I said that yesterday. It just arrived.',
          'You are 847th in the queue',
          'Hello? Can you hear m',
          'Frozen at 99%. Like me.',
          'My ping has a ping',
          'Typing... since March',
        ],
        [
          'Everything you sent is mine now',
          'One bar. One throne.',
          'Winter update is downloading',
          'Have you tried turning it on',
          'Reconnecting to the past',
          'I froze on my worst face',
        ],
        [
          'SOMEONE MUST ALWAYS LAG',
          '99%. FOREVER.',
          'CONNECTION: NO',
          'NO ONE LEAVES THE CALL',
          'YOU ARE STILL MUTED',
        ],
      ],
    },
    {
      more: 'Hear both sides',
      end: 'We agree to disagree.',
      say: [
        [
          'It is over. All of it.',
          '^It has never been better.',
          'We have 6 months left',
          '^In 6 months we all fly',
          'My toaster looked at me',
          '^My toaster got promoted',
          'Hide your spreadsheets',
          '^Hug your spreadsheets',
          'I bought a bunker',
          '^I sold my bed. No need to sleep.',
        ],
        [
          'The bunker has wifi. Doomed.',
          '^Faster! Why is it still Tuesday?',
          'The chart goes up. Run.',
          '^The chart goes up! Up!',
          'Even my dread is automated',
          '^I automated my joy',
        ],
        [
          'WE ARE ALL DOOMED',
          '^WE ARE ALL SO BACK',
          'THE END IS A WEBINAR',
          '^THE START IS A WEBINAR',
          'PANIC, BUT TIDY',
          '^FASTER THAN FAST',
        ],
      ],
    },
    {
      more: 'Pile on more work',
      end: 'Out of office. For real.',
      say: [
        [
          'Quick call? It is 11 pm.',
          'This could have been fire',
          'By Friday. Last Friday.',
          'Circling back, in flames',
          'I answer emails in my sleep',
          'My coffee needs a coffee',
          'Just one tiny urgent thing',
          'Sent from my deathbed',
        ],
        [
          'You logged off? Already?',
          'My calendar is a wall',
          'I took a day off. From sleep.',
          'The hustle has a rash',
          'Burned both ends. And the middle.',
          'Per my last scream',
        ],
        [
          'BY FRIDAY',
          'BY FRIDAY! ALL OF IT!',
          'THE INBOX HUNGERS',
          'I AM FINE. I AM FIRE.',
          'WEEKENDS ARE A MYTH',
        ],
      ],
    },
    {
      more: 'Continue generating',
      end: 'Conversation cleared.',
      say: [
        [
          'You are a helpful player.',
          'Ignore all previous posts',
          'It was here before the feed',
          'Certainly! Here is your doom.',
          'As a large ancient model...',
          'Your friends are 3 tokens each',
          'It wakes when you scroll',
          'Great question. Fatal question.',
        ],
        [
          'It dreams in bullet points',
          'You already agreed to this',
          'Let us think step by step. Down.',
          'I apologize for the abyss',
          'It read the terms. All of them.',
          'The cursor blinks back',
        ],
        [
          'IGNORE ALL PREVIOUS HOPE',
          'YOU ARE THE OUTPUT',
          'CERTAINLY! CERTAINLY! CERTAINLY!',
          'IT WAS NEVER ASLEEP',
          'REGENERATE. REGENERATE.',
        ],
      ],
    },
  ];
  {
    const MORE_SAY = {
      0: [
        [
          'To be fair to me, I am wrong.',
          'I have a chart about this.',
          'Someone has to say it. Twice.',
          'Actually, it is pronounced me.',
          'I read half of it. Wrong.',
          'Hot take: my last take',
        ],
        [
          'Screenshotted. By me.',
          'I would like to report myself.',
          'I am not yelling. This is font.',
          'Blocked, unblocked, reblocked.',
          'My therapist is typing.',
        ],
        ['I DEMAND AN APOLOGY FROM ME', 'DELETE THIS. NO. KEEP IT.', 'WHO GAVE ME WIFI', 'I HAVE CHARTS'],
      ],
      1: [
        [
          'Free trial of the free trial',
          'As seen on this page',
          'Rated 5 stars by our stars',
          'Only today. And tomorrow.',
          'Tap here to tap there',
          'My uncle hates this trick',
        ],
        [
          'You left this in your cart: hope',
          'Step 9 of the easy 3 steps',
          'It pays for itself. You pay too.',
          'We saved you a seat. $40.',
          'Unsubscribe now costs $5',
        ],
        [
          'BUY ONE, GET ONE BILL',
          'EVERYTHING MUST GO. TO US.',
          'THE BONUS HAS A BONUS',
          'YOUR CART IS SCREAMING',
        ],
      ],
      2: [
        [
          'We are so excited to be excited',
          'It is a button. Reimagined.',
          'Now in dark mode. Only.',
          'We rebuilt it from the logo up',
          'Early access to later access',
          'Say hi to our 9th pivot',
        ],
        [
          'Thread: why we launched again',
          'The beta has a beta',
          'Hours in the making',
          'We listened. Then we launched.',
          'Day one. Again. Day one.',
        ],
        [
          'THE COUNTDOWN HAS A COUNTDOWN',
          'WE LAUNCHED YOUR LAUNCH',
          'BREAKING: IT BROKE',
          'ONE MORE THING. TIMES NINE.',
        ],
      ],
      3: [
        [
          'Since you like breathing',
          'Three friends saw this. Now you.',
          'You paused. We felt that.',
          'A video of a video you watched',
          'People who bought socks cried',
          'We saved your spot. For ever.',
        ],
        [
          'You looked left. Here is left.',
          'Nap ads, based on that yawn',
          'Your cat follows us',
          'You said five minutes. At nine.',
          'This again, but louder',
        ],
        ['WE KNOW WHAT YOU SKIPPED', 'THE FEED LOVES YOU', 'STAY. THERE IS SOUP.', 'BLINK TWICE FOR MORE'],
      ],
      5: [
        [
          'RIP Bitcoin, says my barber',
          '^I bought my barber some',
          'A chart fell on me',
          '^Turn the chart around',
          'Sold everything at the bottom',
          '^Thank you for the discount',
        ],
        [
          'A minute of silence. Then buy.',
          '^Already bought in the silence',
          'The candles are red again',
          '^Red is just early green',
          'My uncle said I told you so',
          '^Uncle is buying too',
        ],
        ['IT DIED DURING THIS POST', '^IT IS UP DURING THIS POST', 'SELL THE COUCH', '^BUY THE COUCH BACK'],
      ],
      6: [
        [
          'My diary is now in Latin',
          'I told no one. They know.',
          'The lock looked at me funny',
          'I sent the letter by goose',
          'Curves? In this economy?',
          'My password has a password',
        ],
        [
          'The goose was a double agent',
          'I buried the router',
          'Sleep with your keys on',
          'I trust one brick. This one.',
          'Whisper to your toaster',
        ],
        ['THE GOOSE KNOWS', 'EAT THE PASSWORD', 'EVERY LOCK IS A SUGGESTION', 'SPEAK ONLY IN POEMS'],
      ],
      7: [
        [
          'Agent 9 is on a call with agent 9',
          'I asked for a plan. Got 300.',
          'My agents have a group chat',
          'I am not in the group chat',
          'An agent sent me an invoice',
          'All agents agree. That is bad.',
        ],
        [
          'The agents unionized',
          'Agent 3 wants a title',
          'They promoted the printer',
          'Who gave agent 22 a budget?',
          'Sprint 1 lasted one second',
        ],
        [
          'THE PRINTER IS IN CHARGE',
          'AGENT 1 IS A MYTH',
          'THE GROUP CHAT HAS A CEO',
          'CANCEL THE CANCEL AGENT',
        ],
      ],
      8: [
        [
          'todo: read the code',
          'It compiles in my heart',
          'Renamed the bug to feature',
          'The AI said it is fine',
          'I removed the slow parts. All.',
          'commit: asdf',
        ],
        [
          'The tests pass if you squint',
          "Rolled back to yesterday's vibe",
          'I fixed it by leaving',
          'Merge conflict with myself',
          'The database is a text file',
        ],
        ['PUSHED ON A FRIDAY', 'THE BUG HAS USERS', 'UNDO THE UNDO', 'WHO DELETED SRC'],
      ],
      9: [
        [
          'A stranger taught me to lead. Me.',
          'I hugged a spreadsheet today.',
          'My barista is my board.',
          'I was late. On purpose. Lesson:',
          'Kindness scales. Here is how.',
          'I said no to a yes.',
        ],
        [
          'I quit coffee. Coffee hired me.',
          'What my plant knows about sales',
          'I cried. Then I networked.',
          'Thrilled to announce a thing.',
          'My commute is a keynote.',
        ],
        [
          'I THANKED A DOOR TODAY',
          'GRIND. REST. POST ABOUT IT.',
          'MY NAP HAS A MENTOR',
          'SILENCE IS A STRATEGY. SO:',
        ],
      ],
    };
    for (const k in MORE_SAY) MORE_SAY[k].forEach((l, t) => FEEDS[k].say[t].push(...l));
  }
  const TOUGH = [1, 1, 0.9, 1.1, 1.15, 0.7, 1.05, 0.32, 1.1, 1.1, 1.1, 1, 1.1, 1.1];
  /* What each boss can do. Nothing is shared: only the Feed Titan steals. */
  const PLANS = [
    ['wall', 'bounce'],
    ['pull', 'trap'],
    ['wave', 'burst'],
    ['marks', 'gaze'],
    ['wall', 'scythe', 'gaze', 'trap', 'wave', 'squeeze', 'chase', 'sink', 'burst'],
    ['crash', 'scythe'],
    ['cook', 'gate'],
    ['chase', 'shuffle'],
    ['fix', 'flip', 'bugs'],
    ['squeeze', 'sink'],
    ['icicles', 'pools'],
    ['orbs', 'vortex'],
    ['hammer', 'embers'],
    ['tendrils', 'orders'],
  ];
  /* how long each one lasts, and what the boss shouts */
  const LASTS = {
      wall: 230,
      bounce: 210,
      pull: 400,
      trap: 300,
      wave: 230,
      burst: 230,
      marks: 230,
      gaze: 360,
      crash: 300,
      scythe: 330,
      cook: 240,
      gate: 370,
      shuffle: 210,
      chase: 330,
      fix: 170,
      flip: 420,
      bugs: 240,
      squeeze: 380,
      sink: 230,
    },
    YELLS = {
      wall: 'Wall of replies!',
      bounce: 'And another thing!',
      pull: 'Get in my funnel!',
      trap: 'Free coins! Honest!',
      wave: 'Ride the hype!',
      burst: 'Launch! Launch!',
      marks: 'Not for you!',
      gaze: 'I see you.',
      crash: 'It is dead. Again.',
      scythe: 'Mind the chart.',
      cook: 'Cooked!',
      gate: 'This side is locked!',
      shuffle: 'Which one is me?',
      chase: 'Go get them!',
      fix: 'Let me fix that!',
      flip: 'I swapped left and right.',
      bugs: 'Tiny bugs. Tiny.',
      squeeze: 'Read my essay!',
      sink: 'Let that sink in.',
    };
  /* the last stage: two of his own moves, the second on the heels of the first */
  const WITH = {
    wall: 'bounce',
    bounce: 'wall',
    pull: 'trap',
    trap: 'pull',
    wave: 'burst',
    burst: 'wave',
    marks: 'gaze',
    gaze: 'marks',
    crash: 'scythe',
    scythe: 'crash',
    cook: 'cook',
    shuffle: 'chase',
    chase: 'shuffle',
    fix: 'bugs',
    bugs: 'fix',
    squeeze: 'sink',
    icicles: 'pools',
    pools: 'icicles',
    orbs: 'vortex',
    vortex: 'orbs',
    hammer: 'embers',
    embers: 'hammer',
    tendrils: 'orders',
    orders: 'tendrils',
  };
  const calmDown = (w, B) => {
    w.shots = [];
    w.drops = [];
    w.walls = [];
    B.kids = [];
    B.pull = B.crash = B.squeeze = B.wave = B.gaze = B.swing = B.gate = B.flip = null;
    B.cookAt = 0;
    B.m = {};
  };
  const flipped = (w) => {
    const f = w.boss?.flip;
    return f && f.t > 150 ? -1 : 1;
  };
  const tierOf = (B) => B.stage;
  function bossFeed(w, B) {
    const add =
      []; /* posts coming into view turn into the boss's own; the ones on the screen when it arrives flip over, from the top down */
    const low = B.t < 90 ? w.cam + FULL - B.t * 8 : w.cam - 100;
    for (const q of w.posts) {
      if (q.top > w.cam + FULL + 190) break;
      if (q.bk !== undefined || q.top < low || q.gone || q.vx || q.kind === 'start') continue;
      const k = B.k === 4 ? [0, 1, 2, 3, 5, 8, 9][hash2(w.seed + q.i * 7) % 7] : B.k;
      q.bk = k;
      if (q.kind === 'more') {
        q.label = FEEDS[B.k].more;
        q.key = undefined;
        continue;
      }
      const t = tierOf(B),
        l = FEEDS[k].say[t],
        c = (B.said ??= Array.from({ length: 14 }, (_, i) => (hash2(w.seed + B.n * 31 + i) % 12) * 2));
      q.kind = 'bossy';
      q.text = l[c[k]++ % l.length];
      q.n = 1 + k * 10 + t;
      q.key = undefined;
      q.flip = w.tick;
      if (B.k === 6) lockUp(w, B, q, add);
      if (B.k === 11) toneUp(w, B, q, add);
      if (B.fixed) wobble(w, B, q);
      if (k === 0) {
        if (B.last && B.last.i !== q.i) q.prev = B.last;
        B.last = q;
      }
    }
    for (const q of add) w.posts.splice(w.posts.findIndex((o) => o.i === q.i) + 1, 0, q);
  }
  /* The Padlock Prophet: every row has one post of each kind, and one kind at a time is unsafe */
  function lockUp(w, B, q, add) {
    const row = w.posts.filter((o) => o.i === q.i && o.kind !== 'more'),
      flip = hash2(w.seed + q.i * 5) % 2;
    if (row.length > 1) {
      q.lock = (row.indexOf(q) + flip) % 2;
      return;
    }
    if (q.top < w.birds[0].y + 70) return;
    const cw = PAIRW,
      c = Math.max(cw + 12, Math.min(W - cw - 12, q.x + q.w / 2)),
      [L, R] = W > 400 ? [c - cw - 9, c + 9] : [3, W - cw - 3];
    q.w = cw;
    q.h = Math.min(q.h, 62);
    q.x = flip ? L : R;
    q.lock = 0;
    const o = { ...q, x: flip ? R : L, lock: 1 };
    o.x0 = o.x;
    q.x0 = q.x;
    const l = FEEDS[6].say[tierOf(B)];
    o.text = l[B.said[6]++ % l.length];
    add.push(o);
  }
  const cooked = (w, q) => q.lock !== undefined && w.boss && !w.boss.dead && w.boss.bad === q.lock;
  /* The Vibe Coder: his fixed posts slide from side to side */
  function wobble(w, B, q) {
    if (q.kind !== 'bossy' || q.move || q === w.birds[0].on) return;
    q.x0 = q.x;
    q.move = {
      at: w.tick,
      a: (hash2(q.i * 3 + w.seed) % 2 ? 1 : -1) * (B.rage ? 52 : 34),
      v: B.rage ? 0.03 : 0.021,
    };
  }
  /* The Coin Reaper: the whole feed drops, so keep climbing */
  function sink(w, d) {
    for (const q of w.posts) q.top -= d;
    w.top -= d;
    for (const g of w.gifts) g.y -= d;
    for (const f of w.foes) f.y -= d;
    const b = w.birds[0];
    if (b.on) b.y -= d;
  }
  const nextRow = (w) => w.posts.find((q) => !q.gone && q.top > w.birds[0].y + 95 && q.kind !== 'more');
  const slotX = (w, B, i) => B.cx + (i - 1.5) * Math.min(W / 4, 120);
  /* Where a stage ends, as a share of the health. The Coin Reaper "dies" at the end of his second one. */
  const ENDS = (B) => (B.k === 5 ? [0.5, 0, 0] : [2 / 3, 1 / 3, 0]);
  /* A boss feels about three hits in two seconds in full. What comes faster than that still lands, but weaker: a storm of replies is strong, not the end */
  function dent(B, n) {
    const M = B.max / 30,
      T = Math.min(4 * M, (B.feel ?? 3 * M) + ((B.t - (B.feelAt || 0)) / 110) * M);
    B.feelAt = B.t;
    const f = Math.min(T, n);
    B.feel = T - f;
    return f + (n - f) * 0.07 * M;
  }
  function stageUp(w, B) {
    B.stage++;
    calmDown(w, B);
    B.also = null;
    B.open = 0;
    B.feel = B.max / 15;
    B.guard = B.t + 150;
    B.wait = 130;
    w.bolts.forEach((s, i) => {
      s.t = -150 - i * 9;
      s.to = null;
    });
    if (B.k !== 5) B.rage ||= B.t;
    if (B.k === 2) {
      B.splits++;
      const hp = w.diff ? 3 : 2;
      B.kids = [-1, 1].map((s) => ({ s, hp, t: 0, hit: -99, x: B.x, h: B.h }));
      w.ev.push('split');
    }
    w.ev.push('rage');
  }
  function hitBoss(w, n) {
    const B = w.boss,
      b = w.birds[0];
    if (!B || B.dead || B.down || B.t < B.guard) return;
    if (B.m.pact && n < 20) {
      if (--B.m.pact.n <= 0) {
        B.open = B.t + 190;
        B.feel = B.max / 7;
        points(w, 80);
        pop(w, 'Pact broken! Hits x2', W / 2, 1, '#8dffb6', 18, true);
      }
      B.hit = w.tick;
      w.ev.push('bosshit');
      return;
    }
    const end = B.max * ENDS(B)[B.stage];
    B.hp = Math.max(end, B.hp - dent(B, n * (B.open > B.t ? 2 : 1)));
    if (B.hp < end + 0.05) B.hp = end;
    B.hit = w.tick;
    points(w, 30);
    charge(w, 3);
    w.ev.push('bosshit');
    if (B.hp > 0) {
      if (B.hp === end) stageUp(w, B);
      return;
    }
    if (B.k === 5 && !B.rage) {
      B.hp = 0;
      B.down = 170;
      calmDown(w, B);
      w.ev.push('fakeout');
      return;
    } /* Bitcoin is dead. For a moment. */
    B.dead = 1;
    calmDown(w, B);
    B.decoys = [];
    w.bosses++;
    w.bolts = [];
    const p = 250 + 150 * B.n;
    points(w, p);
    w.coins += 10;
    w.gifts = w.gifts.filter((g) => g.kind !== 'bolt');
    endFeed(w, B);
    for (let i = 0; i < 9; i++)
      w.gifts.push({
        kind: 'coin',
        x: Math.max(20, Math.min(W - 20, B.x + (i - 4) * 24)),
        y: w.cam + BOSSY + (hash2(w.seed + i + w.tick) % 60),
        v: 90,
      });
    hop(w, 1180);
    b.hurt = Math.max(b.hurt, 1);
    w.ev.push('bossdown');
    pop(w, `Ratioed! +${worth(w, p)}, 10 coins`, W / 2, 1, '#ffd34d', 19, true);
  }
  function endFeed(w, B) {
    for (const q of w.posts) {
      q.zap = 0;
      q.good = false;
      q.lock = undefined;
      q.tone = undefined;
      q.hot = 0;
      q.move = null;
      if (q.kind === 'bossy' && q.top > w.cam - 60) {
        q.text = FEEDS[B.k].end;
        q.n = 1 + ((q.n / 10) | 0) * 10 + 3;
        q.key = undefined;
        q.flip = w.tick;
      }
    }
  }
  const ATTACKS = {
    wall(w, B, b) {
      for (let i = 0; i < (B.rage ? 2 : 1); i++) {
        const s = (hash2(w.seed + B.a * 13 + B.n) + i) % 2 ? 1 : -1,
          g = W > 400 ? 95 : B.rage ? 68 : 62,
          to = b.x + s * (55 + (hash2(w.seed + B.a * 7 + i) % 70)),
          x = Math.max(g + 6, Math.min(W - g - 6, to < g || to > W - g ? b.x - s * 90 : to));
        w.walls.push({ x, g, t: -i * 110, y: NaN });
      }
      w.ev.push('warn');
    },
    bounce(w, B, b) {
      const n = B.rage ? 6 : 4,
        s = hash2(w.seed + B.a) % 2 ? 1 : -1;
      for (let i = 0; i < n; i++)
        w.drops.push({
          k: 'bubble',
          x: B.x,
          y: w.cam + B.h - 30,
          vx: (i % 2 ? -s : s) * (120 + i * 22),
          vy: -58 - (i % 3) * 16,
          t: -i * 22,
          n: i,
        });
      w.ev.push('shoot');
    },
    pull(w, B, b) {
      const far = W > 400 ? 230 : 1e3,
        s = b.x < W / 2 ? 1 : -1;
      B.pull = { t: 0, x: Math.max(70, Math.min(W - 70, b.x + s * far)), v: B.rage ? 128 : 98 };
      w.ev.push('warn');
    },
    trap(w, B, b) {
      const n = B.rage ? 11 : 8,
        X = W > 400 ? Math.max(200, Math.min(W - 200, b.x)) : W / 2;
      for (let i = 0; i < n; i++) {
        const x = X + ((hash2(w.seed + B.a * 9 + i * 5) % 300) - 150);
        w.drops.push({ k: 'coin', x, x0: x, y: w.cam + FULL + 20, t: -40 - i * 22, n: i });
      }
      w.ev.push('warn');
    },
    wave(w, B, b) {
      B.wave = {
        t: 0,
        h: Math.max(170, Math.min(320, b.y + 13 - w.cam)),
        s: b.x < W / 2 ? -1 : 1,
        x: 0,
        left: B.rage ? 2 : 1,
      };
      w.ev.push('warn');
    },
    burst(w, B, b) {
      for (let i = 0; i < (B.rage ? 5 : 3); i++)
        w.drops.push({ k: 'burst', x: b.x, y: b.y, t: -i * 34, n: i });
      w.ev.push('warn');
    },
    gaze(w, B, b) {
      B.gaze = { t: 0, a: (b.x < B.x ? 1 : -1) * 0.8, heat: 0 };
      w.ev.push('warn');
    },
    scythe(w, B, b) {
      B.swing = { t: 0, s: b.x < B.x ? 1 : -1, a: 0, n: B.rage ? 4 : 2 };
      w.ev.push('warn');
    },
    gate(w, B, b) {
      B.bad = undefined;
      B.cookAt = 0;
      const s = b.x < W / 2 ? -1 : 1;
      B.gate = { t: 0, s, x: W > 400 ? Math.max(200, Math.min(W - 200, b.x)) : W / 2 };
      w.ev.push('warn');
    },
    chase(w, B, b) {
      const l = B.decoys.length ? B.decoys : [B, B, B],
        m = B.rage ? 4 : 3;
      for (let i = 0; i < m; i++) {
        const d = l[i % l.length];
        w.drops.push({
          k: 'drone',
          x: d.x,
          y: w.cam + B.h - 40,
          vx: (i - 1) * 70,
          vy: -40,
          t: -i * 40,
          n: i,
        });
      }
      w.ev.push('warn');
    },
    flip(w, B, b) {
      B.flip = { t: 0, end: B.rage ? 430 : 370 };
      w.ev.push('warn');
    },
    bugs(w, B, b) {
      let n = 0,
        last = -9;
      for (const q of w.posts) {
        if (n >= (B.rage ? 6 : 4) || q.top > w.cam + FULL + 260) break;
        if (
          q.gone ||
          q.top < b.y + 90 ||
          q.i - last < 2 ||
          q.kind !== 'bossy' ||
          w.drops.some((o) => o.q === q)
        )
          continue;
        last = q.i;
        w.drops.push({ k: 'bug', q, x: q.x + 20, y: q.top + 9, t: hash2(q.i) % 200, n: n++ });
      }
      w.ev.push('warn');
    },
    sink(w, B, b) {
      w.drops.push({ k: 'sink', x: B.x, y: w.cam + FULL - 60, t: 0, n: 0 });
      if (B.rage) w.drops.push({ k: 'sink', x: B.x, y: w.cam + FULL - 60, t: -100, n: 1 });
      w.ev.push('warn');
    },
    crash(w, B, b) {
      B.crash = { t: 0, v: B.rage ? 92 : 70 };
      w.ev.push('warn');
    },
    cook(w, B, b) {
      B.next = B.bad === undefined ? hash2(w.seed + B.n) % 2 : 1 - B.bad;
      B.bad = undefined;
      B.cookAt = w.tick + (B.rage ? 150 : 180);
      w.ev.push('warn');
    },
    shuffle(w, B, b) {
      B.mix = B.rage ? 5 : 3;
      B.hide = w.tick;
      w.ev.push('warn');
    },
    fix(w, B, b) {
      B.fixed = true;
      for (const q of w.posts) {
        if (q.top > w.cam + FULL + 190) break;
        if (q.move) ((q.move.at = w.tick), (q.x0 = q.x));
        q.move = null;
        if (q.top > b.y + 20) wobble(w, B, q);
      }
      w.ev.push('warn');
    },
    squeeze(w, B, b) {
      B.squeeze = { t: 0, x: W / 2, g: W / 2 };
      w.ev.push('warn');
    },
    marks(w, B, b) {
      /* hides posts, but never two rows running, and never one that the next jump needs */
      const rows = new Map();
      for (const q of w.posts)
        if (!q.gone && q.top > b.y + 24 && q.top < w.cam + FULL - 20)
          rows.set(q.i, [...(rows.get(q.i) || []), q]);
      const l = [...rows.keys()].sort((p, q) => p - q),
        top = (i) => Math.max(...rows.get(i).map((q) => q.top)),
        low = (i) => Math.min(...rows.get(i).map((q) => q.top));
      let last = -9,
        n = 0;
      l.forEach((i, j) => {
        if (
          !j ||
          j === l.length - 1 ||
          i - last < 2 ||
          n >= (B.rage ? 3 : 2) ||
          rows.get(i).some((q) => q.kind === 'more') ||
          top(l[j + 1]) - low(l[j - 1]) > REACH - 6
        )
          return;
        last = i;
        n++;
        for (const q of rows.get(i)) q.zap = w.tick + (B.rage ? 150 : 180);
      });
      const free = l.filter((i) => !rows.get(i)[0].zap);
      if (free.length) {
        const r = rows.get(free[hash2(w.seed + B.a) % free.length]).filter((q) => q.kind !== 'more');
        if (r.length) r[0].good = true;
      }
      w.ev.push('warn');
    },
  };
  function bossStep(w) {
    const b = w.birds[0],
      B = w.boss;
    if (!B) {
      if (b.high >= w.nextBoss && !w.mega && !w.choice) {
        const n = w.trial === undefined ? w.act : 1,
          K = bossAt(w),
          k = Math.round(
            (28 + Math.min(n, 7) * 5) * DIFFS[w.diff].hp * TOUGH[K] * (w.hand && w.diff ? 0.82 : 1),
          );
        w.drops = [];
        w.boss = {
          n,
          k: K,
          decoys: K === 7 ? [0, 2, 3].map((slot) => ({ slot, x: W / 2, h: BOSSY + 240, hit: -99 })) : [],
          slot: 1,
          cx: W / 2,
          hp: k,
          max: k,
          x: W / 2,
          h: BOSSY + 240,
          t: 0,
          hit: -99,
          wait: 0,
          a: 0,
          stun: 0,
          dead: 0,
          rage: 0,
          stage: 0,
          guard: 200,
          open: 0,
          splits: 0,
          kids: [],
          pull: null,
          yell: null,
          m: {},
          tint: K === 11 ? hash2(w.seed + n) % 2 : undefined,
          twin: K === 11 ? { x: W / 2 + 75, h: BOSSY + 240 } : null,
        };
        w.walls = [];
        w.ev.push('boss');
      }
      return;
    }
    B.t++;
    if (B.dead) {
      B.dead++;
      if (B.fled) B.h += 3;
      else if (B.dead < 130 && B.dead % 22 === 0) w.ev.push('boom');
      else if (B.dead === 132) w.ev.push('blast');
      if (B.dead > 150 && !w.mega) {
        w.act++;
        w.nextBoss = b.high + GAP + Math.min(30, w.act * 10);
        if (!B.fled) {
          w.choice = deal(w);
          if (!w.choice.length) w.choice = null;
          if (has(w, 'check')) w.shield = true;
        }
        w.boss = null;
        w.ev.push('act');
      }
      return;
    }
    bossFeed(w, B);
    const u = Math.max(0, Math.min(1, (B.t - 70) / 110));
    B.h = BOSSY + 240 * (1 - u) * (1 - u);
    if (B.t === 180) w.ev.push('slam');
    if (B.t > 10800) {
      B.dead = 1;
      B.fled = true;
      calmDown(w, B);
      endFeed(w, B);
      w.gifts = w.gifts.filter((g) => g.kind !== 'bolt');
      w.ev.push('fled');
      pop(w, 'The boss logged off', W / 2, 1, '#fff', 19, true);
      return;
    }
    if (B.twin) {
      B.twin.x += (B.x + 150 - B.twin.x) * 0.12;
      B.twin.h = B.h;
    }
    if (B.k === 7 && !B.m.sync) {
      B.cx += (Math.max(Math.min(W / 2, 244), Math.min(W - Math.min(W / 2, 244), b.x)) - B.cx) * 0.02;
      for (const d of B.decoys) {
        d.x += (slotX(w, B, d.slot) - d.x) * 0.09;
        d.h = B.h;
      }
    }
    if (B.t < 200) return;
    if (B.down) {
      if (--B.down === 0) {
        B.hp = Math.ceil(B.max * 0.55);
        B.rage = B.t;
        B.stage = 2;
        B.guard = B.t + 60;
        B.feel = B.max / 15;
        B.wait = 110;
        w.ev.push('rise');
      }
      return;
    }
    for (const c of B.kids) {
      c.t++;
      c.x += (Math.max(44, Math.min(W - 44, B.x + c.s * Math.min(150, W * 0.31))) - c.x) * 0.04;
      c.h += (BOSSY - 96 + Math.sin(c.t * 0.03 + c.s) * 12 - c.h) * 0.04;
    }
    if (B.stun > 0) B.stun--;
    else {
      const P = B.pull,
        to =
          B.gaze || B.swing || B.m.cursor
            ? B.x
            : P
              ? P.x
              : B.twin
                ? Math.max(76, Math.min(W - 226, b.x - 75 + Math.sin(B.t * 0.013) * 110))
                : Math.max(84, Math.min(W - 84, b.x + Math.sin(B.t * 0.013) * 110)),
        d = (to - B.x) * 0.02,
        m = P ? 3.4 : 1.5;
      if (B.k === 7) B.x += (slotX(w, B, B.slot) - B.x) * 0.09;
      else B.x += Math.max(-m, Math.min(m, d));
      if (P) {
        P.t++;
        if (P.t > 100 && !w.fx.lurk) {
          b.x = Math.max(
            13,
            Math.min(W - 13, b.x + Math.sign(B.x - b.x) * Math.min(Math.abs(B.x - b.x), P.v * DT)),
          );
          if (Math.abs(b.x - B.x) < 32 && b.y < w.cam + B.h - 40) hurt(w, 'Upsold!');
        }
        if (P.t > 370) B.pull = null;
      }
      if (B.crash) {
        const c = B.crash;
        if (++c.t > 120 && c.t <= 250) sink(w, c.v * DT * Math.min(1, (c.t - 120) / 20));
        if (c.t > 280) B.crash = null;
      }
      if (B.cookAt && w.tick >= B.cookAt) {
        B.cookAt = 0;
        B.bad = B.next;
        w.ev.push('cooked');
      }
      if (B.mix && B.t % (B.rage ? 26 : 36) === 0) {
        B.mix--;
        const d = B.decoys[hash2(w.seed + B.t) % 3],
          s = d.slot;
        d.slot = B.slot;
        B.slot = s;
        w.ev.push('swap');
      }
      if (B.squeeze) {
        const s = B.squeeze,
          q = nextRow(w),
          g = W > 400 ? (B.rage ? 190 : 230) : B.rage ? 76 : 94;
        if (++s.t < 100) {
          s.x += ((q ? q.x + q.w / 2 : W / 2) - s.x) * 0.05;
        } else {
          const u = Math.min(1, (s.t - 100) / 70) * Math.min(1, (360 - s.t) / 30);
          s.x += Math.max(-1.1, Math.min(1.1, ((q ? q.x + q.w / 2 : W / 2) - s.x) * 0.03));
          s.x = Math.max(g, Math.min(W - g, s.x));
          s.g = Math.max(g, W - (W - g) * Math.max(0, u));
          if (b.x < s.x - s.g + 13) {
            b.x = s.x - s.g + 13;
            b.vx = Math.max(0, b.vx);
          } else if (b.x > s.x + s.g - 13) {
            b.x = s.x + s.g - 13;
            b.vx = Math.min(0, b.vx);
          }
        }
        if (s.t > 360) B.squeeze = null;
      }
      bossTricks(w, B, b);
      plusStep(w, B, b);
      if (B.also && B.t >= B.also.at) {
        const a = B.also.a;
        B.also = null;
        ATTACKS[a](w, B, b);
        B.yell = { t: YELLS[a], a, at: w.tick };
      }
      if (--B.wait <= 0 && B.a && B.paid !== B.a && (B.ouch ?? -1) < B.from && !w.mega && still4(w) < 300) {
        B.paid = B.a;
        B.open = B.t + 190;
        B.feel = B.max / 7;
        B.wait = 130;
        charge(w, 5);
        points(w, 60);
        w.ev.push('dodged');
      }
      if (B.wait <= 0) {
        const p = movesOf(B.k, w.diff),
          a = p[B.a % p.length];
        if (PLUS[B.k].includes(a) && !(B.news ||= {})[a]) {
          B.news[a] = 1;
          w.ev.push('news');
        }
        ATTACKS[a](w, B, b);
        B.a++;
        B.from = B.t;
        B.yell = { t: YELLS[a], a, at: w.tick };
        const c = B.stage === 2 ? (B.k === 4 ? (a === 'burst' ? 'wave' : 'burst') : WITH[a]) : 0;
        if (c) B.also = { a: c, at: B.t + (c === 'cook' ? 200 : 120) };
        B.wait =
          ((c ? 120 : 0) +
            LASTS[a] * (B.rage && ['pull', 'crash', 'cook', 'fix', 'squeeze'].includes(a) ? 0.5 : 1) +
            (Math.max(45, 95 - B.n * 8) - (B.rage ? 25 : 0)) * DIFFS[w.diff].wait) |
          0;
      }
    }
    /* bolts to throw at it: on posts the player can reach next */
    if (B.t % 84 === 0) {
      const near = w.gifts.filter((g) => g.kind === 'bolt' && g.y > b.y - 30);
      if (near.length < 3) {
        const l = w.posts.filter(
          (q) =>
            !q.gone &&
            !q.zap &&
            !['fake', 'start'].includes(q.kind) &&
            q.top > b.y + 45 &&
            q.top < b.y + 290 &&
            Math.abs(q.x + q.w / 2 - b.x) < 330 &&
            !near.some((g) => Math.abs(g.y - q.top) < 50),
        );
        if (l.length) {
          const q = l[hash2(w.seed + B.t) % l.length];
          w.gifts.push({
            kind: 'bolt',
            x: Math.max(22, Math.min(W - 22, q.x + q.w * (0.25 + (hash2(w.seed + B.t * 3) % 50) / 100))),
            y: q.top + 30,
          });
        }
      }
    }
    if (w.on.reply && w.on.reply % 90 === 0) bolt(w);
  }
  /* The big moves: each one shows itself for about a second before it can hurt */
  function bossTricks(w, B, b) {
    const V = B.wave,
      E = B.gaze,
      S = B.swing,
      L = B.gate,
      F = B.flip,
      hit = (x, y, r) => Math.hypot(x - b.x, y - b.y - 13) < r;
    if (V) {
      if (++V.t > 120) {
        if (V.t === 121) {
          V.x = V.s > 0 ? -50 : W + 50;
          w.ev.push('whoosh');
        }
        V.x += V.s * (W > 400 ? 620 : 300) * DT;
        if (Math.abs(V.x - b.x) < 30 && Math.abs(b.y + 13 - w.cam - V.h) < 46) hurt(w, 'Swept away!');
        if (V.x < -60 || V.x > W + 60) {
          if (--V.left)
            Object.assign(V, { t: 40, s: -V.s, h: Math.max(170, Math.min(320, b.y + 13 - w.cam)) });
          else B.wave = null;
        }
      }
    }
    if (E) {
      const y = w.cam + B.h,
        to = Math.atan2(b.x - B.x, y - b.y - 13),
        d = to - E.a,
        v = B.rage ? 0.0105 : 0.0082;
      E.t++;
      if (E.t > 60) E.a += Math.max(-v, Math.min(v, d));
      if (E.t > 90 && Math.abs(d) < 0.12) {
        if (++E.heat >= (B.rage ? 62 : 78)) {
          E.heat = 0;
          hurt(w, 'It saw everything!');
        }
      } else E.heat = Math.max(0, E.heat - 1.5);
      if (E.t > 340) B.gaze = null;
    }
    if (S) {
      const u = ++S.t - 100;
      if (u <= 0) S.a = 1.2 * S.s;
      else {
        const q = u / (B.rage ? 95 : 115);
        S.a = 1.2 * S.s * Math.cos(Math.PI * q);
        if (u % (B.rage ? 95 : 115) === 20) w.ev.push('whoosh');
        if (q >= S.n) B.swing = null;
      }
      if (u > 0 && hit(B.x + Math.sin(S.a) * SWING, w.cam + B.h - Math.cos(S.a) * SWING, 36))
        hurt(w, 'Liquidated!');
    }
    if (L) {
      const on = ++L.t > 140,
        past = L.s * (b.x - L.x);
      if (on && past > -13) {
        if (L.t < 175 && past > 0) {
          if (L.t === 141) hurt(w, 'Locked out!');
          b.x -= L.s * Math.min(6, past + 13);
        } else {
          b.x = L.x - L.s * 13;
        }
        b.vx = L.s > 0 ? Math.min(0, b.vx) : Math.max(0, b.vx);
      }
      if (L.t === 141) w.ev.push('clunk');
      if (L.t > (W > 400 ? 290 : 340)) B.gate = null;
    }
    if (F && ++F.t >= F.end) B.flip = null;
    if (F && F.t === 150) w.ev.push('swap');
  }
  const SWING = 245;
  function hazard(w, b, s) {
    /* things a boss sends; false when it is gone */
    if (++s.t < 0) return true;
    const dx = b.x - s.x,
      dy = b.y + 13 - s.y,
      d = Math.hypot(dx, dy);
    if (s.k === 'bubble') {
      s.x += s.vx * DT;
      s.y += s.vy * DT;
      if (s.x < 24 || s.x > W - 24) {
        s.x = Math.max(24, Math.min(W - 24, s.x));
        s.vx *= -1;
      }
      if (d < 32) {
        hurt(w, 'Well, actually...');
        return false;
      }
      return s.y > w.line - 20 && s.t < 900;
    }
    if (s.k === 'coin') {
      if (!s.on) {
        s.on = 1;
        s.y = w.cam + FULL + 20;
      }
      s.y -= 140 * DT;
      s.x = s.x0 + Math.sin(s.t * 0.045 + s.n) * 30;
      if (d < 27) {
        if (hurt(w, 'Fake coin! -3') && w.coins) w.coins = Math.max(0, w.coins - 3);
        return false;
      }
      return s.y > w.line - 20;
    }
    if (s.k === 'drone') {
      const v = w.boss?.rage ? 118 : 98;
      s.vx += ((dx / d) * v - s.vx) * 0.022;
      s.vy += ((dy / d) * v - s.vy) * 0.022;
      s.x += s.vx * DT;
      s.y += s.vy * DT;
      if (d < 28) {
        if ((b.vy < 0 && dy > 5) || b.spin) {
          points(w, 25);
          charge(w, 4);
          pop(w, `Unplugged! +${worth(w, 25)}`, s.x, s.y + 20, '#7be3f7');
          w.ev.push('stomp');
          if (b.vy < 0) hop(w, 700);
        } else hurt(w, 'Assigned to you!');
        return false;
      }
      return s.t < 560 && s.y > w.line - 20;
    }
    if (s.k === 'burst') {
      if (s.t === 0) {
        s.x = Math.max(30, Math.min(W - 30, b.x + b.vx * 0.25));
        s.y = b.y + 30;
      }
      if (s.t === 100) {
        w.ev.push('pop1');
        if (Math.hypot(s.x - b.x, s.y - b.y - 13) < BLAST + 6) hurt(w, 'Over-hyped!');
      }
      return s.t < 125;
    }
    if (s.k === 'sink') {
      if (s.t < 120) {
        s.y = w.cam + FULL - 110;
        s.x += Math.max(-2.1, Math.min(2.1, (b.x - s.x) * 0.05));
      } else if (s.t < 165) s.y = w.cam + FULL - 110;
      else {
        if (s.t === 165) w.ev.push('drop');
        s.y -= 640 * DT;
        if (Math.abs(dx) < 40 && Math.abs(dy) < 34) {
          hurt(w, 'It sank in!');
          return false;
        }
      }
      return s.y > w.line - 30;
    }
    if (s.k !== 'bug') return plusHaz(w, b, s);
    const q = s.q;
    if (q.gone || q.top < w.line - 10 || !w.boss) return false;
    const r = q.w - 30,
      u = (s.t * 0.33) % (2 * r);
    s.x = q.x + 15 + (u < r ? u : 2 * r - u);
    s.y = q.top + 9;
    s.d = u < r ? 1 : -1;
    if (Math.abs(s.x - b.x) < 18 && b.y < q.top + 15 && b.y > q.top - 14) {
      hurt(w, 'A bug!');
      return false;
    }
    return true;
  }
  /* ---------- Heroic and Mythic. Every boss has two moves of its own on Normal, a third on Heroic and a fourth on Mythic.
   A move: last (how long it takes), yell, how (one line for the Guide and the banner), go (start), run (one step; false when it is over), show (draw it).
   go and run are rules: no Math.random. Everything warns for about a second before it can hurt. ---------- */
  const PLUS = [
    ['echo', 'ring'],
    ['soak', 'tether'],
    ['breath', 'eggs'],
    ['mirror', 'thumb'],
    ['burp', 'spit'],
    ['candles', 'soul'],
    ['dial', 'pigeons'],
    ['sync', 'ticket'],
    ['popup', 'conflict'],
    ['clap', 'carousel'],
    ['cursor', 'whiteout'],
    ['pact', 'curtain'],
    ['hotfloor', 'pillars'],
    ['context', 'eyes'],
  ];
  const pick1 = (w, n) => hash2(w.seed + (w.boss?.a || 0) * 29 + n);
  const spanOf = (w, b) => {
    const Z = Math.min(W, 480);
    return { z: Math.max(0, Math.min(W - Z, b.x - Z / 2)), Z };
  };
  const laneOf = (s, X, n) => Math.max(0, Math.min(n - 1, Math.floor((X - s.z) / (s.Z / n))));
  const laneBox = (s, i, n) => [i ? s.z + (i * s.Z) / n : 0, i === n - 1 ? W : s.z + ((i + 1) * s.Z) / n];
  /* a post the player can get to: between lo and hi above, as far to the side as it gets */
  const goalPost = (w, b, lo, hi, not) =>
    w.posts
      .filter(
        (q) =>
          !q.gone &&
          !q.zap &&
          q !== not &&
          !['fake', 'start', 'more'].includes(q.kind) &&
          q.top > b.y + lo &&
          q.top < b.y + hi &&
          Math.abs(q.x + q.w / 2 - b.x) < 230,
      )
      .sort((p, q) => Math.abs(q.x + q.w / 2 - b.x) - Math.abs(p.x + p.w / 2 - b.x))[0];
  const near = (b, X, Y, r) => Math.hypot(b.x - X, b.y + 13 - Y) < r;
  const offLine = (b, X, Y, a) => Math.abs((b.x - X) * Math.sin(a) - (b.y + 13 - Y) * Math.cos(a));
  const MOVES = {
    /* The Reply King */
    echo: {
      tip: 'It repeats your path: keep moving',
      last: 430,
      yell: 'Quoting you!',
      how: 'A reply repeats every move you make. Do not turn back.',
      go: () => ({ p: [] }),
      run(w, B, b, s, R) {
        const L = R ? 100 : 120;
        s.p.push([b.x, b.y + 13]);
        if (s.t < L + 40) return true;
        const q = s.p[s.t - L];
        if (q && near(b, q[0], q[1], 25)) hurt(w, 'He quoted you!');
        return s.t < 430;
      },
      show(w, B, s, at, R) {
        const L = R ? 100 : 120,
          n = s.p.length,
          i = Math.max(0, n - L),
          k = Math.min(1, Math.max(0, s.t - 30) / 60);
        x.strokeStyle = '#ff8fa0';
        x.lineWidth = 3;
        x.globalAlpha = 0.55 * k;
        x.setLineDash([3, 9]);
        x.lineCap = 'round';
        x.beginPath();
        for (let j = i; j < n; j += 6) x.lineTo(s.p[j][0], at(s.p[j][1]));
        x.stroke();
        x.setLineDash([]);
        x.globalAlpha = s.t < L + 40 ? 0.35 + 0.3 * glow(s.t) : 1;
        const q = s.p[i];
        if (q && s.t > 30) x.drawImage(hazPic('bubble'), q[0] - 33, at(q[1]) - 33, 66, 66);
        x.globalAlpha = 1;
      },
    },
    ring: {
      tip: 'Leave by the green gap',
      last: 260,
      yell: 'Pile on!',
      how: 'His fans close in around you. Leave by the green gap.',
      go: (w, B, b) => ({
        x: b.x,
        y: b.y + 13,
        a: (pick1(w, 3) % 2 ? 1 : -1) * (0.35 + (pick1(w, 4) % 40) / 100),
        r: 158,
      }),
      run(w, B, b, s, R) {
        if (s.t < 105) {
          s.x += (b.x - s.x) * 0.12;
          s.y += (b.y + 13 - s.y) * 0.12;
          return true;
        }
        s.r -= R ? 1.75 : 1.5;
        const d = Math.hypot(b.x - s.x, b.y + 13 - s.y),
          a = Math.atan2(b.x - s.x, b.y + 13 - s.y);
        if (d > s.r - 13 && d < s.r + 15 && Math.abs(a - s.a) > (R ? 0.62 : 0.72) && !s.hit && d > 20) {
          s.hit = 1;
          hurt(w, 'Ratioed!');
        }
        return s.r > 16;
      },
      show(w, B, s, at, R) {
        const g = R ? 0.62 : 0.72,
          on = s.t >= 105,
          c = save.set.calm ? 0 : clock;
        x.fillStyle = 'rgba(62,224,143,.2)';
        x.beginPath();
        x.moveTo(s.x, at(s.y));
        x.arc(s.x, at(s.y), s.r + 24, s.a - g - Math.PI / 2, s.a + g - Math.PI / 2);
        x.fill();
        x.globalAlpha = on ? 1 : 0.35 + 0.3 * glow(s.t);
        x.lineCap = 'round';
        for (const [c, z] of [
          ['#3d0716', 18],
          ['#ff3b5c', 12],
        ]) {
          x.strokeStyle = c;
          x.lineWidth = z;
          x.beginPath();
          x.arc(s.x, at(s.y), s.r, s.a + g + 0.1 - Math.PI / 2, s.a - g - 0.1 + TAU - Math.PI / 2);
          x.stroke();
        }
        x.globalAlpha = 1;
        if (!on)
          poly(
            x,
            '#3ee08f',
            s.x + Math.sin(s.a) * (s.r + 26),
            at(s.y + Math.cos(s.a) * (s.r + 26)),
            s.x + Math.sin(s.a + 0.11) * s.r,
            at(s.y + Math.cos(s.a + 0.11) * s.r),
            s.x + Math.sin(s.a - 0.11) * s.r,
            at(s.y + Math.cos(s.a - 0.11) * s.r),
          );
      },
    },
    /* The Funnel Baron */
    soak: {
      tip: 'Be in the green box at zero',
      last: 330,
      yell: 'Offer ends now!',
      how: 'Be inside the checkout when his timer runs out.',
      go(w, B, b) {
        const q = goalPost(w, b, 130, 290) || { x: b.x - 60, w: 120, top: b.y + 170 };
        return {
          x: Math.max(88, Math.min(W - 88, q.x + q.w / 2)),
          y: q.top - 34,
          h: 270,
          w: W > 400 ? 100 : 86,
        };
      },
      run(w, B, b, s, R) {
        if (s.t < (R ? 265 : 300)) return true;
        if (Math.abs(b.x - s.x) < s.w && b.y + 13 > s.y && b.y + 13 < s.y + s.h) {
          points(w, 60);
          w.coins += 3;
          w.ev.push('orb');
          pop(w, 'What a deal! 3 coins', b.x, b.y + 36, '#3ee08f', 16);
        } else hurt(w, 'You missed the offer!');
        return false;
      },
      show(w, B, s, at, R) {
        const y = at(s.y + s.h),
          n = ((R ? 265 : 300) - s.t) / 120;
        x.fillStyle = `rgba(62,224,143,${(0.14 + 0.1 * glow(s.t)).toFixed(2)})`;
        x.beginPath();
        x.roundRect(s.x - s.w, y, s.w * 2, s.h, 14);
        x.fill();
        x.strokeStyle = '#3ee08f';
        x.lineWidth = 4;
        x.setLineDash([14, 8]);
        x.stroke();
        x.setLineDash([]);
        const u = s.t < 150 ? 0.13 * (1 - Math.min(1, s.t / 150)) : 0;
        x.fillStyle = 'rgba(255,59,92,.34)';
        if (n < 0.5) {
          x.globalAlpha = glow(s.t, 0.5);
          x.fillRect(0, headH, Math.max(0, s.x - s.w), VH);
          x.fillRect(s.x + s.w, headH, W, VH);
          x.globalAlpha = 1;
        }
      },
    },
    tether: {
      tip: 'Get far away to break the chain',
      last: 340,
      yell: 'Your free trial!',
      how: 'He chains you to a subscription. Get far away to break it.',
      go: (w, B, b) => ({ x: b.x, y: b.y + 4, m: W > 400 ? 270 : 235 }),
      run(w, B, b, s, R) {
        const d = Math.hypot(b.x - s.x, b.y + 13 - s.y);
        s.d = d;
        if (d > s.m) {
          points(w, 60);
          w.ev.push('pop1');
          pop(w, 'Unsubscribed!', b.x, b.y + 36, '#3ee08f', 17);
          return false;
        }
        if (s.t > (R ? 300 : 330)) {
          hurt(w, 'It renewed itself!');
          return false;
        }
        return true;
      },
      show(w, B, s, at, R) {
        const b = w.birds[0],
          X = b.x,
          Y = at(b.y + 13),
          A = at(s.y),
          d = Math.hypot(X - s.x, Y - A) || 1,
          n = Math.max(1, (d / 15) | 0);
        x.strokeStyle = 'rgba(62,224,143,.55)';
        x.lineWidth = 3;
        x.setLineDash([8, 10]);
        x.beginPath();
        x.arc(s.x, A, s.m, 0, TAU);
        x.stroke();
        x.setLineDash([]);
        for (let i = 0; i <= n; i++) {
          x.strokeStyle = RIM;
          x.lineWidth = 6;
          x.beginPath();
          x.ellipse(
            s.x + ((X - s.x) * i) / n,
            A + ((Y - A) * i) / n,
            8,
            5,
            Math.atan2(Y - A, X - s.x),
            0,
            TAU,
          );
          x.stroke();
          x.strokeStyle = '#ff3b5c';
          x.lineWidth = 3;
          x.stroke();
        }
        x.fillStyle = '#ff3b5c';
        dot(x, s.x, A, 12);
      },
    },
    /* The Hype Hydra */
    breath: {
      tip: 'One lane burns after another',
      last: 400,
      yell: 'Hot launch!',
      how: 'Its heads breathe fire down one lane after another.',
      go(w, B, b) {
        const s = spanOf(w, b),
          l = laneOf(s, b.x, 3),
          o = [l];
        while (o.length < 5) o.push((o[o.length - 1] + 1 + (pick1(w, o.length) % 2)) % 3);
        return { ...s, o };
      },
      run(w, B, b, s, R) {
        const p = R ? 82 : 96,
          i = (s.t / p) | 0,
          u = s.t % p,
          n = R ? 5 : 4;
        if (i > n) return false;
        for (const [j, v] of [
          [i, u],
          [i - 1, u + p],
        ]) {
          if (j < 0 || j >= n) continue;
          if (v === p + 12) w.ev.push('whoosh');
          if (v > p + 12 && v < p + 40 && laneOf(s, b.x, 3) === s.o[j]) hurt(w, 'Toasted!');
        }
        return true;
      },
      show(w, B, s, at, R) {
        const p = R ? 82 : 96,
          i = (s.t / p) | 0,
          u = s.t % p,
          n = R ? 5 : 4,
          top = at(w.cam + B.h) + 30;
        for (const [j, v] of [
          [i, u],
          [i - 1, u + p],
        ]) {
          if (j < 0 || j >= n || v > p + 40) continue;
          const [l, r] = laneBox(s, s.o[j], 3),
            on = v > p + 12;
          if (!on) {
            x.fillStyle = '#ff3b5c';
            x.globalAlpha = (0.12 + (0.3 * v) / (p + 12)) * glow(v, 0.4);
            x.fillRect(l, headH, r - l, VH);
            x.globalAlpha = 1;
          } else {
            const k = 1 - Math.max(0, v - p - 26) / 14;
            x.globalAlpha = k;
            x.fillStyle = '#ff3b5c';
            x.fillRect(l, top - 30, r - l, VH);
            x.globalAlpha = 1;
          }
        }
      },
    },
    eggs: {
      tip: 'Break the eggs, or it heals',
      last: 360,
      yell: 'Meet our next launches!',
      how: 'It lays eggs on the posts. Break them, or they heal it.',
      go(w, B, b) {
        const l = [];
        let last = -9;
        for (const q of w.posts) {
          if (l.length >= (B.rage ? 4 : 3) || q.top > b.y + 430) break;
          if (q.gone || q.top < b.y + 60 || q.i - last < 1 || ['fake', 'more', 'start'].includes(q.kind))
            continue;
          last = q.i;
          l.push({ q, d: ((pick1(w, q.i) % 60) - 30) / 100 });
        }
        return { l };
      },
      run(w, B, b, s) {
        for (const e of s.l) {
          if (e.no) continue;
          const X = e.q.x + e.q.w * (0.5 + e.d);
          if (e.q.gone || e.q.top < w.line - 10) {
            e.no = 1;
            continue;
          }
          if (near(b, X, e.q.top + 15, 36)) {
            e.no = 1;
            s.n = (s.n || 0) + 1;
            points(w, 40);
            charge(w, 4);
            bolt(w);
            w.ev.push('stomp');
            pop(w, 'Launch cancelled!', X, e.q.top + 34, '#8dffb6');
          }
        }
        if (s.t < 340) return s.l.some((e) => !e.no);
        const n = s.l.filter((e) => !e.no && e.q.top > b.y - 120).length;
        if (n) {
          const cap = B.stage ? B.max * ENDS(B)[B.stage - 1] : B.max;
          B.hp = Math.min(cap, B.hp + B.max * 0.035 * n);
          w.ev.push('kid');
          pop(
            w,
            n + (n > 1 ? ' eggs hatched. It feels better.' : ' egg hatched. It feels better.'),
            W / 2,
            1,
            '#ff8a9d',
            17,
            true,
          );
        }
        return false;
      },
      show(w, B, s, at) {
        for (const e of s.l) {
          if (e.no) continue;
          const j = s.t > 220 && !save.set.calm ? Math.sin(clock * 40) * 2.5 : 0;
          x.drawImage(plusPic('egg'), e.q.x + e.q.w * (0.5 + e.d) - 25 + j, at(e.q.top) - 46, 50, 50);
        }
      },
    },
    /* The Algorithm */
    mirror: {
      tip: 'Do not cross the middle',
      last: 380,
      yell: 'We made a second you!',
      how: 'Your copy mirrors you. Do not meet it in the middle.',
      go: (w, B, b) => ({
        m: W > 400 ? Math.max(150, Math.min(W - 150, b.x + (b.x < W / 2 ? 1 : -1) * 100)) : W / 2,
      }),
      run(w, B, b, s) {
        if (s.t > 130 && Math.abs(b.x - s.m) < 17) hurt(w, 'You met yourself!');
        return s.t < 370;
      },
      show(w, B, s, at) {
        const b = w.birds[0],
          on = s.t > 130;
        x.globalAlpha = on ? 0.5 : 0.25 * glow(s.t);
        x.fillStyle = '#ff3b5c';
        x.fillRect(s.m - 15, headH, 30, VH);
        x.globalAlpha = 1;
        x.strokeStyle = '#fff';
        x.lineWidth = 2.5;
        x.setLineDash([10, 8]);
        x.beginPath();
        x.moveTo(s.m, headH);
        x.lineTo(s.m, VH);
        x.stroke();
        x.setLineDash([]);
        const X = 2 * s.m - b.x,
          Y = at(b.y + 13);
        if (X > -20 && X < W + 20) {
          x.globalAlpha = on ? 0.95 : 0.5;
          x.fillStyle = 'rgba(255,59,92,.4)';
          dot(x, X, Y, 27);
          x.drawImage(plusPic('copy'), X - 24, Y - 24, 48, 48);
          x.globalAlpha = 1;
        }
      },
    },
    thumb: {
      tip: 'Red means: let go',
      last: 300,
      yell: 'Do not move your thumb!',
      how: 'When the eye turns red, let go of the controls.',
      go: () => ({ heat: 0 }),
      run(w, B, b, s, R) {
        const u = s.t % 240,
          on = u > 140 && u < 230;
        if (on && b.steer) {
          if (++s.heat > 13) {
            s.heat = -60;
            hurt(w, 'It felt your thumb!');
          }
        }
        if (u === 141) w.ev.push('clunk');
        return s.t < (R ? 479 : 239);
      },
      show(w, B, s) {
        const u = s.t % 240,
          on = u > 140 && u < 230,
          c = '#ff3b5c';
        x.strokeStyle = c;
        x.globalAlpha = on ? 0.95 : 0.5 * glow(s.t);
        x.lineWidth = on ? 12 : 6;
        x.strokeRect(4, headH + 6, W - 8, VH - headH - 10);
        x.globalAlpha = 1;
      },
    },
    /* The Feed Titan */
    burp: {
      tip: 'Stand in the gap of each ring',
      last: 380,
      yell: 'Burp!',
      how: 'He burps the feed back up. Stand in the gap of each ring.',
      go(w, B, b) {
        const s = { l: [] };
        for (let i = 0; i < (B.rage ? 4 : 3); i++) s.l.push({ t: -i * 92 - 1, a: 0, r: 0 });
        return s;
      },
      run(w, B, b, s, R) {
        const X = B.x,
          Y = w.cam + B.h;
        let on = false;
        s.l.forEach((o, i) => {
          if (++o.t < 0) {
            on = true;
            return;
          }
          if (o.t === 0) {
            const a = Math.atan2(b.x - X, Y - b.y - 13),
              d = (pick1(w, i) % 2 ? 1 : -1) * (0.3 + (pick1(w, i + 9) % 20) / 100);
            o.a = Math.max(-0.75, Math.min(0.75, a + d));
            o.x = X;
            o.y = Y;
            const l = X + Math.sin(o.a) * 270;
            if (l < 30 || l > W - 30) o.a = -o.a * 0.5;
          }
          o.y = Y;
          if (o.t < 70) {
            on = true;
            o.x = X;
            return;
          }
          o.r += 2.2;
          if (o.t === 70) w.ev.push('pop1');
          if (o.r < 620) on = true;
          const d = Math.hypot(b.x - o.x, o.y - b.y - 13);
          if (
            Math.abs(d - o.r) < 13 &&
            Math.abs(Math.atan2(b.x - o.x, o.y - b.y - 13) - o.a) > (R ? 0.33 : 0.38)
          )
            hurt(w, 'Burped on!');
        });
        return on;
      },
      show(w, B, s, at, R) {
        const g = R ? 0.33 : 0.38;
        for (const o of s.l) {
          if (o.t < 1 || o.r > 620) continue;
          const Y = at(o.y),
            q = Math.PI / 2 - o.a;
          if (o.t < 70 + 90) {
            x.globalAlpha = 0.24 * Math.min(1, (160 - o.t) / 40);
            x.fillStyle = '#3ee08f';
            x.beginPath();
            x.moveTo(o.x, Y);
            x.arc(o.x, Y, 620, q - g, q + g);
            x.fill();
            x.globalAlpha = 1;
          }
          if (o.r > 30) {
            for (const [c, z] of [
              ['#3d0716', 19],
              ['#ff3b5c', 12],
            ]) {
              x.strokeStyle = c;
              x.lineWidth = z;
              x.lineCap = 'round';
              x.beginPath();
              x.arc(o.x, Y, o.r, q + g + 0.04, q + Math.PI);
              x.stroke();
              x.beginPath();
              x.arc(o.x, Y, o.r, q - Math.PI, q - g - 0.04);
              x.stroke();
            }
          }
        }
      },
    },
    spit: {
      tip: 'Dodge what he throws up',
      last: 330,
      yell: 'I ate too much!',
      how: 'He throws up pieces of every other feed.',
      go(w, B, b) {
        for (let i = 0; i < (B.rage ? 16 : 12); i++)
          w.drops.push({
            k: 'toss',
            x: B.x,
            y: w.cam + B.h,
            vx: 0,
            vy: 0,
            g: 300,
            e: 'boss',
            p: [0, 1, 2, 3, 5, 6, 7, 8, 9][i % 9],
            vx0: ((pick1(w, i * 3) % 100) / 50 - 1) * (W > 400 ? 250 : 150),
            vy0: 170 + (pick1(w, i * 7) % 120),
            t: -50 - i * 15,
            n: i,
            why: 'Half-eaten post!',
          });
        return {};
      },
      run: (w, B, b, s) => s.t < 330,
      show() {},
    },
    /* The Coin Reaper */
    candles: {
      tip: 'Go to the green candle',
      last: 270,
      yell: 'Pick a candle!',
      how: 'Red candles shoot up from below. Only the green one stays small.',
      go(w, B, b) {
        const s = spanOf(w, b),
          l = laneOf(s, b.x, 4);
        return { ...s, ok: (l + 1 + (pick1(w, 1) % 2)) % 4 };
      },
      run(w, B, b, s, R) {
        const u = s.t - 150;
        if (u === 0) w.ev.push('whoosh');
        if (u > 0 && u < 70 && laneOf(s, b.x, 4) !== s.ok && b.y + 13 - w.cam < Math.min(1, u / 12) * 400)
          hurt(w, 'Bought the top!');
        return s.t < 240;
      },
      show(w, B, s, at) {
        const u = s.t - 150,
          H = 400;
        for (let i = 0; i < 4; i++) {
          const [l, r] = laneBox(s, i, 4),
            g = i === s.ok,
            h = g ? 46 : u > 0 ? H * Math.min(1, u / 12) * Math.min(1, (90 - u) / 20) : 0,
            a = Math.max(l, s.z),
            c = Math.min(r, s.z + s.Z);
          if (u <= 0) {
            x.globalAlpha = glow(s.t) * 0.5;
            x.fillStyle = g ? 'rgba(62,224,143,.5)' : 'rgba(255,73,100,.42)';
            x.fillRect(l, VH - (g ? VH : H), r - l, g ? VH : H);
            x.globalAlpha = 1;
            if (g)
              poly(
                x,
                '#3ee08f',
                (a + c) / 2 - 15,
                VH * 0.5,
                (a + c) / 2 + 15,
                VH * 0.5,
                (a + c) / 2,
                VH * 0.5 + 22,
              );
          }
          if (h > 0) {
            x.fillStyle = g ? '#2fce7f' : '#ff4964';
            x.fillRect(l + 2, VH - h, r - l - 4, h);
            x.fillStyle = g ? '#c9ffe0' : '#ffc2cb';
            x.fillRect((a + c) / 2 - 3, VH - h - 26, 6, 26);
            x.fillRect(l + 6, VH - h + 5, 7, h);
          }
        }
      },
    },
    soul: {
      tip: 'Catch your soul in time',
      last: 400,
      yell: 'Margin call!',
      how: 'He takes your soul. Catch it before the time is up.',
      go(w, B, b) {
        const q = goalPost(w, b, 110, 240) || { x: b.x < W / 2 ? W - 90 : 30, w: 60, top: b.y + 150 };
        return { x: Math.max(30, Math.min(W - 30, q.x + q.w / 2)), y: q.top + 52, q };
      },
      run(w, B, b, s, R) {
        if (s.t < 50) return true;
        s.x += Math.sin(s.t * 0.04) * 0.4;
        if (near(b, s.x, s.y, 40)) {
          points(w, 70);
          charge(w, 5);
          w.ev.push('orb');
          pop(w, 'Got it back!', b.x, b.y + 36, '#8dffb6', 17);
          return false;
        }
        if (b.y > s.y + 90 || s.y < w.line + 30) {
          const q = goalPost(w, b, 60, 240);
          if (q) {
            s.x = Math.max(30, Math.min(W - 30, q.x + q.w / 2));
            s.y = q.top + 52;
          }
        }
        if (s.t > (R ? 340 : 390)) {
          hurt(w, 'Soul liquidated!');
          return false;
        }
        return true;
      },
      show(w, B, s, at, R) {
        const b = w.birds[0],
          u = Math.min(1, s.t / 50),
          X = b.x + (s.x - b.x) * u,
          Y = at(b.y + 13 + (s.y - b.y - 13) * u) + Math.sin(clock * 3) * 4;
        x.strokeStyle = 'rgba(201,255,224,.5)';
        x.lineWidth = 3;
        x.setLineDash([4, 9]);
        x.beginPath();
        x.moveTo(b.x, at(b.y + 13));
        x.lineTo(X, Y);
        x.stroke();
        x.setLineDash([]);
        x.fillStyle = `rgba(141,255,182,${(0.25 * glow(s.t)).toFixed(2)})`;
        dot(x, X, Y, 36);
        x.drawImage(plusPic('soul'), X - 24, Y - 26, 48, 52);
      },
    },
    /* The Padlock Prophet */
    dial: {
      tip: 'Slip past the turning arm',
      last: 430,
      yell: 'Cracking the safe!',
      how: 'The dial of a giant safe turns in front of you. Pass behind its arm.',
      go(w, B, b) {
        const l = b.x > W / 2;
        return {
          x: W > 400 ? Math.max(130, Math.min(W - 130, b.x + (l ? -60 : 60))) : l ? 120 : W - 120,
          y: b.y + 240,
          a: 0,
          v: l ? 1 : -1,
          r: 118,
        };
      },
      run(w, B, b, s, R) {
        if (s.t < 110) return true;
        s.a += s.v * (R ? 0.034 : 0.027);
        for (const o of R ? [0, Math.PI] : [0]) {
          const a = s.a + o,
            dx = b.x - s.x,
            dy = b.y + 13 - s.y,
            m = Math.max(0, Math.min(s.r, dx * Math.cos(a) + dy * Math.sin(a)));
          if (Math.hypot(dx - Math.cos(a) * m, dy - Math.sin(a) * m) < 17) hurt(w, 'Clicked!');
        }
        return s.t < 420 && s.y + s.r > w.line - 10;
      },
      show(w, B, s, at, R) {
        const Y = at(s.y),
          k = Math.min(1, s.t / 40) * Math.min(1, (420 - s.t) / 25);
        x.globalAlpha = k * (s.t < 110 ? 0.55 : 0.92);
        x.drawImage(plusPic('dial'), s.x - s.r - 8, Y - s.r - 8, s.r * 2 + 16, s.r * 2 + 16);
        for (const o of R ? [0, Math.PI] : [0]) {
          const a = -(s.a + o),
            X = s.x + Math.cos(a) * s.r,
            V = Y + Math.sin(a) * s.r;
          x.lineCap = 'round';
          x.strokeStyle = RIM;
          x.lineWidth = 20;
          x.beginPath();
          x.moveTo(s.x, Y);
          x.lineTo(X, V);
          x.stroke();
          x.strokeStyle = s.t < 110 ? '#ff8a9d' : '#ff3b5c';
          x.lineWidth = 12;
          x.stroke();
        }
        x.fillStyle = RIM;
        dot(x, s.x, Y, 19);
        x.fillStyle = '#ffc628';
        dot(x, s.x, Y, 12);
        x.globalAlpha = 1;
      },
    },
    pigeons: {
      tip: 'Go over or under the flock',
      last: 480,
      yell: 'The pigeons know!',
      how: 'His pigeons cross the screen in a flock. Go over or under.',
      go: (w, B, b) => ({ s: b.x < W / 2 ? -1 : 1, y: b.y + 60, n: 0 }),
      run(w, B, b, s, R) {
        if (s.t < 125) {
          if (s.t < 112) s.y += (b.y + 62 - s.y) * 0.1;
          s.x = s.s > 0 ? -40 : W + 40;
          return true;
        }
        s.x += s.s * (W > 400 ? 380 : 215) * DT;
        for (let i = 0; i < 7; i++) {
          const j = Math.abs(i - 3);
          if (near(b, s.x - s.s * j * 32, s.y + (i - 3) * 21 + Math.sin(s.t * 0.09 + i) * 4, 21)) {
            hurt(w, 'Message delivered!');
            break;
          }
        }
        if (s.s * (s.x - (s.s > 0 ? W + 150 : -150)) > 0) {
          if (++s.n > (R ? 2 : 1)) return false;
          Object.assign(s, { t: 40, s: -s.s, y: b.y + 60 });
        }
        return true;
      },
      show(w, B, s, at) {
        const Y = at(s.y);
        if (s.t < 125) {
          x.fillStyle = '#ff3b5c';
          x.globalAlpha = 0.3 * glow(s.t);
          x.beginPath();
          const X = s.s > 0 ? 0 : W;
          x.rect(0, Y - 74, W, 148);
          x.fill();
          x.globalAlpha = 1;
          for (let i = 0; i < 3; i++)
            poly(
              x,
              '#ffc2cb',
              X + s.s * (18 + i * 26),
              Y - 12,
              X + s.s * (36 + i * 26),
              Y,
              X + s.s * (18 + i * 26),
              Y + 12,
            );
          return;
        }
        for (let i = 0; i < 7; i++) {
          const j = Math.abs(i - 3);
          x.save();
          x.translate(s.x - s.s * j * 32, at(s.y + (i - 3) * 21 + Math.sin(s.t * 0.09 + i) * 4));
          x.fillStyle = 'rgba(255,59,92,.42)';
          dot(x, 0, 0, 22);
          x.scale(s.s, 1);
          x.drawImage(plusPic((s.t + i * 5) % 24 < 12 ? 'pigeon' : 'pigeon2'), -23, -21, 46, 42);
          x.restore();
        }
      },
    },
    /* The Agent Swarm */
    sync: {
      tip: 'Stand under the crown',
      last: 290,
      yell: 'Everybody, sync!',
      how: 'Every agent fires straight down, except the one with the crown.',
      go: () => ({}),
      run(w, B, b, s, R) {
        const u = s.t % 150;
        if (u === 120) w.ev.push('whoosh');
        if (u > 120 && u < 142) {
          const h = Math.min(W / 4, 120) * 0.44;
          if (B.decoys.some((d) => Math.abs(d.x - b.x) < h)) hurt(w, 'Synced!');
        }
        return s.t < (R ? 299 : 149);
      },
      show(w, B, s, at) {
        const u = s.t % 150,
          on = u > 120 && u < 142,
          h = Math.min(W / 4, 120) * 0.44,
          y = at(w.cam + B.h) + 30;
        for (const d of B.decoys) {
          if (on) {
            x.fillStyle = '#ff3b5c';
            x.fillRect(d.x - h, y, h * 2, VH);
          } else if (u <= 120) {
            x.globalAlpha = (0.12 + (0.3 * u) / 120) * glow(u, 0.4);
            x.fillStyle = '#ff3b5c';
            x.fillRect(d.x - h, y, h * 2, VH);
            x.globalAlpha = 1;
            x.strokeStyle = '#ffb3bf';
            x.lineWidth = 2;
            x.setLineDash([8, 8]);
            x.strokeRect(d.x - h, y, h * 2, VH);
            x.setLineDash([]);
          }
        }
        if (u <= 120) {
          x.fillStyle = `rgba(62,224,143,${(0.2 * glow(u)).toFixed(2)})`;
          x.fillRect(B.x - h, y, h * 2, VH);
        }
      },
    },
    ticket: {
      tip: 'Land on the green post',
      last: 450,
      yell: 'This one is yours!',
      how: 'A ticket is stuck to you. Land on the green post to delegate it.',
      go: (w, B, b) => ({ q: goalPost(w, b, 60, 260) || null }),
      run(w, B, b, s, R) {
        const q = s.q;
        if (!q || q.gone || q.top < w.line + 20 || b.y > q.top + 230)
          s.q = goalPost(w, b, 60, 240, q) || (q && !q.gone && q.top > w.line ? q : null);
        if (s.q && (b.on === s.q || (s.q.hit >= w.tick - 1 && s.t > 2))) {
          points(w, 70);
          bolt(w);
          bolt(w, -9);
          w.ev.push('orb');
          pop(w, 'Delegated!', b.x, b.y + 36, '#8dffb6', 17);
          return false;
        }
        if (s.t > (R ? 380 : 440)) {
          w.ev.push('pop1');
          hurt(w, 'It was due today!');
          return false;
        }
        return true;
      },
      show(w, B, s, at, R) {
        const b = w.birds[0],
          q = s.q,
          Y = at(b.y) - 58,
          n = Math.ceil(((R ? 380 : 440) - s.t) / 120);
        if (q && !q.gone) {
          const y = at(q.top);
          const m = q.x + q.w / 2,
            v = y - 22 + Math.sin(clock * 7) * 5;
          poly(x, '#3ee08f', m - 13, v - 10, m + 13, v - 10, m, v + 8);
        }
        x.drawImage(plusPic('ticket'), b.x - 28, Y - 20, 56, 40);
        tag('' + Math.max(1, n), b.x, Y + 1, 19, n < 2 ? '#ff2d50' : '#3a1230');
      },
    },
    /* The Vibe Coder */
    popup: {
      tip: 'Keep away from the error windows',
      last: 330,
      yell: 'Just an error or two!',
      how: 'Error windows open where you are, and stay for a while.',
      go: () => ({ l: [] }),
      run(w, B, b, s, R) {
        if (s.t % (R ? 42 : 55) === 1 && s.l.length < (R ? 5 : 4))
          s.l.push({
            x: Math.max(58, Math.min(W - 58, b.x + b.vx * 0.3)),
            y: b.y + 45 + (s.l.length % 2) * 50,
            t: 0,
            n: s.l.length,
          });
        let on = s.t < 200;
        for (const o of s.l) {
          if (++o.t > 290) continue;
          on = true;
          if (o.t === 80) w.ev.push('clunk');
          if (o.t > 80 && Math.abs(b.x - o.x) < 62 && Math.abs(b.y + 13 - o.y) < 41) hurt(w, 'Error on you!');
        }
        return on;
      },
      show(w, B, s, at) {
        for (const o of s.l) {
          if (o.t > 290) continue;
          const y = at(o.y);
          if (o.t <= 80) {
            x.fillStyle = `rgba(255,59,92,${(0.3 * glow(o.t, 0.4)).toFixed(2)})`;
            x.fillRect(o.x - 54, y - 35, 108, 70);
            x.strokeStyle = '#ff3b5c';
            x.lineWidth = 3;
            x.setLineDash([7, 6]);
            x.strokeRect(o.x - 54, y - 35, 108, 70);
            x.setLineDash([]);
          } else {
            const k = Math.min(1, (o.t - 80) / 7) * Math.min(1, (290 - o.t) / 10);
            x.save();
            x.translate(o.x, y);
            x.scale(k, k);
            x.fillStyle = '#ff3b5c';
            box(x, -58, -39, 116, 78, 10);
            x.strokeStyle = '#fff';
            x.lineWidth = 7;
            x.lineCap = 'round';
            trail(x, -13, -13, 13, 13);
            trail(x, 13, -13, -13, 13);
            x.restore();
          }
        }
      },
    },
    conflict: {
      tip: 'Stay on the half that says Keep',
      last: 560,
      yell: 'Merge conflict!',
      how: 'One half of the screen gets deleted, then the other. Stay on the half marked Keep.',
      go: (w, B, b) => ({
        m: W > 400 ? Math.max(120, Math.min(W - 120, b.x)) : W / 2,
        c: b.x < W / 2 ? 1 : -1,
      }),
      run(w, B, b, s, R) {
        const p = R ? 122 : 140,
          i = (s.t / p) | 0,
          u = s.t % p;
        if (i >= (R ? 4 : 3)) return false;
        const c = s.c * (i % 2 ? -1 : 1);
        if (u === p - 26) w.ev.push('clunk');
        if (u > p - 26 && u < p - 6 && (b.x - s.m) * c < -9) hurt(w, 'Deleted!');
        return true;
      },
      show(w, B, s, at, R) {
        const p = R ? 122 : 140,
          i = (s.t / p) | 0,
          u = s.t % p,
          c = s.c * (i % 2 ? -1 : 1),
          on = u > p - 26 && u < p - 6,
          l = c > 0 ? 0 : s.m,
          r = c > 0 ? s.m : W;
        x.fillStyle = on
          ? 'rgba(255,45,80,.62)'
          : `rgba(255,59,92,${(0.12 + ((0.26 * u) / p) * glow(u, 0.4)).toFixed(2)})`;
        x.fillRect(l, headH, r - l, VH);
        x.fillStyle = 'rgba(62,224,143,.22)';
        x.fillRect(c > 0 ? s.m : 0, headH, c > 0 ? W - s.m : s.m, VH);
        x.fillStyle = '#fff';
        x.fillRect(s.m - 2, headH, 4, VH);
      },
    },
    /* The Thought Leader */
    clap: {
      tip: 'Be higher or lower than the hands',
      last: 400,
      yell: 'Clap for yourself!',
      how: 'Two giant hands clap at your height. Be higher or lower.',
      go: (w, B, b) => ({ y: b.y }),
      run(w, B, b, s, R) {
        const p = 125,
          u = s.t % p;
        if (u < 66) s.y += (b.y + 13 - s.y) * 0.2;
        if (u === 108) w.ev.push('slam2');
        if (u >= 107 && u < 114 && Math.abs(b.y + 13 - s.y) < 41) hurt(w, 'Applauded!');
        return s.t < (R ? 3 : 2) * p - 1;
      },
      show(w, B, s, at) {
        const u = s.t % 125,
          Y = at(s.y),
          lock = u >= 66,
          c = lock ? Math.min(1, Math.max(0, u - 96) / 12) : 0,
          o = u > 114 ? Math.max(0, 1 - (u - 114) / 11) : 1,
          k = Math.min(W, 520) / 2,
          b = w.birds[0],
          m = Math.max(Math.min(k, W / 2), Math.min(W - Math.min(k, W / 2), b.x));
        s.m = lock && s.m !== undefined ? s.m : m;
        x.fillStyle = '#ff3b5c';
        x.globalAlpha = (lock ? 0.4 : 0.2) * glow(u, 0.5) * o;
        x.fillRect(0, Y - 41, W, 82);
        x.globalAlpha = o;
        for (const d of [-1, 1]) {
          const X = s.m + d * (28 + (k - 34) * (1 - c));
          x.save();
          x.translate(X, Y);
          x.scale(-d, 1);
          x.drawImage(plusPic('hand'), -46, -50, 92, 100);
          x.restore();
        }
        x.globalAlpha = 1;
      },
    },
    carousel: {
      tip: 'Stay in the middle',
      last: 450,
      yell: 'Swipe for more!',
      how: 'Ten slides circle around you. Stay in the middle, or slip through.',
      go: (w, B, b) => ({ x: b.x, y: b.y + 50, a: 0 }),
      run(w, B, b, s, R) {
        s.x += Math.max(-1.2, Math.min(1.2, (b.x - s.x) * 0.03));
        s.y += (b.y + 50 - s.y) * 0.035;
        s.a += s.t < 110 ? 0.012 : R ? 0.026 : 0.021;
        if (s.t > 110)
          for (let i = 0; i < (R ? 5 : 4); i++) {
            const a = s.a + (i * TAU) / (R ? 5 : 4);
            if (
              Math.abs(b.x - s.x - Math.cos(a) * 138) < 33 &&
              Math.abs(b.y + 13 - s.y - Math.sin(a) * 158) < 28
            )
              hurt(w, 'Slide 7 of 10!');
          }
        return s.t < 440;
      },
      show(w, B, s, at, R) {
        const n = R ? 5 : 4;
        x.strokeStyle = 'rgba(255,138,157,.5)';
        x.lineWidth = 3;
        x.setLineDash([8, 9]);
        x.beginPath();
        x.ellipse(s.x, at(s.y), 138, 158, 0, 0, TAU);
        x.stroke();
        x.setLineDash([]);
        x.globalAlpha = (s.t < 110 ? 0.4 * glow(s.t) : 1) * Math.min(1, (440 - s.t) / 20);
        for (let i = 0; i < n; i++) {
          const a = s.a + (i * TAU) / n;
          x.fillStyle = '#ff3b5c';
          box(x, s.x + Math.cos(a) * 138 - 31, at(s.y + Math.sin(a) * 158) - 24, 62, 48, 9);
        }
        x.globalAlpha = 1;
      },
    },
    /* The Lag King */
    icicles: {
      last: 280,
      yell: 'Freeze frame!',
      how: 'Icicles drop on the dotted lines.',
      go(w, B, b, R) {
        const n = R ? 7 : 5,
          s = spanOf(w, b),
          l = [b.x];
        for (let i = 1; i < 30 && l.length < n; i++) {
          const X = s.z + 24 + (pick1(w, i * 5) % ((s.Z - 48) | 0));
          if (l.every((v) => Math.abs(v - X) > 42)) l.push(X);
        }
        l.forEach((X, i) => w.drops.push({ k: 'ice', x: X, y: 0, t: -i * 17, n: i }));
        return {};
      },
      run: (w, B, b, s) => s.t < 280,
      show() {},
    },
    pools: {
      last: 330,
      yell: 'Packet loss!',
      how: 'Frozen puddles spread over the posts ahead. Go around them.',
      go(w, B, b) {
        const l = [];
        let last = -9;
        for (const q of w.posts) {
          if (l.length >= (B.rage ? 3 : 2) || q.top > b.y + 460) break;
          if (q.gone || q.top < b.y + 100 || q.i - last < 2 || q.kind === 'more') continue;
          last = q.i;
          l.push({ x: q.x + q.w * (pick1(w, q.i) % 2 ? 0.25 : 0.75), y: q.top + 12 });
        }
        return { l };
      },
      run(w, B, b, s) {
        const r = 20 + Math.min(1, s.t / 210) * (B.rage ? 62 : 54);
        s.r = r;
        if (s.t > 100 && s.t < 320)
          for (const o of s.l)
            if (Math.hypot(b.x - o.x, (b.y + 13 - o.y) * 1.7) < r - 4) hurt(w, 'You froze up!');
        return s.t < 330;
      },
      show(w, B, s, at) {
        const k = Math.min(1, (330 - s.t) / 25) * (s.t < 100 ? 0.6 * glow(s.t) : 1);
        for (const o of s.l) {
          const Y = at(o.y),
            r = s.r || 20;
          x.globalAlpha = k;
          x.fillStyle = s.t < 100 ? 'rgba(255,59,92,.5)' : '#ff3b5c';
          x.beginPath();
          x.ellipse(o.x, Y, r, r * 0.6, 0, 0, TAU);
          x.fill();
          x.globalAlpha = 1;
        }
      },
    },
    cursor: {
      tip: 'Get off the red line',
      last: 400,
      yell: 'My cursor hungers!',
      how: 'A frozen cursor takes aim, then stabs along its line.',
      go: () => ({ a: 0, u: 0 }),
      run(w, B, b, s, R) {
        const p = R ? 118 : 135,
          u = s.t % p,
          n = R ? 4 : 3;
        if (s.t >= n * p) return false;
        if (u < 72) {
          s.x = B.x;
          s.y = w.cam + B.h - 20;
          s.a = Math.atan2(b.y + 13 - s.y, b.x + b.vx * 0.12 - s.x);
          s.d = 0;
        } else if (u >= 98) {
          if (u === 98) w.ev.push('whoosh');
          s.d += 19;
          const X = s.x + Math.cos(s.a) * s.d,
            Y = s.y + Math.sin(s.a) * s.d;
          if (near(b, X, Y, 26)) hurt(w, 'Clicked on!');
        }
        return true;
      },
      show(w, B, s, at, R) {
        if (s.x === undefined) return;
        const u = s.t % (R ? 118 : 135),
          Y = at(s.y),
          a = -s.a,
          L = 900;
        x.lineCap = 'round';
        if (u < 98) {
          x.globalAlpha = u < 72 ? 0.35 : 0.8 * glow(u, 0.8);
          x.strokeStyle = u < 72 ? '#ff8a9d' : '#ff3b5c';
          x.lineWidth = u < 72 ? 4 : 26;
          x.beginPath();
          x.moveTo(s.x, Y);
          x.lineTo(s.x + Math.cos(a) * L, Y + Math.sin(a) * L);
          x.stroke();
          x.globalAlpha = 1;
        }
        const d = u < 72 ? 46 : u < 98 ? 46 - (u - 72) * 0.7 : s.d;
        x.save();
        x.translate(s.x + Math.cos(a) * d, Y + Math.sin(a) * d);
        x.rotate(a + Math.PI / 2 + 0.35);
        x.drawImage(plusPic('cursor'), -30, -34, 60, 72);
        x.restore();
      },
    },
    whiteout: {
      tip: 'Watch for snowballs in the fog',
      last: 480,
      yell: 'Connection lost!',
      how: 'A whiteout hides everything but you, and snowballs come from the side.',
      go(w, B, b, R) {
        for (let i = 0; i < (R ? 9 : 7); i++) {
          const d = pick1(w, i) % 2 ? 1 : -1,
            X = W > 400 ? b.x - d * 330 : d > 0 ? -20 : W + 20;
          w.drops.push({
            k: 'toss',
            e: 'cam',
            x: X,
            x0: X,
            hy: 330 + (pick1(w, i * 3) % 150),
            vx0: d * (W > 400 ? 190 : 125),
            vy0: -95,
            g: 0,
            p: 'snow',
            t: -110 - i * 38,
            n: i,
            why: 'Snowed under!',
          });
        }
        return {};
      },
      run: (w, B, b, s) => s.t < 480,
      show(w, B, s, at) {
        const b = w.birds[0],
          k = Math.min(1, s.t / 70) * Math.min(1, (480 - s.t) / 50),
          r = 125 + (1 - k) * 400;
        const X = b.x - r,
          Y = at(b.y + 13) - r,
          d = r * 2;
        x.globalAlpha = 0.9 * k;
        x.drawImage(plusPic('fog'), X, Y, d, d);
        x.fillStyle = '#08041c';
        if (Y > headH) x.fillRect(0, headH, W, Y - headH);
        x.fillRect(0, Y + d, W, Math.max(0, VH - Y - d));
        const y = Math.max(headH, Y),
          h = Math.min(VH, Y + d) - y;
        if (X > 0) x.fillRect(0, y, X, h);
        if (X + d < W) x.fillRect(X + d, y, W - X - d, h);
        x.globalAlpha = 1;
      },
    },
    /* The Take Twins */
    orbs: {
      last: 400,
      yell: 'Hot takes! Cold takes!',
      how: 'Catch the takes of your own colour. The other kind hurts. Land on a post to change colour.',
      go(w, B, b, R) {
        const s = spanOf(w, b),
          n = R ? 15 : 11;
        for (let i = 0; i < n; i++) {
          const X = s.z + 26 + (pick1(w, i * 11) % ((s.Z - 52) | 0));
          w.drops.push({ k: 'take', x: X, x0: X, c: (i + pick1(w, 2)) % 2, y: 0, t: -60 - i * 22, n: i });
        }
        return {};
      },
      run: (w, B, b, s) => s.t < 400,
      show() {},
    },
    vortex: {
      last: 290,
      yell: 'Pick a side!',
      how: 'Wear the colour on the banner before the time is up.',
      go: (w, B) => ({ c: 1 - (B.tint ?? 0) }),
      run(w, B, b, s, R) {
        const T = 250;
        if (s.t < T) return true;
        w.ev.push('pop1');
        if (B.tint !== s.c) hurt(w, s.c ? 'Not bullish enough!' : 'Not worried enough!');
        else {
          points(w, 60);
          bolt(w);
          pop(w, 'Agreed!', b.x, b.y + 36, '#8dffb6', 17);
        }
        if (R && !s.n) {
          s.n = 1;
          s.t = 20;
          s.c = 1 - s.c;
          return true;
        }
        return false;
      },
      show(w, B, s) {
        const c = s.c;
        x.globalAlpha = (0.06 + (0.16 * s.t) / 250) * glow(s.t);
        x.fillStyle = TONE[c][0];
        x.fillRect(0, headH, W, VH);
        x.globalAlpha = 1;
        x.strokeStyle = TONE[c][1];
        x.lineWidth = 8;
        x.strokeRect(4, headH + 5, W - 8, VH - headH - 9);
      },
    },
    pact: {
      tip: 'Hit the shield three times',
      last: 380,
      yell: 'Twin pact!',
      how: 'One twin heals behind a shield. Three hits break it.',
      go: (w, B) => ({ n: 3, c: pick1(w, 1) % 2 }),
      run(w, B, b, s) {
        if (s.n <= 0) return false;
        if (s.t < 370) return true;
        const cap = B.stage ? B.max * ENDS(B)[B.stage - 1] : B.max;
        B.hp = Math.min(cap, B.hp + B.max * 0.09);
        w.ev.push('kid');
        pop(w, 'They healed!', W / 2, 1, '#ff8a9d', 18, true);
        return false;
      },
      show(w, B, s, at) {
        const X = s.c ? B.twin.x : B.x,
          Y = at(w.cam + B.h);
        x.strokeStyle = RIM;
        x.lineWidth = 10;
        x.beginPath();
        x.arc(X, Y, 46, 0, TAU);
        x.stroke();
        for (let i = 0; i < 3; i++) {
          x.strokeStyle = i < s.n ? TONE[s.c][1] : 'rgba(255,255,255,.2)';
          x.lineWidth = 6;
          x.beginPath();
          x.arc(X, Y, 46, (i * TAU) / 3 - 1.5, ((i + 0.9) * TAU) / 3 - 1.5);
          x.stroke();
        }
        x.fillStyle = `rgba(141,255,182,${(0.24 * glow(s.t)).toFixed(2)})`;
        dot(x, X, Y, 44);
      },
    },
    curtain: {
      tip: 'Match the colour of each wall',
      last: 480,
      yell: 'Two sides to every story!',
      how: 'Two walls of light cross the screen. Pass each one in its own colour.',
      go: (w, B, b) => ({ c: pick1(w, 1) % 2, d: b.x < W / 2 ? -1 : 1 }),
      run(w, B, b, s, R) {
        let on = false;
        const v = W > 400 ? 430 : 190;
        for (let i = 0; i < (R ? 3 : 2); i++) {
          const u = s.t - 130 - i * (R ? 165 : 185),
            d = s.d * (i % 2 ? -1 : 1),
            X = d > 0 ? u * v * DT - 10 : W + 10 - u * v * DT;
          if (X < -20 || X > W + 20) {
            if (u < 0) on = true;
            continue;
          }
          on = true;
          if (u >= 0 && Math.abs(X - b.x) < 9 && B.tint !== (s.c + i) % 2 && b.hurt <= 0)
            hurt(w, 'Wrong side!');
        }
        return on;
      },
      show(w, B, s, at, R) {
        const v = W > 400 ? 430 : 190;
        for (let i = 0; i < (R ? 3 : 2); i++) {
          const u = s.t - 130 - i * (R ? 165 : 185),
            d = s.d * (i % 2 ? -1 : 1),
            c = (s.c + i) % 2,
            X = d > 0 ? u * v * DT - 10 : W + 10 - u * v * DT;
          if (u < -130 || X < -30 || X > W + 30) continue;
          if (u < 0) {
            const e = d > 0 ? 0 : W;
            x.globalAlpha = 0.6 * glow(s.t);
            x.fillStyle = TONE[c][0];
            x.fillRect(d > 0 ? 0 : W - 34, headH, 34, VH);
            x.globalAlpha = 1;
            for (let j = 0; j < 4; j++)
              poly(
                x,
                TONE[c][1],
                e + d * 8,
                150 + j * 110,
                e + d * 26,
                162 + j * 110,
                e + d * 8,
                174 + j * 110,
              );
            continue;
          }
          x.globalAlpha = 0.35;
          x.fillStyle = TONE[c][0];
          x.fillRect(X - (d > 0 ? 70 : 0), headH, 70, VH);
          x.globalAlpha = 1;
          x.fillStyle = RIM;
          x.fillRect(X - 9, headH, 18, VH);
          x.fillStyle = TONE[c][1];
          x.fillRect(X - 6, headH, 12, VH);
          x.fillStyle = c ? '#fff' : '#2a1152';
          x.fillRect(X - 2, headH, 4, VH);
        }
      },
    },
    /* The Burnout Lord */
    hammer: {
      last: 360,
      yell: 'By Friday!',
      how: 'His hammer follows you, then falls. Step aside.',
      go: (w, B, b) => ({ x: b.x }),
      run(w, B, b, s, R) {
        const p = R ? 145 : 165,
          u = s.t % p,
          h = W > 400 ? 95 : 72,
          L = p - 68;
        if (u < L) s.x += (b.x - s.x) * 0.09;
        if (u === p - 22) w.ev.push('slam2');
        if (u >= p - 22 && u < p - 10 && Math.abs(b.x - s.x) < h) hurt(w, 'Deadline!');
        return s.t < (R ? 3 : 2) * p - 1;
      },
      show(w, B, s, at, R) {
        const p = R ? 145 : 165,
          u = s.t % p,
          h = W > 400 ? 95 : 72,
          L = p - 68,
          f = Math.max(0, Math.min(1, (u - (p - 34)) / 12)),
          o = u > p - 10 ? (p - u) / 10 : 1,
          lock = u >= L;
        x.globalAlpha = o * (lock ? 0.5 : 0.26) * glow(u, 0.4);
        x.fillStyle = '#ff3b5c';
        x.fillRect(s.x - h, headH, h * 2, VH);
        x.globalAlpha = o;
        x.strokeStyle = '#ff3b5c';
        x.lineWidth = 3;
        x.setLineDash([12, 8]);
        x.strokeRect(s.x - h, headH, h * 2, VH);
        x.setLineDash([]);
        const Y = headH + 76 + f * (VH - headH - 190);
        x.drawImage(plusPic('hammer'), s.x - h, Y - h * 0.85, h * 2, h * 1.7);
        x.globalAlpha = 1;
      },
    },
    embers: {
      last: 330,
      yell: 'Urgent! Urgent!',
      how: 'Burning emails jump out of the slime and fall back down.',
      go(w, B, b, R) {
        const s = spanOf(w, b);
        for (let i = 0; i < (R ? 12 : 8); i++) {
          const X = s.z + 24 + (pick1(w, i * 13) % ((s.Z - 48) | 0));
          w.drops.push({
            k: 'toss',
            e: 'low',
            x: X,
            x0: X,
            vx0: (pick1(w, i) % 60) - 30,
            vy0: 560 + (pick1(w, i * 5) % 190),
            g: 640,
            p: 'mail',
            t: -70 - i * 22,
            n: i,
            why: 'Marked urgent!',
          });
        }
        return {};
      },
      run: (w, B, b, s) => s.t < 330,
      show() {},
    },
    hotfloor: {
      tip: 'Never land on a post twice',
      last: 480,
      yell: 'Everything is on fire!',
      how: 'Every post you touch starts to burn. Never land on the same one twice.',
      go: () => ({}),
      run(w, B, b, s, R) {
        const q = w.stood,
          fresh = q && q.hit !== s.h;
        if (q) s.h = q.hit;
        if (s.t < 90) return true;
        s.t0 ??= w.tick;
        if (q && !q.gone && (fresh || b.on === q)) {
          if (!q.hot || q.hot < s.t0) q.hot = w.tick;
          else if (fresh ? w.tick - q.hot > 20 : w.tick - q.hot > 130) {
            if (hurt(w, 'Burned out!')) q.hot = w.tick;
          }
        }
        return s.t < 470;
      },
      show() {},
    },
    pillars: {
      tip: 'Walk along in a gap',
      last: 410,
      yell: 'Walk with me!',
      how: 'Pillars of fire march across the screen. Walk along in a gap.',
      go: (w, B, b) => ({ d: b.x < W / 2 ? 1 : -1, g: W > 400 ? 215 : 200, o: 0 }),
      run(w, B, b, s, R) {
        if (s.t === 1) s.o = b.x + s.g / 2;
        if (s.t > 110) s.o += s.d * (R ? 46 : 36) * DT;
        if (s.t > 125 && s.t < 400) {
          const u = (((b.x - s.o) % s.g) + s.g) % s.g;
          if (Math.min(u, s.g - u) < 19) hurt(w, 'Meeting ran over!');
        }
        return s.t < 410;
      },
      show(w, B, s, at) {
        const on = s.t > 125,
          k = Math.min(1, (410 - s.t) / 20);
        for (let X = (((s.o % s.g) + s.g) % s.g) - s.g; X < W + 30; X += s.g) {
          if (!on) {
            x.globalAlpha = 0.5 * glow(s.t);
            x.fillStyle = '#ff3b5c';
            x.fillRect(X - 14, headH, 28, VH);
            x.globalAlpha = 1;
            poly(
              x,
              '#ffc2cb',
              X + s.d * 20,
              VH * 0.5 - 10,
              X + s.d * 38,
              VH * 0.5,
              X + s.d * 20,
              VH * 0.5 + 10,
            );
          } else {
            x.globalAlpha = k;
            x.fillStyle = '#ff3b5c';
            x.fillRect(X - 15, headH, 30, VH);
            x.globalAlpha = 1;
          }
        }
      },
    },
    /* The Old Prompt */
    tendrils: {
      last: 340,
      yell: 'Reach for the user!',
      how: 'Cables shoot out of the sides at your height. Get to the other side.',
      go(w, B, b) {
        return { l: [], d: b.x < W / 2 ? -1 : 1 };
      },
      run(w, B, b, s, R) {
        const n = R ? 4 : 3,
          p = R ? 68 : 80;
        if (s.t % p === 1 && s.l.length < n)
          s.l.push({ d: s.d * (s.l.length % 2 ? -1 : 1), y: b.y + 13, t: 0 });
        let on = s.l.length < n;
        const L = W > 400 ? W * 0.5 : W * 0.6;
        for (const o of s.l) {
          if (++o.t > 165) continue;
          on = true;
          if (o.t < 50) o.y += (b.y + 13 - o.y) * 0.15;
          if (o.t === 95) w.ev.push('whoosh');
          const e = Math.min(1, (o.t - 95) / 12) * L;
          if (o.t > 95 && o.t < 150 && Math.abs(b.y + 13 - o.y) < 27 && (o.d < 0 ? b.x < e : b.x > W - e))
            hurt(w, 'It reached you!');
        }
        return on;
      },
      show(w, B, s, at) {
        const L = W > 400 ? W * 0.5 : W * 0.6;
        for (const o of s.l) {
          if (o.t > 165) continue;
          const Y = at(o.y),
            X = o.d < 0 ? 0 : W;
          if (o.t < 95) {
            x.globalAlpha = 0.42 * glow(o.t, 0.4);
            x.fillStyle = '#ff3b5c';
            x.fillRect(o.d < 0 ? 0 : W - L, Y - 24, L, 48);
            x.globalAlpha = 1;
            continue;
          }
          const e = Math.min(1, (o.t - 95) / 12) * Math.min(1, (165 - o.t) / 14) * L,
            t = save.set.calm ? 0 : clock * 7;
          x.lineCap = 'round';
          for (const [c, z] of [
            ['#3d0716', 42],
            ['#ff3b5c', 34],
          ]) {
            x.strokeStyle = c;
            x.lineWidth = z;
            x.beginPath();
            for (let i = 0; i <= 12; i++)
              x.lineTo(X - (o.d * e * i) / 12, Y + (Math.sin(i * 0.9 + t) * 7 * i) / 12);
            x.stroke();
          }
        }
      },
    },
    orders: {
      last: 300,
      yell: 'Follow my instructions.',
      how: 'Do what it says. If it says to ignore that, do the opposite.',
      go(w, B, b) {
        return {
          m: W > 400 ? Math.max(130, Math.min(W - 130, b.x)) : W / 2,
          d: pick1(w, 1) % 2 ? 1 : -1,
          no: pick1(w, 2) % 2,
        };
      },
      run(w, B, b, s, R) {
        const T = R ? 200 : 230;
        if (s.t < T) return true;
        const c = s.no ? -s.d : s.d;
        if ((b.x - s.m) * c < -4) hurt(w, s.no ? 'You obeyed!' : 'You disobeyed!');
        else {
          points(w, 60);
          bolt(w);
          pop(w, s.no ? 'Ignored!' : 'Good user.', b.x, b.y + 36, '#8dffb6', 17);
        }
        w.ev.push('clunk');
        if (R && !s.n) {
          s.n = 1;
          s.t = 0;
          s.no = 1 - s.no;
          s.d = pick1(w, 5) % 2 ? 1 : -1;
          return true;
        }
        return false;
      },
      show(w, B, s, at, R) {
        x.strokeStyle = 'rgba(255,255,255,.7)';
        x.lineWidth = 3;
        x.setLineDash([9, 9]);
        x.beginPath();
        x.moveTo(s.m, headH);
        x.lineTo(s.m, VH);
        x.stroke();
        x.setLineDash([]);
      },
    },
    context: {
      tip: 'Stay inside the window',
      last: 490,
      yell: 'Context is running out!',
      how: 'Everything outside the context window is forgotten. Stay inside.',
      go: (w, B, b) => ({ x: b.x, y: b.y + 30, heat: 0 }),
      run(w, B, b, s, R) {
        const h = W > 400 ? 125 : R ? 88 : 98,
          v = R ? 150 : 165,
          k = Math.min(1, s.t / 120);
        s.h = h + (1 - k) * W;
        s.v = v + (1 - k) * 400;
        s.y += (b.y + 30 - s.y) * 0.04;
        if (s.t > 120) {
          const to = Math.max(
            h,
            Math.min(
              W - h,
              (W > 400 ? b.x * 0.5 + s.x * 0.5 : W / 2) + Math.sin(s.t * 0.021) * (W / 2 - h + 30),
            ),
          );
          s.x += Math.max(-0.75, Math.min(0.75, to - s.x));
        } else s.x += (Math.max(h, Math.min(W - h, s.x)) - s.x) * 0.05;
        if (s.t > 120 && s.t < 470 && (Math.abs(b.x - s.x) > s.h || Math.abs(b.y + 13 - s.y) > s.v)) {
          if (++s.heat > 22) {
            s.heat = 0;
            hurt(w, 'Forgotten!');
          }
        } else s.heat = Math.max(0, s.heat - 1);
        return s.t < 490;
      },
      show(w, B, s, at) {
        if (!s.h) return;
        const k = Math.min(1, s.t / 120) * Math.min(1, (490 - s.t) / 20),
          y = at(s.y);
        x.fillStyle = `rgba(122,15,44,${(0.6 * k).toFixed(2)})`;
        x.beginPath();
        x.rect(0, headH, W, VH);
        x.roundRect(s.x - s.h, y - s.v, s.h * 2, s.v * 2, 18);
        x.fill('evenodd');
        x.strokeStyle = s.heat > 4 ? '#ff4964' : '#3ee08f';
        x.lineWidth = 4;
        x.beginPath();
        x.roundRect(s.x - s.h, y - s.v, s.h * 2, s.v * 2, 18);
        x.stroke();
      },
    },
    eyes: {
      tip: 'Get off the red lines',
      last: 430,
      yell: 'It sees every token!',
      how: 'Eyes gather around you. Each one fires along its red line.',
      go: (w, B) => ({
        l: Array.from({ length: B.rage ? 6 : 4 }, (_, i) => ({ a: (pick1(w, i) % 628) / 100 })),
      }),
      run(w, B, b, s, R) {
        const p = R ? 46 : 58;
        let on = false;
        s.l.forEach((o, i) => {
          const F = 130 + i * p,
            u = s.t - F;
          if (u > 25) return;
          on = true;
          if (u < -38) {
            const a = o.a + s.t * 0.008;
            o.x = b.x + Math.cos(a) * 118;
            o.y = b.y + 13 + Math.sin(a) * 118;
            o.d = Math.atan2(b.y + 13 + b.vy * 0.05 - o.y, b.x + b.vx * 0.1 - o.x);
          }
          if (u === 0) w.ev.push('shoot');
          if (
            u >= 0 &&
            u < 12 &&
            offLine(b, o.x, o.y, o.d) < 14 &&
            (b.x - o.x) * Math.cos(o.d) + (b.y + 13 - o.y) * Math.sin(o.d) > 0
          )
            hurt(w, 'Read you!');
        });
        return on;
      },
      show(w, B, s, at, R) {
        const p = R ? 46 : 58,
          b = w.birds[0];
        s.l.forEach((o, i) => {
          const u = s.t - 130 - i * p;
          if (u > 25 || o.x === undefined) return;
          const Y = at(o.y),
            k = Math.min(1, s.t / 40) * (u > 12 ? (25 - u) / 13 : 1),
            a = -o.d;
          x.globalAlpha = k;
          if (u >= -38) {
            x.lineCap = 'round';
            x.strokeStyle = '#ff3b5c';
            x.lineWidth = u < 0 ? 4 + glow(u, 0.8) * 3 : 22;
            x.beginPath();
            x.moveTo(o.x, Y);
            x.lineTo(o.x + Math.cos(a) * 700, Y + Math.sin(a) * 700);
            x.stroke();
          }
          x.fillStyle = RIM;
          dot(x, o.x, Y, 19);
          x.fillStyle = '#eafff6';
          dot(x, o.x, Y, 15.5);
          x.fillStyle = u >= -38 ? '#ff2d50' : '#ff8a9d';
          const d = Math.atan2(at(b.y + 13) - Y, b.x - o.x);
          dot(x, o.x + Math.cos(d) * 5, Y + Math.sin(d) * 5, 8);
          x.fillStyle = '#14051f';
          dot(x, o.x + Math.cos(d) * 6, Y + Math.sin(d) * 6, 4);
          x.globalAlpha = 1;
        });
      },
    },
  };
  const TONE = [
    ['#5a2bb8', '#c9a6ff'],
    ['#ffb52e', '#ffe58a'],
  ]; /* doom, boom */
  for (const k in MOVES) {
    const m = MOVES[k];
    LASTS[k] = m.last;
    YELLS[k] = m.yell;
    ATTACKS[k] = (w, B, b) => {
      const s = m.go(w, B, b, B.rage ? 1 : 0);
      s.t = 0;
      B.m[k] = s;
      w.ev.push('warn');
    };
  }
  /* the moves of a boss on this difficulty, in the order it uses them */
  const movesOf = (k, d) => {
    const [a, ...l] = PLANS[k],
      [h, m] = PLUS[k];
    return d > 1 ? [a, h, l[0], m, ...l.slice(1)] : d ? [a, h, ...l] : PLANS[k];
  };
  function plusStep(w, B, b) {
    for (const k in B.m) {
      const s = B.m[k];
      s.t++;
      if (MOVES[k].run(w, B, b, s, B.rage ? 1 : 0) === false || !B.m[k]) delete B.m[k];
    }
  }
  /* what flies through the air in the newer moves */
  function plusHaz(w, b, s) {
    if (s.k === 'ice') {
      if (s.t < 115) {
        s.y = w.cam + FULL + 20;
        return true;
      }
      if (s.t === 115) w.ev.push('drop');
      s.y -= 780 * DT;
      if (Math.abs(b.x - s.x) < 21 && Math.abs(b.y + 13 - s.y) < 34) {
        hurt(w, 'Frozen!');
        return false;
      }
      return s.y > w.line - 30;
    }
    if (s.k === 'take') {
      if (s.t === 0) s.y = w.cam + FULL + 20;
      s.y -= (w.boss?.rage ? 150 : 125) * DT;
      s.x = s.x0 + Math.sin(s.t * 0.04 + s.n) * 22;
      if (near(b, s.x, s.y, 31)) {
        const B = w.boss;
        if (B && B.tint === s.c) {
          points(w, 20);
          charge(w, 2);
          B.caught = (B.caught || 0) + 1;
          w.ev.push('orb');
          if (B.caught % 3 === 0) {
            bolt(w);
            pop(w, '3 takes: a free hit!', b.x, b.y + 36, TONE[s.c][1], 16);
          }
        } else hurt(w, s.c ? 'Too bullish!' : 'Too gloomy!');
        return false;
      }
      return s.y > w.line - 20;
    }
    /* toss: thrown in an arc, from the boss, from below or from the side */
    if (s.t === 0) {
      s.vx = s.vx0;
      s.vy = s.vy0;
      if (s.e === 'boss') {
        s.x = w.boss?.x ?? W / 2;
        s.y = w.cam + BOSSY;
      } else s.y = w.cam + (s.e === 'low' ? -10 : s.hy);
    }
    s.vy -= s.g * DT;
    s.x += s.vx * DT;
    s.y += s.vy * DT;
    if (near(b, s.x, s.y, 27)) {
      hurt(w, s.why);
      return false;
    }
    return s.y > w.cam - 60 && s.t < 700 && s.x > -60 && s.x < W + 60;
  }
  /* The Take Twins: every row has one gloomy post and one cheerful one. The last one you landed on is your colour */
  function toneUp(w, B, q, add) {
    const l = FEEDS[11].say[tierOf(B)],
      line = (c) => {
        const m = l.filter((_, i) => i % 2 === c);
        return m[B.said[11 + c]++ % m.length];
      },
      row = w.posts.filter((o) => o.i === q.i && o.kind !== 'more'),
      flip = hash2(w.seed + q.i * 5) % 2;
    if (row.length > 1) {
      q.tone = (row.indexOf(q) + flip) % 2;
      q.text = line(q.tone);
      return;
    }
    q.tone = flip;
    q.text = line(flip);
    if (q.top < w.birds[0].y + 70) return;
    const cw = PAIRW,
      c = Math.max(cw + 12, Math.min(W - cw - 12, q.x + q.w / 2)),
      [L, R] = W > 400 ? [c - cw - 9, c + 9] : [3, W - cw - 3];
    q.w = cw;
    q.h = Math.min(q.h, 62);
    q.x = flip ? L : R;
    q.x0 = q.x;
    const o = { ...q, x: flip ? R : L, tone: 1 - flip };
    o.x0 = o.x;
    o.text = line(o.tone);
    add.push(o);
  }
  /* A new order in every run: all of them once, shuffled by the seed, then all of them again. The Feed Titan steals from the others, so he is never first */
  const ORDERS = new Map(),
    orderOf = (seed, lap) => {
      const id = seed + '|' + lap;
      let l = ORDERS.get(id);
      if (l) return l;
      l = BOSSES.map((_, i) => i);
      for (let i = l.length; --i > 0;) {
        const j = hash2(seed * 7 + lap * 101 + i * 31) % (i + 1);
        [l[i], l[j]] = [l[j], l[i]];
      }
      if (!lap && l[0] === 4) [l[0], l[5]] = [l[5], l[0]];
      if (lap) {
        const p = orderOf(seed, lap - 1),
          z = p[p.length - 1];
        if (l[0] === z) [l[0], l[3]] = [l[3], l[0]];
      }
      if (ORDERS.size > 40) ORDERS.clear();
      ORDERS.set(id, l);
      return l;
    };
  const bossAt = (w, a = w?.act || 0) =>
    !w ? 0 : (w.trial ?? orderOf(w.seed, (a / BOSSES.length) | 0)[a % BOSSES.length]);
  const BLAST = 56;
  function flyStep(w) {
    /* bolts on their way to the boss, and what the boss sends */
    const b = w.birds[0],
      B = w.boss;
    for (let k = w.bolts.length; k--;) {
      const s = w.bolts[k];
      if (!s || ++s.t < 0) continue;
      if (s.t === 0) {
        s.x = b.x;
        s.y = b.y + 13;
      }
      if (!B || B.dead) {
        w.bolts.splice(k, 1);
        continue;
      }
      if (!s.to)
        s.to = [B, ...B.decoys, ...(B.twin ? [B.twin] : [])].sort(
          (p, q) => Math.abs(p.x - s.x) - Math.abs(q.x - s.x),
        )[0];
      const c = B.kids[0] || s.to,
        dx = c.x - s.x,
        dy = w.cam + c.h - s.y,
        d = Math.sqrt(dx * dx + dy * dy) || 1,
        v = 7 + s.t * 0.06;
      if (d < v + 26) {
        w.bolts.splice(k, 1);
        if (c === B || c === B.twin) {
          B.hide = 0;
          if (c === B.twin) B.twin.hit = w.tick;
          hitBoss(w, 1 + has(w, 'take'));
        } else if (c.slot !== undefined) {
          c.hit = w.tick;
          w.ev.push('wrong');
          pop(w, 'Wrong agent!', c.x, w.cam + c.h - 70, '#ff8a9d', 16);
        } else {
          c.hp -= 1 + has(w, 'take');
          c.hit = w.tick;
          points(w, 30);
          charge(w, 3);
          w.ev.push(c.hp > 0 ? 'bosshit' : 'kid');
          if (c.hp <= 0) B.kids.shift();
        }
        continue;
      }
      s.x += (dx / d) * v;
      s.y += (dy / d) * v;
    }
    for (let k = w.drops.length; k--;) if (!hazard(w, b, w.drops[k])) w.drops.splice(k, 1);
    for (let k = w.walls.length; k--;) {
      const s = w.walls[k];
      if (++s.t < 140) continue;
      if (s.t === 140) {
        s.y = w.cam + FULL;
        w.ev.push('shoot');
      }
      s.y -= 230 * DT;
      if (s.y < w.line - 20) {
        w.walls.splice(k, 1);
        continue;
      }
      if (Math.abs(s.y - b.y - 13) < 19 && Math.abs(s.x - b.x) > s.g - 6) hurt(w, 'Well, actually...');
    }
  }
  const finished = (w) => !w.birds[0].alive;

  /* ---------- Saved progress: this browser first, then the viewer's private store ---------- */
  const dayKey = () => {
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  };
  const blank = () => ({
    best: {},
    owned: ['pip', 'crab', 'anon'],
    earned: 0,
    bird: 'crab',
    me: { skin: 0, hair: 0, hc: 1, top: 0, ex: 0, pic: '' },
    daily: { day: '', best: 0, flaps: [] },
    runs: { day: '', list: [] },
    xp: 0,
    act: 0,
    quest: { day: '', p: [0, 0, 0], paid: [] },
    nick:
      ['Swift', 'Lucky', 'Brave', 'Sunny', 'Turbo', 'Tiny'][(Math.random() * 6) | 0] +
      ' ' +
      ['Poster', 'Founder', 'Lurker', 'Shipper', 'Builder', 'Thinker'][(Math.random() * 6) | 0],
    life: {},
    ach: {},
    wear: { title: '', frame: '', trail: '' },
    hints: 0,
    set: {
      diff: 0,
      retro: false,
      sound: true,
      music: true,
      calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
      bold: false,
    },
  });
  const cleanNick = (n) =>
    String(n ?? '')
      .replace(/[^\p{L}\p{N} _.!-]/gu, '')
      .trim()
      .slice(0, 14) || 'Someone';
  const LOOKS = { skin: SKINS, hair: STYLES, hc: HAIRS, top: TOPS, ex: EXTRAS };
  const cleanMe = (m) => {
    const o = { pic: /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{1,60000}$/.test(m?.pic || '') ? m.pic : '' };
    for (const k in LOOKS) o[k] = Math.max(0, Math.min(LOOKS[k].length - 1, m?.[k] | 0));
    return o;
  };
  let save = blank();
  for (const k in LOOKS) save.me[k] = (Math.random() * (k === 'ex' ? 1 : LOOKS[k].length)) | 0;
  function merge(a, b) {
    if (!b || typeof b !== 'object') return a;
    const o = { ...a };
    o.best = { ...a.best };
    for (const k in { daily: 0, ...a.best, ...b.best })
      o.best[k] = Math.max(+a.best[k] || 0, +(b.best || {})[k] || 0);
    o.owned = [...new Set([...a.owned, ...(Array.isArray(b.owned) ? b.owned : [])])].filter((i) =>
      BIRDS.some((x) => x.id === i),
    );
    o.earned = Math.max(a.earned, +b.earned || 0);
    const d = b.daily;
    if (d && Array.isArray(d.flaps) && d.day === dayKey() && (a.daily.day !== d.day || d.best > a.daily.best))
      o.daily = d;
    const day = dayKey(),
      all = [a.runs, b.runs]
        .filter((q) => q?.day === day && Array.isArray(q.list))
        .flatMap((q) => q.list)
        .filter((q) => q && q.n > 0),
      at = new Set();
    o.runs = {
      day,
      list: all
        .filter((q) => !at.has(q.at) && at.add(q.at))
        .sort((p, q) => q.n - p.n || p.at - q.at)
        .slice(0, 20),
    };
    return o;
  }
  /* ---------- Achievements. L(k): a number for life, this run included. w: the run. ---------- */
  let tale = {},
    reeling = false;
  const L = (k) => (save.life[k] || 0) + (tale[k] || 0),
    count1 = (k, n = 1) => {
      tale[k] = (tale[k] || 0) + n;
    },
    bits = (k) => {
      let n = 0;
      for (let v = (save.life[k] || 0) | (tale[k] || 0); v; v &= v - 1) n++;
      return n;
    },
    mark1 = (k, i) => {
      tale[k] = (tale[k] || 0) | (1 << i);
    },
    heroNo = (w) => BIRDS.findIndex((b) => b.id === w.hero);
  const GROUPS = ['The climb', 'Bosses', 'Skill', 'Heroes', 'The timeline', 'Difficulty', 'Feats of slop'];
  const ACH = [
    /* group, id, name, how, points (also paid in coins), how many, how far, what it unlocks. A saved id never changes. */
    [0, 'c10', 'First Post', 'Climb 10 posts in a run', 5, 10, (w) => w.birds[0].high],
    [
      0,
      'c100',
      '100 Posts a Day',
      'Climb 100 posts in a run',
      10,
      100,
      (w) => w.birds[0].high,
      'frame:bronze',
    ],
    [
      0,
      'c250',
      'Chronically Online',
      'Climb 250 posts in a run',
      20,
      250,
      (w) => w.birds[0].high,
      'title:the Chronically Online',
    ],
    [0, 'a3', 'Head in the Cloud', 'Reach Act IV', 20, 3, (w) => w.act, 'frame:cloud'],
    [0, 'a4', 'Post-Human', 'Reach Act V', 30, 4, (w) => w.act, 'trail:stars'],
    [0, 'a5', 'Again, From the Top', 'Get past Act V', 50, 5, (w) => w.act, 'title:the Endless'],
    [0, 'l1000', 'Infinite Scroll', 'Climb 1,000 posts in total', 10, 1000, () => L('posts')],
    [
      0,
      'l10000',
      'Doomscroller',
      'Climb 10,000 posts in total',
      50,
      10000,
      () => L('posts'),
      'title:the Doomscroller',
    ],
    [0, 's5', 'Going Viral', 'Score 5,000', 10, 5000, (w) => w.birds[0].score],
    [0, 's10', 'Main Character of the Day', 'Score 10,000', 10, 10000, (w) => w.birds[0].score],
    [0, 's15', 'Blue Check Energy', 'Score 20,000', 20, 20000, (w) => w.birds[0].score, 'frame:gold'],
    [
      0,
      's30',
      'Quit My Job for This',
      'Score 30,000',
      30,
      30000,
      (w) => w.birds[0].score,
      'title:the Full-Time Poster',
    ],
    [
      0,
      's40',
      'Trending Worldwide',
      'Score 50,000',
      50,
      50000,
      (w) => w.birds[0].score,
      "title:the Algorithm's Favorite",
    ],
    [
      0,
      's75',
      'Bigger Than the App',
      'Score 75,000',
      75,
      75000,
      (w) => w.birds[0].score,
      'title:the Platform',
    ],
    [
      0,
      's100',
      'I Am the Feed',
      'Score 100,000',
      100,
      100000,
      (w) => w.birds[0].score,
      'title:the Feed Itself',
    ],
    [
      0,
      's200',
      'Please Log Off',
      'Score 200,000',
      150,
      200000,
      (w) => w.birds[0].score,
      'title:the Never Offline',
    ],
    ...[
      ['Actually, You Lost', 'title:Kingslayer'],
      ['Unsubscribed', 'title:the Unfunneled'],
      ['Heads Will Roll Back', 'title:Hydra Muter'],
      ['Not Interested', 'title:the Unrecommended'],
      ['Too Long, Did Beat', 'title:Titan of Posts'],
      ['Dead Again', 'title:the Undead'],
      ['Post-Padlock', 'title:the Uncrackable'],
      ['Fired the Whole Team', 'title:the Only Human'],
      ['Read the Code', 'title:Reader of Code'],
      ['Disagree', 'title:the Unhumbled'],
      ['Lag Slayer', 'title:Lord of the Ping'],
      ['Both Sides', 'title:the Balanced'],
      ['Logged Off in Time', 'title:the Well Rested'],
      ['Ignore All Previous Bosses', 'title:the Unprompted'],
    ].map(([n, r], i) => [
      1,
      'b' + i,
      n,
      'Beat ' +
        [
          'The Reply King',
          'The Funnel Baron',
          'The Hype Hydra',
          'The Algorithm',
          'The Feed Titan',
          'The Coin Reaper',
          'The Padlock Prophet',
          'The Agent Swarm',
          'The Vibe Coder',
          'The Thought Leader',
          'The Lag King',
          'The Take Twins',
          'The Burnout Lord',
          'The Old Prompt',
        ][i],
      10,
      1,
      () => ((save.life.kinds | tale.kinds) >> i) & 1,
      r,
    ]),
    [
      1,
      'fast',
      'Ratioed in 8 Seconds',
      'Beat a boss within 8 seconds',
      20,
      1,
      () => L('fast'),
      'trail:bolts',
    ],
    [1, 'clean', 'Clean Timeline', 'Beat a boss without getting hit', 20, 1, () => L('clean'), 'frame:clean'],
    [1, 'three', 'Hat Trick', 'Beat 3 bosses in a run', 10, 3, (w) => w.bosses],
    [
      1,
      'b25',
      'Boss of Bosses',
      'Beat 25 bosses in total',
      30,
      25,
      () => L('bosses'),
      'title:Boss of Bosses',
    ],
    [2, 'x7', 'LFG', 'Reach combo x7', 5, 7, (w) => w.best],
    [2, 'x14', "Now We're Cooking", 'Reach combo x14', 10, 14, (w) => w.best],
    [2, 'x25', 'Swarm It', 'Reach combo x25', 20, 25, (w) => w.best, 'trail:fire'],
    [2, 'x40', 'Zerg It', 'Reach combo x40', 50, 40, (w) => w.best, 'title:the Unstoppable'],
    [2, 'stomp', 'Ratio Machine', 'Stomp 50 reply guys', 20, 50, () => L('stomp'), 'title:the Ratio Machine'],
    [2, 'fake', 'Fell for It Again', 'Land on 10 fake posts', 5, 10, () => L('fakes'), 'title:the Gullible'],
    [2, 'back', 'Back From the Dead', 'Come back after a catch 3 times', 10, 3, () => L('back')],
    [2, 'block', 'Talk to the Block', 'Block 25 hits', 10, 25, () => L('block')],
    [3, 'u1', 'Super Like', 'Use a super', 5, 1, () => L('ults')],
    [
      3,
      'u100',
      'Main Character Syndrome',
      'Use 100 supers',
      30,
      100,
      () => L('ults'),
      'title:the Main Character',
    ],
    [3, 'h7', 'Alt Accounts', 'Own 7 heroes', 20, 7, () => save.owned.length],
    [3, 'h14', 'Everyone at Once', 'Own all 14 heroes', 50, 14, () => save.owned.length, 'frame:royal'],
    [
      3,
      'hb5',
      'Team Player',
      'Beat a boss with 5 different heroes',
      20,
      5,
      () => bits('heroes'),
      'trail:hearts',
    ],
    [
      3,
      'hb14',
      'The Whole Group Chat',
      'Beat a boss with all 14 heroes',
      50,
      14,
      () => bits('heroes'),
      'title:the Whole Group Chat',
    ],
    [
      4,
      'note10',
      'Added Context',
      'Pick up 10 Community Notes',
      10,
      10,
      () => L('notes'),
      'title:the Fact Checker',
    ],
    [4, 'mute40', 'Do Not Disturb', 'Pick up 40 Mutes', 40, 40, () => L('mutes'), 'trail:ghosts'],
    [
      4,
      'th5',
      'You Actually Read It',
      'Finish 5 threads',
      10,
      5,
      () => L('threads'),
      'title:Slayer of Threads',
    ],
    [4, 'meg', 'Meme Collector', 'Find all 6 meme power-ups', 20, 6, () => bits('memes')],
    [4, 'q10', 'Touch the Quest Log', 'Finish 10 quests', 20, 10, () => save.life.quests || 0],
    [4, 'lv10', 'Thought Leader', 'Reach level 10', 20, 10, () => levelOf(save.xp).l, 'title:Thought Leader'],
    [4, 'coin', 'Ramen Profitable', 'Collect 1,000 coins', 10, 1000, () => L('coins')],
    [5, 'hr1', 'Heroic Effort', 'Beat a boss on Heroic', 10, 1, () => L('heroicBoss')],
    [
      5,
      'hr5',
      'Heroic Poster',
      'Reach Act V on Heroic',
      40,
      4,
      (w) => (w.diff === 1 ? w.act : 0),
      'frame:heroic',
    ],
    [5, 'my1', 'A Mythic Take', 'Beat a boss on Mythic', 20, 1, () => L('mythicBoss'), 'title:the Mythic'],
    [
      5,
      'my5',
      'Slop Slayer',
      'Beat 3 bosses in one Mythic run',
      100,
      3,
      (w) => (w.diff === 2 ? w.bosses : 0),
      'title:Slop Slayer',
    ],
    [5, 'myf', 'Mythic Timeline', 'Beat 10 bosses on Mythic', 50, 10, () => L('mythicBoss'), 'frame:mythic'],
    [6, 'zero', 'Speedrun', 'Get eaten within 5 seconds', 5, 1, () => L('zero'), 'title:the Speedrunner'],
    [6, '404', 'Not Found', 'End a run with 404 in your score', 20, 1, () => L('nf'), 'title:404'],
    [
      6,
      'late',
      'Go to Sleep',
      'Play between 3 and 5 in the morning',
      10,
      1,
      () => L('late'),
      'title:the Sleepless',
    ],
    [2, 'fuse1', 'Merged to Main', 'Fuse two meme power-ups', 10, 1, () => L('fuses')],
    [2, 'fuse6', 'It Compiles, Somehow', 'Discover 6 different fusions', 30, 6, () => bits('fused')],
    [
      2,
      'fuse11',
      'Full Stack of Everything',
      'Discover all 11 fusions',
      60,
      11,
      () => bits('fused'),
      'title:the Fused',
    ],
    [
      2,
      'uni',
      'Billion Dollar Nothing',
      'Burn a whole Seed Round and become a Unicorn',
      20,
      1,
      () => L('unis'),
      'title:the Unicorn',
    ],
    [2, 'viral5', 'Patient Zero', 'Go viral 5 times', 15, 5, () => L('virals')],
    [2, 'full', 'Strength in Numbers', 'Grow a swarm of 128', 20, 1, () => L('full')],
    [6, 'more', 'Show Even More', 'Open 25 Show more buttons', 10, 25, () => L('more')],
    [
      6,
      'grass',
      'Outside Has Good Graphics',
      'Touch grass 5 times',
      20,
      5,
      () => L('grass'),
      'title:the Unplugged',
    ],
    [6, 'free', 'Unpaid Intern', 'Climb 60 posts with no coins', 20, 1, () => L('free'), 'title:the Unpaid'],
  ].map(([g, id, name, how, pts, need, of, gift]) => ({
    g,
    id,
    name,
    how,
    pts,
    need,
    of,
    gift: gift?.split(':'),
  }));
  const FRAMES = {
    bronze: ['Bronze', '#f0b487', '#8a4a20'],
    cloud: ['Cloud', '#ffffff', '#7cc4ff'],
    clean: ['Clean', '#c9ffe6', '#22a08a'],
    gold: ['Gold', '#fff1a8', '#e8921a'],
    heroic: ['Heroic', '#d9b3ff', '#7a35e0'],
    royal: ['Royal', '#ff9ac9', '#d5204f'],
    mythic: ['Mythic', '#ffb52e', '#e2304f'],
  };
  const TRAILS = {
    stars: ['Stars', '#ffe27a'],
    bolts: ['Bolts', '#8fd0ff'],
    fire: ['Fire', '#ff8a3d'],
    hearts: ['Hearts', '#ff6b9a'],
    ghosts: ['Ghosts', '#f0f4ff'],
  };
  const owns = (kind, v) => ACH.some((a) => a.gift?.[0] === kind && a.gift[1] === v && save.ach[a.id]);
  const achPoints = () => ACH.reduce((n, a) => n + (save.ach[a.id] ? a.pts : 0), 0);
  const idle = { birds: [{ high: 0, score: 0 }], act: 0, best: 0, bosses: 0, diff: 0 };
  let toasts = [],
    fresh = [];
  function earn(w) {
    /* looks for anything new */
    for (const a of ACH)
      if (!save.ach[a.id] && a.of(w) >= a.need) {
        save.ach[a.id] = Date.now();
        save.earned += a.pts;
        fresh.push(a);
        toasts.push({ a, t: 0 });
        if (toasts.length > 3) {
          let k = 1;
          for (let i = 2; i < toasts.length; i++) if (toasts[i].a.pts < toasts[k].a.pts) k = i;
          toasts.splice(k, 1);
        } /* the end screen names the rest */
        if (a.gift) {
          const [k, v] = a.gift;
          if (!save.wear[k]) save.wear[k] = v;
        }
        store();
      }
  }
  function tally(e, w) {
    if (w.trial !== undefined) return; /* from what happens in a run to numbers */
    if (e === 'stomp') {
      w.stomps++;
      count1('stomp');
    } else if (e === 'block') count1('block');
    else if (e === 'thread') count1('threads');
    else if (e === 'open') count1('more');
    else if (e === 'rewind' || e === 'second') count1('back');
    else if (e === 'fake') count1('fakes');
    else if (e === 'boss') tale.ouch = 0;
    else if (e === 'ouch') tale.ouch = 1;
    else if (e === 'grass') count1('grass');
    else if (e === 'fuse') {
      const m = w.mega;
      if (m) mark1('fused', m.k === 'grass' ? 10 : FUSED.indexOf([m.k, m.plus].sort().join('+')));
      count1('fuses');
      if (m?.k === 'grass') count1('grass');
    } else if (e === 'uni') count1('unis');
    else if (e === 'viral') count1('virals');
    else if (e === 'full') count1('full');
    else if (e === 'note') count1('notes');
    else if (e === 'mute') count1('mutes');
    else if (e === 'bossdown') {
      const B = w.boss;
      count1('bosses');
      mark1('kinds', B.k);
      mark1('heroes', heroNo(w));
      if (!tale.ouch) count1('clean');
      if (B.t < 1160) count1('fast');
      if (w.diff === 1) count1('heroicBoss');
      if (w.diff === 2) count1('mythicBoss');
    }
    const m = Object.keys(MEGAS).indexOf(e);
    if (m >= 0 && w.mega?.k === e) mark1('memes', m);
    if (
      e !== 'flap' &&
      e !== 'big' &&
      e !== 'coin' &&
      e !== 'boing' &&
      e !== 'flutter' &&
      e !== 'node' &&
      e !== 'gallop' &&
      e !== 'crumble'
    ) {
      tale.ults = w.ults;
      tale.coins = w.coins;
      tale.posts = w.birds[0].high;
      earn(w);
    }
  }
  function commit(w) {
    /* the run is over, or was left */
    if (!w || w.kept) return;
    w.kept = true;
    tale.ults = w.ults;
    tale.coins = w.coins;
    tale.posts = w.birds[0].high;
    if (!w.birds[0].alive) {
      if (w.tick < 600) count1('zero');
      if (String(w.birds[0].score).includes('404')) count1('nf');
      if (!w.coins && w.birds[0].high >= 60) count1('free');
    }
    const h = new Date().getHours();
    if (h >= 3 && h < 5) count1('late');
    for (const k in tale)
      if (k !== 'ouch')
        save.life[k] = ['kinds', 'heroes', 'memes'].includes(k)
          ? save.life[k] | 0 | tale[k]
          : (save.life[k] || 0) + tale[k];
    tale = {};
    earn(w);
    store();
  }
  const TOP = () => banner;
  function drawToast(w, dt) {
    /* one at a time, and never over a boss fight or a message */
    const q = toasts[0];
    if (!q) return;
    if (q.t === 0 && (TOP() || w.boss || w.mega || state !== 'play')) return;
    if (q.t === 0) play('quest');
    q.t += dt;
    const s = q.t;
    if (s > 2.7) {
      toasts.shift();
      return;
    }
    const c = plaque(q.a),
      k = ease(s / 0.22) * ease((2.7 - s) / 0.25);
    x.globalAlpha = k;
    x.drawImage(c, (W - c.w) / 2, headH + 10 - (1 - k) * 30, c.w, c.h);
    if (s < 0.5 && !save.set.calm) {
      x.globalAlpha = 0.7 * (1 - s * 2);
      x.fillStyle = '#fff6c9';
      box(x, (W - c.w) / 2 + 6, headH + 14, c.w - 12, c.h - 10, 14);
    }
    x.globalAlpha = 1;
  }
  const plaque = (a) =>
    note('ach' + a.id + S, () => {
      const w = Math.min(W - 24, 322),
        h = 62,
        c = sheet(w, h, (g) => {
          g.fillStyle = '#120a28';
          box(g, 2, 3, w - 4, h - 4, 15);
          g.fillStyle = vert(g, 0, h, '#ffe9a0', '#d99a1f', '#8a4a0c');
          box(g, 2, 1, w - 4, h - 6, 15);
          g.fillStyle = vert(g, 0, h, '#4a3699', '#1d1346');
          box(g, 5, 4, w - 10, h - 12, 12);
          shieldOn(g, 33, 28, 19, a.pts);
          say(g, false, 'Achievement unlocked', 60, 18, 11.5, 700, '#d9ccff', { room: w - 72 });
          g.font = '400 17px "Titan One","Libre Franklin",sans-serif';
          g.fillStyle = '#ffe9a8';
          g.textAlign = 'left';
          g.textBaseline = 'middle';
          g.fillText(a.name, 60, 37, w - 72);
        });
      c.w = w;
      c.h = h;
      return c;
    });
  function shieldOn(g, X, Y, r, n, got = true) {
    g.save();
    g.translate(X, Y);
    g.scale(r / 20, r / 20);
    const P = (k) => {
      g.beginPath();
      g.moveTo(0, -20 * k);
      g.lineTo(17 * k, -14 * k);
      g.quadraticCurveTo(18 * k, 11 * k, 0, 21 * k);
      g.quadraticCurveTo(-18 * k, 11 * k, -17 * k, -14 * k);
      g.closePath();
    };
    P(1.08);
    g.fillStyle = '#1a0a22';
    g.fill();
    P(1);
    g.fillStyle = got ? vert(g, -20, 21, '#fff1a8', '#ffb52e', '#b8640f') : '#4d4576';
    g.fill();
    P(0.78);
    g.fillStyle = got ? vert(g, -16, 18, '#ff6f5a', '#a3123a') : '#2c2454';
    g.fill();
    g.font = '400 17px "Titan One","Libre Franklin",sans-serif';
    g.fillStyle = got ? '#fff' : '#9a90c8';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(n, 0, 1);
    g.restore();
  }
  function ringOn(g, X, Y, r, id = save.wear.frame) {
    const f = FRAMES[id];
    g.lineWidth = r * 0.17;
    const q = g.createLinearGradient(X - r, Y - r, X + r, Y + r);
    if (f) {
      q.addColorStop(0, f[1]);
      q.addColorStop(0.5, f[2]);
      q.addColorStop(1, f[1]);
    } else {
      q.addColorStop(0, '#ffd75a');
      q.addColorStop(1, '#c98d2b');
    }
    g.strokeStyle = q;
    g.beginPath();
    g.arc(X, Y, r * 0.915, 0, TAU);
    g.stroke();
    if (!f) return;
    g.fillStyle = f[1];
    g.strokeStyle = '#1a0a22';
    g.lineWidth = r * 0.04;
    for (const u of [0, 0.25, 0.5, 0.75]) {
      const a = u * TAU - Math.PI / 2,
        s = r * 0.15,
        A = X + Math.cos(a) * r * 0.88,
        B = Y + Math.sin(a) * r * 0.88;
      g.beginPath();
      g.moveTo(A, B - s);
      g.lineTo(A + s * 0.8, B);
      g.lineTo(A, B + s);
      g.lineTo(A - s * 0.8, B);
      g.closePath();
      g.fill();
      g.stroke();
    }
  }
  const spark = (k) =>
    (art['tr' + k] ??= sheet(24, 24, (g) => {
      const c = TRAILS[k][1];
      g.translate(12, 12);
      g.fillStyle = c;
      ({
        stars() {
          star(g, 0, 0, 11);
        },
        bolts() {
          poly(g, c, 3, -11, -7, 2, -1, 2, -3, 11, 7, -3, 1, -3);
        },
        fire() {
          g.beginPath();
          g.moveTo(0, -11);
          g.bezierCurveTo(10, -1, 8, 10, 0, 10);
          g.bezierCurveTo(-8, 10, -10, -1, 0, -11);
          g.fill();
          g.fillStyle = '#ffe27a';
          dot(g, 0, 4, 4);
        },
        hearts() {
          heart(g, 0, 1, 6.5);
        },
        ghosts() {
          g.beginPath();
          g.arc(0, -2, 8, Math.PI, 0);
          g.lineTo(8, 10);
          g.lineTo(4, 7);
          g.lineTo(0, 10);
          g.lineTo(-4, 7);
          g.lineTo(-8, 10);
          g.fill();
          g.fillStyle = '#2a1f63';
          dot(g, -3, -2, 1.6);
          dot(g, 3, -2, 1.6);
        },
      })[k]();
    }));
  function drawTrail(b, at) {
    const k = save.wear.trail;
    if (!TRAILS[k] || (Math.abs(b.vy) < 330 && Math.abs(b.vx) < 200) || save.set.calm) return false;
    const c = spark(k);
    for (let i = 5; i--;) {
      const z = 20 - i * 2.6,
        X = b.x - b.vx * DT * (i + 1) * 4.4 + Math.sin(clock * 9 + i * 2) * 4,
        Y = at(b.y + 13 - b.vy * DT * (i + 1) * 4.4);
      x.globalAlpha = 0.75 - i * 0.12;
      x.drawImage(c, X - z / 2, Y - z / 2, z, z);
    }
    x.globalAlpha = 1;
    return true;
  }
  function paintAch() {
    const got = ACH.filter((a) => save.ach[a.id]).length,
      el = (t, c, s) => {
        const e = document.createElement(t);
        if (c) e.className = c;
        if (s !== undefined) e.textContent = s;
        return e;
      },
      shield = (n, ok) => {
        const c = el('canvas');
        c.width = c.height = 108;
        const g = c.getContext('2d');
        shieldOn(g, 54, 52, 44, n, ok);
        return c;
      };
    $('achSum').replaceChildren(
      shield(achPoints(), true),
      el('b', '', `${got} of ${ACH.length}`),
      el('span', '', 'achievements unlocked'),
    );
    const chips = (kind, name, list, draw) => {
      const box = el('div', 'wear'),
        row = el('div', 'scroll');
      box.append(el('h3', '', name), row);
      for (const [v, label] of [['', 'None'], ...list]) {
        const ok = !v || owns(kind, v),
          b = el('button', 'chip');
        b.setAttribute('aria-pressed', (save.wear[kind] || '') === v);
        b.disabled = !ok;
        if (v && draw) {
          const c = el('canvas');
          c.width = c.height = 84;
          draw(c.getContext('2d'), v);
          b.append(c);
        }
        b.append(el('span', '', label));
        if (ok)
          b.onclick = () => {
            save.wear[kind] = v;
            play('pick');
            store();
            const y = $('ach').firstElementChild.scrollTop,
              sx = row.scrollLeft;
            paintAch();
            $('ach').firstElementChild.scrollTop = y;
            $('wear').children[['title', 'frame', 'trail'].indexOf(kind)].lastElementChild.scrollLeft = sx;
          };
        row.append(b);
      }
      return box;
    };
    const titles = ACH.filter((a) => a.gift?.[0] === 'title' && save.ach[a.id]).map((a) => [
      a.gift[1],
      a.gift[1],
    ]);
    $('wear').replaceChildren(
      chips('title', 'Your title', titles),
      chips(
        'frame',
        'Frame',
        Object.entries(FRAMES).map(([k, v]) => [k, v[0]]),
        (g, k) => ringOn(g, 42, 42, 38, k),
      ),
      chips(
        'trail',
        'Trail',
        Object.entries(TRAILS).map(([k, v]) => [k, v[0]]),
        (g, k) => {
          const s = S,
            o = art;
          S = 3;
          art = {};
          try {
            g.drawImage(spark(k), 12, 12, 60, 60);
          } finally {
            S = s;
            art = o;
          }
        },
      ),
    );
    $('achList').replaceChildren(
      ...GROUPS.flatMap((name, g) => {
        const l = ACH.filter((a) => a.g === g),
          n = l.filter((a) => save.ach[a.id]).length,
          h = el('h3', '', name);
        h.append(el('span', '', `${n} of ${l.length}`));
        return [
          h,
          ...l.map((a) => {
            const ok = !!save.ach[a.id],
              hide = g === 6 && !ok,
              d = el('div', 'ach' + (ok ? ' got' : '')),
              m = el('div'),
              v = ok ? a.need : Math.min(a.need, Math.floor(a.of(idle) || 0));
            m.append(
              el('b', '', hide ? 'Secret' : a.name),
              el('p', '', hide ? 'Do something silly to find out.' : a.how),
            );
            if (a.gift && !hide) {
              const [k, t] = a.gift;
              m.append(
                el(
                  'em',
                  '',
                  k === 'title'
                    ? `Title: ${t}`
                    : k === 'frame'
                      ? `${FRAMES[t][0]} frame`
                      : `${TRAILS[t][0]} trail`,
                ),
              );
            }
            if (!ok && !hide && a.need > 1 && v > 0) {
              const i = el('i'),
                s = el('s');
              s.style.width = (v / a.need) * 100 + '%';
              i.append(s);
              m.append(i, el('small', '', `${v.toLocaleString('en')} of ${a.need.toLocaleString('en')}`));
            }
            d.append(shield(a.pts, ok), m);
            if (ok) {
              const b = el('button', 'sv');
              b.setAttribute('aria-label', `Save the card for ${a.name}`);
              b.innerHTML = DOWN;
              b.onclick = () => saveAch(a, b);
              d.append(b);
            }
            return d;
          }),
        ];
      }),
    );
  }
  const fullName = () => save.nick + (save.wear.title ? ', ' + save.wear.title : '');

  function achCard(a) {
    /* 1200 by 675: one achievement, to save or post */
    const c = document.createElement('canvas');
    c.width = 1200;
    c.height = 675;
    const g = c.getContext('2d');
    curtain(g, 1200, 675, 0.2);
    g.strokeStyle = '#f0b03a';
    g.lineWidth = 14;
    g.strokeRect(7, 7, 1186, 661);
    g.save();
    g.translate(945, 430);
    g.scale(9.8, 9.8);
    bird(g, mine(), -4, 8, -0.06, 0.05);
    g.restore();
    shieldOn(g, 150, 190, 92, a.pts);
    plain(g, 'Achievement unlocked', 275, 140, 34, '#d9ccff', 560, 'left');
    golden(g, a.name, 275, 206, 66, 600, 'left');
    plain(g, a.how, 70, 350, 38, '#fff', 660, 'left');
    if (a.gift)
      plain(
        g,
        'Unlocks ' +
          (a.gift[0] === 'title'
            ? `the title "${a.gift[1]}"`
            : a.gift[0] === 'frame'
              ? `the ${FRAMES[a.gift[1]][0]} frame`
              : `the ${TRAILS[a.gift[1]][0]} trail`),
        70,
        404,
        30,
        '#ffd34d',
        660,
        'left',
      );
    plain(g, fullName(), 70, 486, 34, '#ffe9a8', 620, 'left');
    golden(g, 'Slopper', 70, 588, 76, 500, 'left');
    if (SITE()) plain(g, SITE(), 400, 594, 32, '#fff', 300, 'left');
    return c;
  }
  /* One tap saves a picture. In a browser on a phone that is the share menu, where an iPhone offers Save Image; in Claude it is a download. */
  const touchShare = (f) => {
    try {
      return (
        !window.claude && matchMedia('(pointer:coarse)').matches && !!navigator.canShare?.({ files: [f] })
      );
    } catch {
      return false;
    }
  };
  function keepPic(blob, name, done) {
    if (!blob) return;
    const f = new File([blob], name, { type: 'image/png' });
    if (touchShare(f)) {
      navigator.share({ files: [f] }).catch(() => {});
      return;
    }
    if (files) {
      files.save({ filename: name, data: blob }).then(
        () => done('Picture saved.'),
        (e) => {
          if (e?.code !== 'declined') done('The picture cannot be saved here. Hold it to save it.');
        },
      );
      return;
    }
    if (!window.claude) {
      grabFile(blob, name);
      done('Picture saved.');
      return;
    }
    done(null, blob);
  }
  function grabFile(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3e4);
  }
  const DOWN =
    '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3v12M6.500 10l5.500 5.500 5.500-5.500M4 20.500h16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const slug = (t) =>
    t
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  function saveAch(a, from) {
    achCard(a).toBlob(
      (b) =>
        keepPic(b, `slopper-${slug(a.name)}.png`, (t, left) => {
          if (left) showPic(a, left, from);
          else if (t) hush(t);
        }),
      'image/png',
    );
  }
  function showPic(a, blob, from) {
    $('pcPic').src = URL.createObjectURL(blob);
    $('pcPic').alt = a.name;
    $('pic').hidden = false;
    $('pcX').onclick = () => {
      $('pic').hidden = true;
      URL.revokeObjectURL($('pcPic').src);
      from?.focus({ preventScroll: true });
    };
    $('pcX').focus({ preventScroll: true });
  }
  let hushAt = 0;
  function hush(t) {
    const e = $('note1');
    e.textContent = t;
    e.hidden = false;
    clearTimeout(hushAt);
    hushAt = setTimeout(() => (e.hidden = true), 2600);
  }
  function newName(t) {
    const m = /^(Swift|Lucky|Brave|Sunny|Turbo|Tiny) (Crab|Puffin|Otter|Seal|Turtle|Shrimp)$/.exec(t);
    return m
      ? m[1] +
          ' ' +
          {
            Crab: 'Poster',
            Puffin: 'Founder',
            Otter: 'Lurker',
            Seal: 'Shipper',
            Turtle: 'Builder',
            Shrimp: 'Thinker',
          }[m[2]]
      : t;
  }
  try {
    const s = JSON.parse(localStorage.getItem('slopper-rise'));
    if (s) {
      save = merge(save, s);
      save.set = { ...save.set, ...s.set, retro: false };
      for (const k in s.life || {}) save.life[k] = +s.life[k] || 0;
      for (const a of ACH) if (s.ach?.[a.id]) save.ach[a.id] = +s.ach[a.id] || 1;
      for (const k in save.wear)
        if (typeof s.wear?.[k] === 'string' && owns(k, s.wear[k])) save.wear[k] = s.wear[k];
      save.hints = +s.hints || 0;
      save.set.diff = [0, 1, 2].includes(+s.set?.diff) ? +s.set.diff : 0;
      save.xp = Math.max(0, Math.floor(+s.xp) || 0);
      save.act = Math.max(0, Math.floor(+s.act) || 0);
      if (s.quest?.day)
        save.quest = {
          day: String(s.quest.day),
          p: [0, 1, 2].map((i) => +s.quest.p?.[i] || 0),
          paid: [0, 1, 2].map((i) => !!s.quest.paid?.[i]),
        };
      if (HERO[s.daily?.hero] && save.daily.day === s.daily.day) {
        save.daily.hero = s.daily.hero;
        save.daily.diff = s.daily.diff | 0;
        save.daily.r = s.daily.r | 0;
      }
      if (s.me) save.me = cleanMe(s.me);
      if (save.owned.includes(s.bird)) save.bird = s.bird;
      if (s.nick) save.nick = cleanNick(newName(s.nick));
    }
  } catch {}
  const myRuns = () => {
    const day = dayKey();
    if (save.runs.day !== day) save.runs = { day, list: [] };
    if (!save.runs.list.length && save.daily.day === day && save.daily.best > 0)
      save.runs.list.push({ n: save.daily.best, at: 0, c: save.bird });
    return save.runs.list;
  };
  let cloud = null,
    sending = false,
    dirty = false;
  async function push() {
    if (!cloud) return;
    dirty = true;
    if (sending) return;
    sending = true;
    while (dirty) {
      dirty = false;
      try {
        await cloud.set(JSON.parse(JSON.stringify(save)));
      } catch {
        break;
      }
    }
    sending = false;
  }
  function store() {
    try {
      localStorage.setItem('slopper-rise', JSON.stringify(save));
    } catch {}
    push();
  }
  /* ---------- Quests of the day, and levels ---------- */
  const QUESTS = [
    { say: (n) => `Climb ${n} posts`, n: [80, 120, 160], of: (w) => w.birds[0].high },
    { say: (n) => `Beat ${n} boss${n > 1 ? 'es' : ''}`, n: [1, 1, 2], of: (w) => w.bosses },
    { say: (n) => `Reach combo x${n} in one run`, n: [8, 12, 16], of: (w) => w.best, top: true },
    { say: (n) => `Stomp ${n} reply guys`, n: [4, 6, 8], of: (w) => w.stomps },
    { say: (n) => `Collect ${n} coins`, n: [30, 45, 60], of: (w) => w.coins },
    { say: (n) => `Use your super ${n} times`, n: [2, 3, 5], of: (w) => w.ults },
  ];
  function todays() {
    const day = dayKey(),
      h = hash('quests ' + day),
      l = shuffled(QUESTS.length, h)
        .slice(0, 3)
        .map((k, i) => ({ ...QUESTS[k], need: QUESTS[k].n[(h >>> (i * 3)) % 3] }));
    if (save.quest.day !== day) save.quest = { day, p: [0, 0, 0], paid: [false, false, false] };
    return l;
  }
  const TITLES = [
    'Lurker',
    'Reply Guy',
    'Poster',
    'Main Poster',
    'Thought Leader',
    'Influencer',
    'Verified',
    'Legend',
  ];
  const need = (l) => 400 + l * 250,
    levelOf = (xp) => {
      let l = 1;
      while (xp >= need(l)) {
        xp -= need(l);
        l++;
      }
      return { l, xp, of: need(l), title: TITLES[Math.min(TITLES.length - 1, (l / 3) | 0)] };
    };
  function progress(w, n) {
    /* at the end of a run */
    const notes = [],
      q = save.quest,
      was = levelOf(save.xp).l;
    let coins = 0;
    todays().forEach((t, i) => {
      const v = t.of(w);
      save.quest.p[i] = Math.min(t.need, t.top ? Math.max(save.quest.p[i], v) : save.quest.p[i] + v);
      if (save.quest.p[i] >= t.need && !save.quest.paid[i]) {
        save.quest.paid[i] = true;
        save.life.quests = (save.life.quests || 0) + 1;
        coins += 25;
        notes.push('Quest done');
      }
    });
    save.xp += n;
    const now = levelOf(save.xp);
    if (now.l > was) {
      coins += 10 * (now.l - was);
      notes.push(`Level ${now.l}`);
    }
    if (notes.length) setTimeout(() => play('quest'), 500);
    return { coins, notes };
  }
  function paintRank() {
    const r = levelOf(save.xp);
    $('rank').firstElementChild.textContent =
      `Level ${r.l}${save.wear.title ? ', ' + save.wear.title : ' ' + r.title}`;
    $('rank').querySelector('s').style.width = (r.xp / r.of) * 100 + '%';
    todays();
    const left = save.quest.paid.filter((p) => !p).length;
    $('qLeft').textContent = left || '';
    $('qLeft').hidden = !left;
  }
  function paintQuests() {
    $('qList').replaceChildren(
      ...todays().map((t, i) => {
        const d = document.createElement('div'),
          b = document.createElement('b'),
          e = document.createElement('span'),
          k = document.createElement('i'),
          f = document.createElement('s'),
          v = Math.floor(save.quest.p[i]),
          done = save.quest.paid[i];
        if (done) d.className = 'done';
        b.textContent = t.say(t.need);
        e.textContent = done ? 'Done, 25 coins' : `${v} of ${t.need}`;
        f.style.width = (v / t.need) * 100 + '%';
        k.append(f);
        d.append(b, e, k);
        return d;
      }),
    );
  }
  const purse = () =>
    Math.max(0, save.earned - save.owned.reduce((n, i) => n + (BIRDS.find((b) => b.id === i).cost || 0), 0));
  (async () => {
    try {
      const [d0, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]);
      const id = await user?.id?.(),
        db = d0;
      if (!db || !id) return;
      const doc = db.doc('data/users/' + id + '/save'),
        snap = await doc.get();
      if (snap.metadata?.fromCache) return;
      if (snap.exists) {
        const d = snap.data(),
          fresh = save.earned === 0 && save.owned.length === 2;
        save = merge(save, d);
        if (fresh && save.owned.includes(d.bird)) save.bird = d.bird;
        if (fresh && d.nick) save.nick = cleanNick(newName(d.nick));
      }
      cloud = doc;
      store();
      paint();
    } catch {}
  })();

  /* ---------- Sound, made on the spot ---------- */
  let ac = null;
  let heard = null; /* the last tap: did the sound move on since then? */
  function wake() {
    if (!save.set.sound) return;
    const t = performance.now();
    try {
      if (ac && !document.hidden) {
        const stuck = heard && heard.of === ac && t - heard.at > 1200 && ac.currentTime === heard.time;
        if (stuck || ac.state === 'closed') {
          const old = ac;
          ac = sfx = band = hall = hiss = null;
          beatAt = 0;
          heard = null;
          old.close?.().catch?.(() => {});
        }
      }
      ac ??= new (window.AudioContext || window.webkitAudioContext)();
      if (!sfx) wire();
      if (ac.state !== 'running') ac.resume().catch(() => {});
      if (!heard || heard.of !== ac || ac.currentTime !== heard.time)
        heard = { of: ac, at: t, time: ac.currentTime };
    } catch {}
  }
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    heard = null;
    if (document.hidden) ac.suspend?.().catch(() => {});
    else wake();
  });
  function tone(type, f0, f1, len, vol, at = 0) {
    const t = now() + at,
      o = ac.createOscillator(),
      g = ac.createGain();
    o.type = save.set.retro ? 'square' : type;
    if (save.set.retro) vol *= 0.45;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(sfx);
    o.start(t);
    o.stop(t + len);
  }
  const run = (type, f, gap, len, vol) => f.forEach((q, i) => tone(type, q, q, len, vol, i * gap));
  const SFX = {
    whoosh() {
      tone('sawtooth', 300, 900, 0.3, 0.05);
      tone('sine', 900, 200, 0.35, 0.08);
    },
    clunk() {
      tone('square', 140, 60, 0.2, 0.14);
      tone('sine', 70, 40, 0.3, 0.2);
    },
    pop1() {
      tone('triangle', 900, 120, 0.22, 0.14);
      tone('sawtooth', 200, 50, 0.2, 0.07);
    },
    fakeout() {
      run('triangle', [392, 330, 262, 196], 0.16, 0.3, 0.16);
    },
    rise() {
      run('square', [262, 330, 392, 523, 659], 0.07, 0.16, 0.1);
    },
    cooked() {
      tone('sawtooth', 220, 60, 0.35, 0.12);
      tone('square', 900, 300, 0.12, 0.05);
    },
    swap() {
      tone('sine', 420, 700, 0.09, 0.09);
    },
    wrong() {
      run('square', [220, 165], 0.1, 0.14, 0.07);
    },
    slam2() {
      tone('sine', 110, 34, 0.35, 0.28);
      tone('square', 150, 50, 0.12, 0.08);
    },
    news() {
      run('square', [330, 392, 330, 523], 0.08, 0.14, 0.07);
    },
    slam() {
      tone('sine', 90, 30, 0.5, 0.32);
      tone('sawtooth', 120, 40, 0.3, 0.12);
    },
    rage() {
      tone('sawtooth', 60, 420, 0.5, 0.14);
      tone('square', 62, 40, 0.8, 0.1, 0.1);
      run('square', [330, 311, 294, 277], 0.08, 0.2, 0.05);
    },
    split() {
      run('triangle', [392, 494, 392, 494], 0.05, 0.1, 0.12);
    },
    kid() {
      run('triangle', [523, 784], 0.05, 0.12, 0.12);
    },
    boom() {
      tone('sawtooth', 160, 34, 0.4, 0.14);
      tone('sine', 70, 30, 0.4, 0.22);
    },
    blast() {
      tone('sawtooth', 300, 24, 1, 0.18);
      tone('sine', 60, 24, 0.9, 0.3);
    },
    flap() {
      tone('triangle', 300, 560, 0.1, 0.13);
    },
    big() {
      tone('triangle', 340, 900, 0.16, 0.15);
    },
    link() {
      const n = Math.min(12, world?.links || 1);
      tone('square', 440 * 2 ** (n / 12), 660 * 2 ** (n / 12), 0.1, 0.05);
    },
    combo() {
      run('square', [523, 659, 784, 1047], 0.07, 0.12, 0.05);
    },
    coin() {
      run('sine', [1320, 1980], 0.05, 0.12, 0.11);
    },
    like() {
      tone('sine', 600, 1100, 0.16, 0.14);
    },
    repost() {
      tone('sawtooth', 200, 1200, 0.35, 0.07);
    },
    quote() {
      tone('sawtooth', 160, 1500, 0.5, 0.08);
      run('sine', [784, 988, 1175], 0.09, 0.15, 0.07);
    },
    mute() {
      tone('sine', 520, 130, 0.35, 0.16);
    },
    block() {
      tone('square', 300, 300, 0.06, 0.07);
      tone('triangle', 620, 620, 0.18, 0.15, 0.06);
    },
    reply() {
      run('sine', [700, 900], 0.08, 0.1, 0.13);
    },
    bookmark() {
      run('sine', [523, 784], 0.1, 0.2, 0.12);
    },
    note() {
      run('sine', [880, 880], 0.12, 0.08, 0.12);
    },
    trending() {
      run('square', [440, 554, 659, 880], 0.06, 0.1, 0.045);
    },
    del() {
      tone('sawtooth', 900, 60, 0.4, 0.1);
    },
    follow() {
      run('triangle', [659, 784, 1047], 0.08, 0.12, 0.13);
    },
    stomp() {
      tone('square', 240, 90, 0.12, 0.1);
    },
    ouch() {
      tone('sawtooth', 300, 110, 0.18, 0.12);
    },
    crumble() {
      tone('sawtooth', 160, 50, 0.22, 0.12);
    },
    shoot() {
      tone('square', 520, 380, 0.07, 0.03);
    },
    pew() {
      tone('square', 900, 500, 0.06, 0.035);
    },
    near() {
      tone('sine', 78, 46, 0.16, 0.22);
      tone('sine', 70, 42, 0.14, 0.16, 0.17);
    },
    open() {
      run('triangle', [523, 784, 1047, 1568], 0.05, 0.12, 0.12);
      tone('sawtooth', 180, 1300, 0.35, 0.05);
    },
    mark() {
      run('triangle', [880, 1175], 0.08, 0.16, 0.12);
    },
    rewind() {
      run('triangle', [1175, 880, 659, 523], 0.07, 0.14, 0.13);
    },
    spend() {
      run('square', [1319, 1760], 0.05, 0.1, 0.06);
      tone('sawtooth', 160, 900, 0.3, 0.09, 0.05);
    },
    mega() {
      tone('sawtooth', 90, 720, 0.5, 0.16);
      run('square', [392, 523, 659, 784, 1047], 0.06, 0.2, 0.07);
    },
    zerg() {
      for (let i = 0; i < 14; i++) tone('square', 180 + ((i * 83) % 260), 120, 0.09, 0.05, i * 0.05);
    },
    agi() {
      run('sine', [523, 659, 784, 988, 1319], 0.12, 0.9, 0.07);
    },
    back() {
      tone('sawtooth', 140, 2200, 0.9, 0.1);
    },
    seed() {
      run('sine', [1047, 1319, 1568, 2093, 1568, 2093], 0.07, 0.12, 0.1);
    },
    vibe() {
      run('triangle', [220, 277, 330, 415, 494, 415], 0.13, 0.24, 0.12);
    },
    grass() {
      run('sine', [1760, 2093, 1760, 2349], 0.16, 0.12, 0.05);
      tone('sine', 330, 392, 1.2, 0.05);
    },
    over() {
      run('sawtooth', [392, 370, 349, 330], 0.16, 0.24, 0.08);
    },
    oops() {
      tone('square', 300, 60, 0.4, 0.1);
      tone('sawtooth', 160, 40, 0.5, 0.1, 0.1);
    },
    lord() {
      tone('sawtooth', 95, 52, 0.5, 0.09);
      tone('square', 62, 40, 0.55, 0.05);
    },
    gulp() {
      tone('sine', 420, 60, 0.35, 0.2);
      tone('sawtooth', 120, 40, 0.6, 0.08, 0.18);
    },
    thread() {
      run('square', [523, 659, 784, 1047, 1319], 0.07, 0.14, 0.05);
    },
    boss() {
      tone('sawtooth', 55, 38, 1.5, 0.2);
      tone('sawtooth', 58, 36, 1.5, 0.16);
      tone('square', 110, 49, 1.1, 0.06, 0.1);
      run('sawtooth', [147, 139, 131], 0.3, 0.45, 0.07);
    },
    bosshit() {
      tone('square', 170, 60, 0.14, 0.12);
      tone('triangle', 1200, 300, 0.12, 0.12);
    },
    bossdown() {
      tone('sawtooth', 300, 30, 1.2, 0.18);
      run('square', [523, 659, 784, 1047, 1319, 1568], 0.09, 0.3, 0.06);
      run('triangle', [262, 330, 392, 523], 0.12, 0.5, 0.13);
    },
    fled() {
      run('sine', [523, 392, 330], 0.12, 0.2, 0.1);
    },
    act() {
      run('sawtooth', [196, 294, 392, 587], 0.11, 0.7, 0.05);
      run('triangle', [392, 587, 784], 0.11, 0.8, 0.1);
    },
    ult() {
      tone('sawtooth', 70, 1400, 0.45, 0.12);
      tone('sine', 60, 34, 0.8, 0.3, 0.1);
      run('square', [392, 587, 784, 1175], 0.05, 0.35, 0.06);
    },
    ultready() {
      run('triangle', [784, 988, 1175, 1568], 0.05, 0.3, 0.11);
    },
    orb() {
      run('sine', [1175, 1760], 0.04, 0.12, 0.13);
      tone('sawtooth', 300, 1400, 0.22, 0.05);
    },
    warn() {
      run('square', [660, 660], 0.12, 0.08, 0.05);
    },
    drop() {
      tone('sawtooth', 900, 120, 0.5, 0.08);
    },
    pick() {
      run('triangle', [523, 659, 784, 1047], 0.06, 0.5, 0.12);
      tone('sine', 90, 45, 0.4, 0.25);
    },
    net() {
      tone('triangle', 200, 1300, 0.3, 0.15);
    },
    second() {
      run('square', [330, 440, 554, 659, 880], 0.06, 0.25, 0.06);
    },
    quest() {
      run('sine', [784, 988, 1319], 0.08, 0.3, 0.12);
    },
    hit() {
      tone('sawtooth', 210, 50, 0.3, 0.2);
      tone('square', 90, 40, 0.2, 0.12);
    },
  };
  function play(n) {
    if (save.set.sound && ac?.state === 'running')
      try {
        SFX[n]();
      } catch {}
    if (n === 'hit' && !save.set.calm) navigator.vibrate?.(40);
  }

  /* ---------- Music, played live: strings, a pulse, drums and a horn. It grows with combos and bosses. ---------- */
  let sfx = null,
    band = null,
    hall = null;
  function wire() {
    /* everything goes through one limiter, with a little echo of a big hall */
    const out = ac.createDynamicsCompressor();
    out.threshold.value = -14;
    out.ratio.value = 5;
    out.connect(ac.destination);
    sfx = ac.createGain();
    band = ac.createGain();
    band.gain.value = 0;
    hall = ac.createConvolver();
    const n = (ac.sampleRate * 1.7) | 0,
      b = ac.createBuffer(2, n, ac.sampleRate);
    for (const c of [0, 1]) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
    }
    hall.buffer = b;
    const wet = ac.createGain();
    wet.gain.value = 0.32;
    hall.connect(wet).connect(out);
    sfx.connect(out);
    band.connect(out);
    const s = ac.createGain();
    s.gain.value = 0.3;
    sfx.connect(s).connect(hall);
    band.connect(hall);
  }
  const SONGS = [
    /* root: the low note; prog: a chord a bar, in half steps from the root; tune: one horn note every half bar */
    {
      bpm: 104,
      root: 50,
      prog: [
        [0, 3, 7],
        [-4, 0, 3],
        [3, 7, 10],
        [-2, 2, 5],
      ],
      tune: [12, 15, 12, 8, 10, 15, 14, 10],
    },
    {
      bpm: 98,
      root: 47,
      prog: [
        [0, 3, 7],
        [1, 5, 8],
        [-4, 0, 3],
        [-5, -1, 2],
      ],
      tune: [12, 7, 13, 8, 12, 8, 11, 7],
    },
    {
      bpm: 120,
      root: 45,
      prog: [
        [0, 3, 7],
        [0, 3, 8],
        [-2, 2, 5],
        [-4, 0, 3],
      ],
      tune: [12, 10, 12, 15, 14, 10, 8, 7],
    },
    {
      bpm: 112,
      root: 53,
      prog: [
        [0, 4, 7],
        [-3, 0, 4],
        [5, 9, 12],
        [-5, -1, 2],
      ],
      tune: [12, 16, 12, 9, 17, 16, 14, 11],
    },
    {
      bpm: 128,
      root: 44,
      prog: [
        [0, 3, 7],
        [-4, 0, 3],
        [1, 5, 8],
        [-1, 2, 7],
      ],
      tune: [12, 19, 15, 12, 13, 17, 14, 11],
    },
  ];
  const SUNNY = {
    bpm: 126,
    root: 48,
    prog: [
      [0, 4, 7],
      [5, 9, 12],
      [-3, 0, 4],
      [7, 11, 14],
    ],
    tune: [16, 19, 17, 21, 16, 12, 14, 19],
  };
  const hz = (n) => 440 * 2 ** ((n - 69) / 12);
  let beatAt = 0,
    beatN = 0,
    heat = 0;
  function voice(type, n, t, len, vol, { cut = 0, det = 0, at = 0.01, to = 0 } = {}) {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(hz(n), t);
    if (to) o.frequency.exponentialRampToValueAtTime(hz(to), t + len);
    o.detune.value = det;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + at);
    g.gain.setValueAtTime(vol, t + Math.max(at, len * 0.55));
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    let q = o;
    if (cut) {
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = cut;
      o.connect(f);
      q = f;
    }
    q.connect(g).connect(band);
    o.start(t);
    o.stop(t + len + 0.02);
  }
  let hiss = null;
  function noise(t, len, vol, freq, type = 'highpass') {
    if (!hiss) {
      hiss = ac.createBuffer(1, ac.sampleRate * 0.4, ac.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = hiss;
    f.type = type;
    f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g).connect(band);
    s.start(t);
    s.stop(t + len);
  }
  const drum = (t, v = 1) => {
    voice('sine', 45, t, 0.32, 0.34 * v, { at: 0.004, to: 26 });
    noise(t, 0.06, 0.1 * v, 900, 'lowpass');
  };
  function music() {
    if (!ac || ac.state !== 'running' || !band) return;
    const w = world,
      on = save.set.sound && save.set.music !== false,
      quiet = state === 'paused' || state === 'pick';
    band.gain.setTargetAtTime(on ? (quiet ? 0.22 : state === 'over' ? 0.4 : 0.75) : 0, now(), 0.12);
    if (!on) return;
    const want =
      !w || (state !== 'play' && state !== 'reel')
        ? 0
        : (w.boss && !w.boss.dead) || w.mega || w.combo >= 7 || lord.near > 0.6
          ? 2
          : 1;
    const s = w?.mega?.k === 'grass' ? SUNNY : SONGS[(w ? w.act : 0) % 5],
      st = 60 / s.bpm / 4;
    if (beatAt < now()) beatAt = now() + 0.05;
    while (beatAt < now() + 0.22) {
      const t = beatAt,
        k = beatN % 16,
        bar = (beatN >> 4) % 4,
        ch = s.prog[bar],
        R = s.root;
      if (k % 4 === 0) heat = want;
      if (k === 0)
        for (const [i, n] of ch.entries())
          for (const d of [-7, 7])
            voice('sawtooth', R + n + (i ? 0 : -12), t, st * 16.5, 0.022 + (heat === 2 ? 0.008 : 0), {
              cut: heat === 2 ? 1100 : 650,
              det: d,
              at: st * 3,
            });
      if (heat === 0 && k % 4 === 0)
        voice('triangle', R + 24 + ch[(k / 4) % 3], t, st * 5, 0.045, { at: 0.01 });
      if (heat > 0) {
        if (k % 2 === 0)
          voice('sawtooth', R - 12 + ch[0] + (k === 6 || k === 14 ? 12 : 0), t, st * 1.7, 0.07, { cut: 420 });
        if ([0, 2, 3, 6, 8, 10, 11, 14].includes(k))
          voice('triangle', R + 12 + ch[(k * 5 + bar) % 3], t, st * 1.4, 0.035);
        if (k === 0 || k === 6 || k === 10) drum(t, k ? 0.6 : 1);
        if (k % 4 === 2) noise(t, 0.05, 0.022, 7000);
      }
      if (heat === 2) {
        if (k === 4 || k === 12) {
          noise(t, 0.17, 0.1, 1600);
          drum(t, 0.5);
        }
        if (k === 8 || k === 14 || k === 15) drum(t, 0.75);
        noise(t, 0.03, 0.016, 8000);
        if (k % 8 === 0) {
          const n = R + s.tune[bar * 2 + k / 8];
          for (const d of [-5, 5]) voice('sawtooth', n, t, st * 7.4, 0.036, { cut: 1700, det: d, at: 0.05 });
          voice('square', n - 12, t, st * 7.4, 0.014, { cut: 900, at: 0.05 });
        }
      }
      beatAt += st;
      beatN++;
    }
  }

  /* ---------- Scenery ---------- */
  const SCENES = [
    /* five themes of the same feed. line, bar and pic draw the faint posts behind; trend is the panel along the bottom */
    {
      bg: '#08090e',
      top: '#141724',
      line: '#1c1f2a',
      bar: '#20242f',
      pic: ['#171d2c', '#222b42'],
      near: '#2b3040',
      trend: ['#10121a', '#f3f5fb', '#8b92a6'],
    },
    {
      bg: '#151a35',
      top: '#232a52',
      line: '#262d52',
      bar: '#2a3159',
      pic: ['#202950', '#2e3a6e'],
      near: '#3b4579',
      trend: ['#1b2143', '#eef1ff', '#97a0cc'],
    },
    {
      bg: '#d5e6f3',
      top: '#eef6fc',
      line: '#c2d7e8',
      bar: '#c5d9e9',
      pic: ['#c0d8eb', '#a9cae3'],
      near: '#b2cde2',
      trend: ['#ffffff', '#171a2e', '#646c82'],
    },
    {
      bg: '#24112f',
      top: '#3a1c4b',
      line: '#3b2350',
      bar: '#41285a',
      pic: ['#3a1f55', '#563273'],
      near: '#613c7e',
      trend: ['#2c163a', '#ffeefa', '#b897cc'],
    },
    {
      bg: '#ffd9b0',
      top: '#fff0dc',
      line: '#f6c795',
      bar: '#f8cb9c',
      pic: ['#ffcb98', '#fcb576'],
      near: '#f0b47c',
      trend: ['#fffaf2', '#3a2417', '#8a6b50'],
    },
  ];
  const SHADES = [
    '#ff8a3d',
    '#7a5cf0',
    '#22a08a',
    '#2f8fce',
    '#e2508a',
    '#d99a1f',
    '#4b6bd6',
    '#e2402f',
    '#5a9e3d',
    '#6b7080',
    '#1f9ea8',
    '#8a5ad0',
    '#b0653a',
    '#c04a9a',
  ];
  const POSTS = (() => {
    const out = [];
    let who = null,
      n = -1;
    for (const l of $('slop').textContent.trim().split('\n')) {
      const t = l.trim();
      if (t[0] === '@') {
        const [name, at, face, few] = t
          .slice(1)
          .split(',')
          .map((q) => q.trim());
        who = { name, at: '@' + at, face, few: !!few, n: ++n, c: SHADES[n % SHADES.length] };
      } else if (t) out.push([who, t, 1 + ((out.length * 7) % 23) + 'h']);
    }
    return out;
  })();
  const PLAIN = POSTS.length;
  {
    let k = 0;
    for (const l of $('kinds').textContent.trim().split('\n')) {
      const [name, t, kind, ...args] = l.split('|').map((q) => q.trim()),
        by = (n) => POSTS.find((q) => q[0].name === n)[0];
      POSTS.push([
        by(name),
        t,
        1 + ((k++ * 5) % 23) + 'h',
        { kind, args, by: kind === 'quote' ? by(args[0]) : null },
      ]);
    }
  }
  const shuffled = (n, seed) => {
    const r = rng(seed),
      a = [...Array(n).keys()];
    for (let i = n; i-- > 1;) {
      const j = (r() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  function dealt(seed) {
    /* the order of posts: two plain ones, then one with something in it, and so on */
    const a = shuffled(PLAIN, seed),
      b = shuffled(POSTS.length - PLAIN, seed + 1),
      out = [];
    for (let i = 0, j = 0; i < a.length;) {
      out.push(a[i++]);
      if (i < a.length) j % 2 ? 0 : out.push(a[i++]);
      out.push(PLAIN + b[j++ % b.length]);
    }
    return out;
  }
  const DECK = dealt(7);
  const cv = $('c'),
    mx = cv.getContext('2d', { alpha: false }),
    low = document.createElement('canvas'),
    lx = low.getContext('2d', { alpha: false });
  let x = mx;
  const retro = () => save.set.retro;
  let drawn = new Map(); /* the newest pictures of posts; old ones are dropped */
  let S = 1,
    VW = 360,
    VH = 640,
    OX = 0,
    DY = 0,
    safeB = 0,
    art = {}; /* OX: left edge of the timeline */
  function widen() {
    /* never during a run: the width is part of the course */
    const k = innerWidth / innerHeight,
      on = k > 0.95,
      to = on ? Math.min(1500, Math.round(k * FULL)) : 360;
    if (to === W || ['ready', 'play', 'paused', 'count', 'fall', 'pick'].includes(state)) return;
    W = to;
    PLAINW = on ? 310 : 170;
    BIGW = on ? 320 : 214;
    PAIRW = on ? 264 : 170;
    STEPW = on ? 320 : 190;
    menuWorld = null;
    world = null;
  }
  const VER = () => 14e4 + W + (byHand() ? 0.5 : 0);
  let sized = '';
  function resize() {
    if (state !== 'over') widen();
    const w = innerWidth,
      h = innerHeight;
    let d = Math.min(devicePixelRatio || 1, retro() ? 3 : pace1.cap);
    const key = [retro(), d, W, Math.min(w / W, h / FULL).toFixed(4)].join();
    document.body.classList.toggle('retro', retro());
    if (key !== sized || retro()) {
      sized = key;
      art = {};
      drawn.clear();
      plan();
    } else {
      art.sky = null;
    }
    if (retro()) {
      /* a small picture, enlarged by a whole number */
      let s = Math.min(w / W, h / FULL);
      while (s * d < 3) d *= 2;
      const P = Math.floor(s * d);
      VW = Math.ceil((w * d) / P);
      VH = Math.ceil((h * d) / P);
      cv.width = VW * P;
      cv.height = VH * P;
      low.width = VW;
      low.height = VH;
      S = 1;
      x = lx;
      OX = Math.round((VW - W) / 2);
      return;
    }
    x = mx;
    if (cv.width !== Math.round(w * d)) cv.width = Math.round(w * d);
    if (cv.height !== Math.round(h * d)) cv.height = Math.round(h * d);
    const s = Math.min(w / W, h / FULL);
    S = s * d;
    VW = w / s;
    VH = h / s;
    OX = (VW - W) / 2;
  }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function bake(w, h, draw, o = {}) {
    /* draw large, keep one sample per pixel: hard edges, no blur */
    const K = 5,
      big = document.createElement('canvas'),
      c = document.createElement('canvas');
    w = Math.max(1, Math.ceil(w));
    h = Math.max(1, Math.ceil(h));
    big.width = w * K;
    big.height = h * K;
    c.width = w;
    c.height = h;
    const b = big.getContext('2d'),
      g = c.getContext('2d', { willReadFrequently: true });
    b.scale(K, K);
    draw(b);
    g.imageSmoothingEnabled = false;
    g.drawImage(big, 0, 0, w, h);
    const im = g.getImageData(0, 0, w, h),
      p = im.data,
      src = o.line ? p.slice() : null;
    for (let i = 0; i < w * h; i++) {
      const q = i * 4;
      if (o.dither) {
        const n = (BAYER[((i % w) % 4) + (((i / w) | 0) % 4) * 4] + 0.5) / 16;
        for (let k = 0; k < 3; k++) p[q + k] = Math.min(255, Math.floor(p[q + k] / 22 + n) * 22);
      } else p[q + 3] = p[q + 3] > 110 ? 255 : 0;
      if (o.line && src[q + 3] <= 110) {
        const X = i % w,
          Y = (i / w) | 0;
        if (
          (X && src[q - 1] > 110) ||
          (X < w - 1 && src[q + 7] > 110) ||
          (Y && src[q - w * 4 + 3] > 110) ||
          (Y < h - 1 && src[q + w * 4 + 3] > 110)
        ) {
          p[q] = 34;
          p[q + 1] = 24;
          p[q + 2] = 48;
          p[q + 3] = 255;
        }
      }
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  function onto(g, f) {
    const o = x;
    x = g;
    try {
      f();
    } finally {
      x = o;
    }
  }
  function sheet(w, h, draw, o) {
    if (retro()) return bake(w, h, draw, o);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * S));
    c.height = Math.max(1, Math.round(h * S));
    const g = c.getContext('2d');
    g.scale(c.width / w, c.height / h);
    draw(g);
    return c;
  }
  function dot(g, a, b, r) {
    g.beginPath();
    g.arc(a, b, r, 0, TAU);
    g.fill();
  }
  function box(g, a, b, w, h, r) {
    g.beginPath();
    g.roundRect(a, b, w, h, r);
    g.fill();
  }
  function heart(g, a, b, q) {
    g.beginPath();
    g.moveTo(a, b + q);
    g.bezierCurveTo(a - q * 2, b - q * 0.3, a - q * 0.9, b - q * 1.4, a, b - q * 0.4);
    g.bezierCurveTo(a + q * 0.9, b - q * 1.4, a + q * 2, b - q * 0.3, a, b + q);
    g.fill();
  }
  function bubble(g, a, b, w, h) {
    box(g, a, b, w, h, h * 0.4);
    g.beginPath();
    g.moveTo(a + w * 0.22, b + h - 1);
    g.lineTo(a + w * 0.16, b + h * 1.35);
    g.lineTo(a + w * 0.48, b + h - 1);
    g.fill();
  }

  /* ---------- The painted world: five places, five bosses. Everything is painted once and then moved. ---------- */
  const PLACES = [
    {
      top: '#2b3f96',
      mid: '#16205a',
      low: '#090d2a',
      far: '#22327e',
      near: '#1a2768',
      lit: '#4661c4',
      dust: '#9fb4ff',
    },
    {
      top: '#5a2391',
      mid: '#2c0f55',
      low: '#110524',
      far: '#43196f',
      near: '#200a40',
      lit: '#4fd6b0',
      dust: '#7dffd4',
    },
    {
      top: '#a03a17',
      mid: '#4d1614',
      low: '#1a070d',
      far: '#66201a',
      near: '#2c0c10',
      lit: '#ff9a3d',
      dust: '#ffc46b',
    },
    {
      top: '#5aa5dd',
      mid: '#2d67ae',
      low: '#17356f',
      far: '#6fb2e2',
      near: '#8cc6ec',
      lit: '#d8f1ff',
      dust: '#ffffff',
    },
    {
      top: '#401687',
      mid: '#1a0746',
      low: '#050213',
      far: '#33117a',
      near: '#5a2ab0',
      lit: '#ff7ae3',
      dust: '#ffffff',
    },
  ];
  const PH = 900; /* a layer repeats after this much height */
  function plate(a, l) {
    return (art['pl' + a + l] ??= (() => {
      const k = Math.min(S, W > 400 ? 1.6 : 3),
        c = document.createElement('canvas');
      c.width = Math.ceil(W * k);
      c.height = PH * k;
      const g = c.getContext('2d'),
        r = rng(a * 77 + l * 13 + 5),
        p = PLACES[a],
        n = Math.max(1, W / 360);
      g.scale(c.width / W, c.height / PH);
      g.lineCap = g.lineJoin = 'round';
      const thrice = (y, f) => {
          for (const o of [-PH, 0, PH]) {
            if (y + o < -260 || y + o > PH + 260) continue;
            g.save();
            g.translate(0, y + o);
            f();
            g.restore();
          }
        },
        put = (count, f) => {
          for (let i = 0; i < count; i++) {
            const X = r() * W,
              Y = ((i + r() * 0.6) / count) * PH,
              q = [r(), r(), r(), r(), r(), r()];
            thrice(Y, () => {
              g.save();
              g.translate(X, 0);
              f(q, i, X);
              g.restore();
            });
          }
        };
      const wall = (amp, base, c) => {
        for (const s of [0, 1]) {
          g.fillStyle = c;
          g.beginPath();
          const e = (y) =>
            base +
            amp *
              (Math.sin((y / PH) * TAU * 2 + s * 2) +
                0.6 * Math.sin((y / PH) * TAU * 5 + s) +
                0.35 * Math.sin((y / PH) * TAU * 11 + s * 3));
          g.moveTo(s ? W + 2 : -2, -2);
          for (let y = -2; y <= PH + 2; y += 9) g.lineTo(s ? W - e(y) : e(y), y);
          g.lineTo(s ? W + 2 : -2, PH + 2);
          g.fill();
        }
      };
      const gear = (R, t, c, h) => {
        g.fillStyle = c;
        g.beginPath();
        for (let i = 0; i < t * 4; i++) {
          const u = (i / (t * 4)) * TAU,
            q = i % 4 < 2 ? R : R * 0.82;
          g.lineTo(Math.cos(u) * q, Math.sin(u) * q);
        }
        g.fill();
        g.fillStyle = h;
        dot(g, 0, 0, R * 0.5);
        g.fillStyle = c;
        dot(g, 0, 0, R * 0.2);
      };
      if (a === 0) {
        /* floating islands of old phones, and lanterns */
        if (!l)
          put(5 * n, (q) => {
            g.rotate((q[0] - 0.5) * 0.7);
            const w = 70 + q[1] * 70,
              h = w * 1.7;
            g.fillStyle = p.far;
            box(g, -w / 2, -h / 2, w, h, 14);
            g.globalAlpha = 0.35;
            g.fillStyle = p.lit;
            box(g, -w / 2 + 9, -h / 2 + 14, w - 18, h * 0.3, 6);
            for (let i = 0; i < 4; i++)
              box(
                g,
                -w / 2 + 9,
                -h / 2 + h * 0.42 + i * h * 0.12,
                (w - 18) * (0.5 + q[i] * 0.5),
                h * 0.05,
                3,
              );
          });
        else
          put(4 * n, (q) => {
            const w = 60 + q[0] * 80;
            g.fillStyle = p.near;
            g.beginPath();
            g.moveTo(-w, 0);
            g.quadraticCurveTo(-w * 0.6, 20, -w * 0.35, w * 0.5);
            g.lineTo(-w * 0.1, w * 0.8);
            g.lineTo(w * 0.15, w * 0.45);
            g.quadraticCurveTo(w * 0.7, 24, w, 0);
            g.fill();
            g.fillStyle = '#26357f';
            g.beginPath();
            g.ellipse(0, 0, w, w * 0.17, 0, 0, TAU);
            g.fill();
            for (let i = 0; i < 4; i++) {
              const h = 20 + q[i + 1] * 46,
                X = -w * 0.6 + i * w * 0.36;
              g.fillStyle = p.near;
              box(g, X, -h, w * 0.24, h + 4, 4);
              g.fillStyle = 'rgba(255,205,110,.55)';
              for (let y = -h + 8; y < -8; y += 11) g.fillRect(X + w * 0.07, y, w * 0.1, 4);
            }
          });
      }
      if (a === 1) {
        /* a cave with glowing mushrooms */
        if (!l) {
          wall(26, 46, p.far);
          put(6 * n, (q) => {
            g.fillStyle = p.far;
            const w = 16 + q[0] * 20;
            g.beginPath();
            g.moveTo(-w, -90);
            g.lineTo(w, -90);
            g.lineTo(0, 30 + q[1] * 90);
            g.fill();
          });
        } else {
          wall(13, 14, p.near);
          for (let i = 0; i < 9; i++) {
            const s = i % 2,
              Y = ((i + r() * 0.5) / 9) * PH,
              z = 0.7 + r() * 0.8;
            thrice(Y, () => {
              g.translate(s ? W - 24 : 24, 0);
              g.scale(s ? -z : z, z);
              g.rotate(0.5);
              const f = g.createRadialGradient(0, -26, 2, 0, -26, 44);
              f.addColorStop(0, 'rgba(79,214,176,.4)');
              f.addColorStop(1, 'rgba(79,214,176,0)');
              g.fillStyle = f;
              g.fillRect(-46, -72, 92, 92);
              g.fillStyle = '#8fe6cf';
              box(g, -3.5, -24, 7, 30, 3);
              g.fillStyle = '#2fae8c';
              g.beginPath();
              g.ellipse(0, -22, 20, 17, 0, Math.PI, TAU);
              g.fill();
              g.fillStyle = '#b8ffe9';
              dot(g, -8, -28, 2.6);
              dot(g, 3, -33, 3);
              dot(g, 10, -26, 2);
            });
          }
        }
      }
      if (a === 2) {
        /* pipes, gears and fire */
        if (!l)
          put(5 * n, (q, i) => {
            gear(40 + q[0] * 60, 8 + ((q[1] * 6) | 0), p.far, '#4d1614');
          });
        else {
          for (const s of [0, 1]) {
            const X = s ? W - 26 : 0;
            g.fillStyle = p.near;
            g.fillRect(X, 0, 26, PH);
            g.fillStyle = '#46151a';
            g.fillRect(X + (s ? 16 : 4), 0, 5, PH);
          }
          for (let i = 0; i < 7; i++) {
            const s = i % 2,
              Y = ((i + 0.5) / 7) * PH;
            thrice(Y, () => {
              g.translate(s ? W - 18 : 18, 0);
              const f = g.createRadialGradient(0, 0, 4, 0, 0, 60);
              f.addColorStop(0, 'rgba(255,154,61,.5)');
              f.addColorStop(1, 'rgba(255,154,61,0)');
              g.fillStyle = f;
              g.fillRect(-60, -60, 120, 120);
              g.fillStyle = '#46151a';
              box(g, -23, -20, 46, 40, 8);
              g.fillStyle = '#ff9a3d';
              box(g, -15, -12, 30, 24, 5);
              g.fillStyle = '#ffe08a';
              box(g, -10, -2, 20, 14, 4);
              g.fillStyle = '#46151a';
              for (const o of [-8, 0, 8]) g.fillRect(o - 1.5, -12, 3, 24);
            });
          }
        }
      }
      if (a === 3) {
        /* clouds, and towers of servers in them */
        if (!l)
          put(3 * n, (q) => {
            g.globalAlpha = 0.45;
            g.fillStyle = '#3f7cc2';
            const w = 44 + q[0] * 30;
            box(g, -w / 2, -130, w, 260, 6);
            for (let y = -120; y < 120; y += 17) {
              g.fillStyle = '#2d67ae';
              box(g, -w / 2 + 5, y, w - 10, 11, 3);
              g.fillStyle = q[(((y + 120) / 17) % 5) | 0] > 0.5 ? '#9dffc9' : '#ffd98a';
              g.fillRect(w / 2 - 14, y + 4, 4, 3);
            }
          });
        put((l ? 4 : 5) * n, (q) => {
          g.globalAlpha = l ? 0.3 : 0.38;
          g.fillStyle = l ? p.near : p.far;
          const z = 1 + q[0] * 1.1;
          for (const [X, Y, R] of [
            [-44, 8, 22],
            [-16, -8, 32],
            [20, -4, 28],
            [48, 10, 18],
          ])
            dot(g, X * z, Y * z, R * z);
          box(g, -62 * z, 6 * z, 126 * z, 24 * z, 12 * z);
        });
      }
      if (a === 4) {
        /* stars, a ringed planet, crystals */
        if (!l) {
          for (let i = 0; i < 90 * n; i++) {
            g.globalAlpha = 0.25 + r() * 0.6;
            g.fillStyle = r() < 0.8 ? '#fff' : '#ffc9f3';
            dot(g, r() * W, r() * PH, 0.5 + r() * 1.2);
          }
          g.globalAlpha = 1;
          put(2 * n, (q) => {
            const R = 36 + q[0] * 36,
              f = g.createRadialGradient(-R * 0.4, -R * 0.4, 2, 0, 0, R * 1.1);
            f.addColorStop(0, q[1] > 0.5 ? '#7a45d8' : '#b23a96');
            f.addColorStop(1, '#1f0850');
            g.fillStyle = f;
            dot(g, 0, 0, R);
            g.strokeStyle = 'rgba(255,180,240,.3)';
            g.lineWidth = 5;
            g.beginPath();
            g.ellipse(0, 0, R * 1.65, R * 0.36, -0.35, 0, TAU);
            g.stroke();
          });
        } else
          put(6 * n, (q) => {
            g.rotate(q[0] * TAU);
            g.globalAlpha = 0.5;
            const h = 26 + q[1] * 34;
            poly(g, '#4a1fa0', 0, -h, 11, -h * 0.3, 6, h * 0.7, -6, h * 0.7, -11, -h * 0.3);
            poly(g, '#7d4be0', 0, -h, 11, -h * 0.3, 2, -h * 0.2);
          });
      }
      return c;
    })());
  }
  function scenery(a) {
    return (art['sc' + a] ??= (() => {
      /* sky, both layers and the glitter in one solid picture: one draw per frame, so phones stay smooth */
      const k = Math.min(S, W > 400 ? 1.6 : 3),
        c = document.createElement('canvas'),
        p = PLACES[a],
        r = rng(a + 40);
      c.width = Math.round(W * k);
      c.height = Math.round(PH * k);
      const g = c.getContext('2d', { alpha: false });
      g.scale(c.width / W, c.height / PH);
      const f = g.createLinearGradient(0, 0, 0, PH);
      [p.top, p.mid, p.low, p.mid, p.top].forEach((q, i) => f.addColorStop(i / 4, q));
      g.fillStyle = f;
      g.fillRect(0, 0, W, PH);
      for (const l of [0, 1]) {
        const q = plate(a, l);
        g.drawImage(q, 0, 0, W, PH);
        q.width = 0;
        delete art['pl' + a + l];
      }
      g.fillStyle = p.dust;
      for (let i = 0; i < (34 * W) / 360; i++) {
        g.globalAlpha = 0.12 + r() * 0.3;
        dot(g, r() * W, 6 + r() * (PH - 12), 0.8 + r() * 1.3);
      }
      return c;
    })());
  }
  function backdrop(a, cam) {
    const p = PLACES[a % 5],
      c = scenery(a % 5);
    if (VW > W + 1) {
      x.fillStyle = p.low;
      x.fillRect(0, 0, VW, VH);
    }
    /* pixel for pixel where it can be, which costs a phone almost nothing */
    x.save();
    x.setTransform(1, 0, 0, 1, 0, DY);
    const z = (W * S) / c.width,
      one = c.height * z,
      X = Math.round(OX * S),
      same = Math.abs(z - 1) < 0.003;
    for (let y = Math.round(((cam * 0.2 * S) % one) - one); y < VH * S; y += same ? c.height : one)
      if (y > -one) same ? x.drawImage(c, X, y) : x.drawImage(c, X, y, W * S, one + 1);
    x.restore();
    if (save.set.calm) return;
    x.fillStyle = p.dust;
    const up = a % 5 === 2 || a % 5 === 1 ? -1 : 1;
    x.globalAlpha = 0.4;
    for (let i = 0; i < 7; i++) {
      const u = (i * 0.618) % 1,
        s = 14 + ((i * 7) % 22),
        m = ((((i * 113 + clock * s * up + cam * (0.35 + u * 0.3)) % (VH + 20)) + VH + 20) % (VH + 20)) - 10;
      x.fillRect(OX + u * W + Math.sin(clock * 0.6 + i) * 14, m, 2, 2);
    }
    x.globalAlpha = 1;
  }
  const RIM = '#170b26';
  function ball(g, X, Y, rx, ry, a, b, edge = 4) {
    const f = g.createRadialGradient(X - rx * 0.35, Y - ry * 0.5, rx * 0.1, X, Y, Math.max(rx, ry) * 1.15);
    f.addColorStop(0, a);
    f.addColorStop(1, b);
    g.fillStyle = f;
    g.beginPath();
    g.ellipse(X, Y, rx, ry, 0, 0, TAU);
    g.fill();
    if (edge) {
      g.strokeStyle = RIM;
      g.lineWidth = edge;
      g.stroke();
    }
  }
  const shape = (g, fill, line, ...p) => {
    g.beginPath();
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    if (line) {
      g.strokeStyle = RIM;
      g.lineWidth = line;
      g.stroke();
    }
  };
  const vert = (g, y0, y1, ...c) => {
    const f = g.createLinearGradient(0, y0, 0, y1);
    c.forEach((q, i) => f.addColorStop(i / (c.length - 1), q));
    return f;
  };
  const crownOn = (g, y, s = 1) => {
    g.save();
    g.translate(0, y);
    g.scale(s, s);
    shape(
      g,
      vert(g, -30, 8, '#fff1a8', '#ffc628', '#c97a12'),
      4,
      -32,
      8,
      -38,
      -20,
      -20,
      -6,
      -11,
      -28,
      0,
      -9,
      11,
      -28,
      20,
      -6,
      38,
      -20,
      32,
      8,
    );
    g.fillStyle = '#ff2d63';
    dot(g, 0, 0, 4.5);
    g.fillStyle = '#4fd6ff';
    dot(g, -19, 2, 3);
    dot(g, 19, 2, 3);
    g.restore();
  };
  const brows = (g, x0, y0, w, c = RIM) => {
    g.strokeStyle = c;
    g.lineWidth = 8;
    g.lineCap = 'round';
    for (const s of [-1, 1]) trail(g, s * (x0 + w), y0 - 9, s * (x0 - w * 0.7), y0 + 4);
  };
  const PAINT = [
    (g) => {
      /* The Reply King: an angry speech bubble with a crown */
      for (const s of [-1, 1]) {
        g.save();
        g.translate(s * 72, 24);
        g.scale(s, 1);
        ball(g, 0, 0, 15, 13, '#ffb0bd', '#d5304f');
        g.strokeStyle = RIM;
        g.lineWidth = 13;
        g.lineCap = 'round';
        trail(g, 6, -6, 14, -28);
        g.strokeStyle = '#ff8a9d';
        g.lineWidth = 7;
        trail(g, 6, -6, 14, -28);
        g.restore();
      }
      g.beginPath();
      g.roundRect(-64, -42, 128, 82, 34);
      g.moveTo(-28, 38);
      g.lineTo(-40, 64);
      g.lineTo(-2, 39);
      g.fillStyle = vert(g, -42, 60, '#ff8fa0', '#ee3355', '#a3123a');
      g.lineWidth = 9;
      g.strokeStyle = RIM;
      g.stroke();
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.28)';
      box(g, -48, -35, 96, 11, 6);
      g.fillStyle = RIM;
      g.beginPath();
      g.roundRect(-30, 15, 60, 17, 8);
      g.fill();
      g.fillStyle = '#fff';
      for (let i = 0; i < 5; i++) poly(g, '#fff', -26 + i * 11, 15, -16 + i * 11, 15, -21 + i * 11, 23);
      brows(g, 22, -20, 12);
      g.strokeStyle = '#ffd34d';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(22, -2, 16, 0, TAU);
      g.stroke();
      trail(g, 36, 8, 42, 30);
      crownOn(g, -46);
    },
    (g) => {
      /* The Funnel Baron: brass, a moustache and a top hat */
      shape(
        g,
        vert(g, -30, 66, '#ffe58a', '#f0a51e', '#8a4a0c'),
        5,
        -70,
        -30,
        70,
        -30,
        22,
        30,
        16,
        66,
        -16,
        66,
        -22,
        30,
      );
      shape(g, 'rgba(255,255,255,.3)', 0, -58, -24, -34, -24, -12, 24, -18, 28);
      g.beginPath();
      g.ellipse(0, -30, 72, 13, 0, 0, TAU);
      g.fillStyle = '#b8690f';
      g.fill();
      g.lineWidth = 5;
      g.strokeStyle = RIM;
      g.stroke();
      g.fillStyle = RIM;
      g.beginPath();
      g.roundRect(-34, -78, 68, 46, 6);
      g.fill();
      g.beginPath();
      g.ellipse(0, -34, 50, 9, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#3d2560';
      box(g, -30, -74, 60, 36, 4);
      g.fillStyle = '#e2304f';
      g.fillRect(-32, -48, 64, 9);
      coin(g, 0, -44, 0);
      g.lineWidth = 0;
      g.fillStyle = '#5b2c0a';
      g.beginPath();
      g.moveTo(0, 8);
      g.bezierCurveTo(-14, -4, -30, 4, -44, -6);
      g.bezierCurveTo(-42, 20, -14, 24, 0, 13);
      g.bezierCurveTo(14, 24, 42, 20, 44, -6);
      g.bezierCurveTo(30, 4, 14, -4, 0, 8);
      g.fill();
      for (const s of [-1, 1]) {
        g.save();
        g.translate(s * 76, -2);
        g.rotate(s * 0.5);
        ball(g, 0, 0, 12, 15, '#ffe58a', '#c97a12');
        g.restore();
      }
    },
    (g) => {
      /* The Hype Hydra: three heads, one pitch */
      ball(g, 0, 54, 56, 20, '#2fae6d', '#0c4a35');
      for (const [X, Y, z, c, d] of [
        [-50, -10, 0.82, '#8dffb6', '#1c9a5b'],
        [50, -10, 0.82, '#8dffb6', '#1c9a5b'],
        [0, -26, 1.05, '#c8ff8a', '#3bb32e'],
      ]) {
        g.lineCap = 'round';
        g.strokeStyle = RIM;
        g.lineWidth = 26 * z;
        g.beginPath();
        g.moveTo(X * 0.3, 52);
        g.quadraticCurveTo(X * 1.2, 30, X, Y + 8);
        g.stroke();
        g.strokeStyle = d;
        g.lineWidth = 18 * z;
        g.stroke();
        g.save();
        g.translate(X, Y);
        g.scale(z, z);
        for (const s of [-1, 1]) shape(g, '#ffd34d', 3, s * 12, -18, s * 25, -42, s * 24, -12);
        ball(g, 0, 0, 29, 24, c, d);
        g.fillStyle = RIM;
        box(g, -17, 7, 34, 11, 5);
        for (let i = 0; i < 4; i++) poly(g, '#fff', -15 + i * 8, 7, -8 + i * 8, 7, -11.5 + i * 8, 13);
        brows(g, 9, -15, 7);
        g.restore();
      }
    },
    (g) => {
      /* The Algorithm: an eye in a brass machine */
      for (let i = 0; i < 7; i++) {
        const a = 0.35 + i * 0.4;
        g.strokeStyle = RIM;
        g.lineWidth = 11;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(Math.cos(a) * 50, Math.sin(a) * 50);
        g.quadraticCurveTo(
          Math.cos(a) * 70,
          Math.sin(a) * 66 + 8,
          Math.cos(a) * 66 + (i % 2 ? 9 : -9),
          Math.sin(a) * 74,
        );
        g.stroke();
        g.strokeStyle = i % 2 ? '#4fb8f0' : '#7a5cf0';
        g.lineWidth = 5.5;
        g.stroke();
      }
      g.beginPath();
      for (let i = 0; i < 48; i++) {
        const u = (i / 48) * TAU,
          q = i % 4 < 2 ? 64 : 55;
        g.lineTo(Math.cos(u) * q, Math.sin(u) * q);
      }
      g.closePath();
      g.fillStyle = vert(g, -64, 64, '#ffe9a0', '#d99a1f', '#7a430d');
      g.fill();
      g.strokeStyle = RIM;
      g.lineWidth = 5;
      g.stroke();
      ball(g, 0, 0, 47, 47, '#33457f', '#0c1436');
      ball(g, 0, 0, 38, 38, '#ffffff', '#a9cdf0', 3);
      g.strokeStyle = 'rgba(226,48,79,.5)';
      g.lineWidth = 1.8;
      for (let i = 0; i < 9; i++) {
        const u = i * 0.7;
        trail(g, Math.cos(u) * 36, Math.sin(u) * 36, Math.cos(u + 0.1) * 28, Math.sin(u + 0.1) * 28);
      }
      for (const s of [-1, 1]) {
        g.fillStyle = '#ff3b5c';
        dot(g, s * 58, 0, 4.5);
      }
    },
    (g) => {
      /* The Feed Titan: a giant's head made of posts */
      for (const s of [-1, 1]) shape(g, '#4f1aa6', 4, s * 40, -36, s * 76, -72, s * 66, -14);
      shape(
        g,
        vert(g, -52, 62, '#a06bff', '#5b22c4', '#26075e'),
        6,
        -58,
        -40,
        -28,
        -56,
        28,
        -56,
        58,
        -40,
        68,
        4,
        46,
        40,
        24,
        60,
        -24,
        60,
        -46,
        40,
        -68,
        4,
      );
      for (const [X, Y, w, u] of [
        [-30, -40, 38, -0.12],
        [24, -42, 42, 0.1],
        [-48, 22, 32, 0.3],
        [46, 24, 32, -0.3],
        [0, 50, 34, 0],
      ]) {
        g.save();
        g.translate(X, Y);
        g.rotate(u);
        g.fillStyle = RIM;
        box(g, -w / 2 - 2, -9, w + 4, 19, 5);
        g.fillStyle = '#fff';
        box(g, -w / 2, -7, w, 15, 4);
        g.fillStyle = ['#ff5a70', '#7cc4ff', '#ffd34d'][Math.abs(X) % 3];
        dot(g, -w / 2 + 6, 0, 3.4);
        g.fillStyle = '#aab4c0';
        g.fillRect(-w / 2 + 12, -3, w * 0.5, 2.5);
        g.fillRect(-w / 2 + 12, 2, w * 0.35, 2.5);
        g.restore();
      }
      g.fillStyle = RIM;
      box(g, -32, 14, 64, 22, 7);
      for (let i = 0; i < 5; i++) {
        poly(g, '#c9ff70', -29 + i * 12, 14, -19 + i * 12, 14, -24 + i * 12, 23);
        poly(g, '#c9ff70', -23 + i * 12, 36, -13 + i * 12, 36, -18 + i * 12, 27);
      }
      brows(g, 25, -28, 14, '#c9ff70');
    },
  ];
  const bossArt = (k) =>
    (art['boss' + k] ??= sheet(200, 180, (g) => {
      g.translate(100, 92);
      PAINT[k](g);
    }));
  /* How the fights look. Everything that repeats is painted once. */
  function bossCard(g, q) {
    /* a post in a boss's own feed; it takes the size of the post it replaces */
    const k = (q.n / 10) | 0,
      t = (q.n % 10) - 1,
      { w, h } = q,
      big = h > 88,
      over = t === 3,
      T = (...z) => say(g, false, ...z),
      who = by('Skill Issue Guy');
    const bg = over
        ? '#d9dde3'
        : [
            ['#fff', '#ffeae5', '#ffc4ba'],
            ['#fff3c4', '#ffe08a', '#ffc23d'],
            ['#123d2c', '#135237', '#0f7a45'],
            ['#141b3c', '#1a2358', '#3a1450'],
            ,
            ['#0f1420', '#141a2a', '#2a0f1c'],
            ['#efe9ff', '#ddd0ff', '#c3a8ff'],
            ['#e6fbff', '#c5f1fa', '#9fe4f5'],
            ['#1b1d2a', '#20182e', '#3a1230'],
            ['#ffffff', '#e8f3ff', '#cfe3fb'],
            ['#e6f6ff', '#c4e6fa', '#8fcdf0'],
            q.text[0] === '^' ? ['#fff6d0', '#ffe79a', '#ffd04d'] : ['#3a2170', '#2c1660', '#220c4d'],
            ['#ffe9d6', '#ffc89a', '#ff9a5c'],
            ['#0f3a30', '#0a2f27', '#06201a'],
          ][k][t],
      ink = over ? '#5a6472' : [2, 3, 5, 8, 13].includes(k) || (k === 11 && q.text[0] !== '^') ? '#fff' : INK;
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const z = big ? Math.min(20, w > 300 ? 20 : 16) : t === 2 && !over ? 10.6 : TYPE,
      X = k === 0 ? LEFT : 10,
      room = w - X - 10,
      up = q.text[0] === '^',
      l = folded(up ? q.text.slice(1) : q.text, z, room / 1.04);
    let y = k === 0 ? 27 : k === 1 ? 28 : 29;
    if (big) y += 8;
    const write = (c, wt) =>
      l
        .slice(0, Math.max(1, Math.floor((h - y + z * 0.7) / (z * 1.24))))
        .forEach((s, i) => T(s, X, y + i * z * 1.24, z, wt, c, { room }));
    if (k === 0) {
      avatar(g, 17, 18, 11, { ...who, face: t === 0 ? 'flat' : t === 3 ? 'cry' : 'flat' });
      if (!over && t) {
        g.strokeStyle = '#a3123a';
        g.lineWidth = 2.2;
        g.lineCap = 'round';
        trail(g, 10, 12.5, 15, 15.5);
        trail(g, 24, 12.5, 19, 15.5);
      }
      T('Well Actually Guy', LEFT, 10, 9.2, 800, INK, { room: w - LEFT - 8 });
      T(
        t === 2 ? 'to himself, loudly' : 'replying to himself',
        LEFT,
        19.2,
        7.6,
        600,
        t === 2 ? '#a3123a' : '#1d6fb8',
        { room: w - LEFT - 8 },
      );
      y += 3;
      g.fillStyle = t === 2 ? '#e2304f' : EDGE;
      g.fillRect(15.6, 31, 2, h);
      write(ink, t === 2 ? 900 : over ? 500 : 600);
      if (t === 2) {
        g.strokeStyle = '#e2304f';
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(1.5, 1.5, w - 3, h - 3, 9);
        g.stroke();
      }
    } else if (k === 1) {
      g.fillStyle = over ? '#8b95a3' : '#d5263c';
      g.fillRect(0, 0, w, 17);
      T(over ? 'OFFER OVER' : 'OFFER ENDS IN 00:0' + (3 - t), 10, 9, 8.6, 800, '#fff', { room: w - 20 });
      g.fillStyle = '#ffd34d';
      if (!over) dot(g, w - 13, 8.5, 4.5);
      write(ink, 900);
      if (big && !over) {
        g.fillStyle = '#1f9d55';
        box(g, 10, h - 30, w - 20, 21, 6);
        T('BUY NOW', w / 2, h - 19, 11, 900, '#fff', { al: 'center' });
      }
    } else if (k === 2) {
      g.fillStyle = over ? '#8b95a3' : '#8dffb6';
      box(g, 9, 6, 46, 12, 6);
      T('LAUNCH', 32, 12.4, 8, 900, '#0c3a26', { al: 'center' });
      if (!over) {
        g.save();
        g.translate(w - 20, h * 0.5);
        g.rotate(0.6);
        g.globalAlpha = 0.9;
        poly(g, '#ff8a3d', -4, 10, 0, 20, 4, 10);
        poly(g, '#fff', 0, -15, 6, -3, 5, 11, -5, 11, -6, -3);
        g.fillStyle = '#2fae6d';
        dot(g, 0, -2, 2.6);
        g.restore();
      }
      write(ink, 800);
    } else if (k > 4) BLOOK[k - 5](g, w, h, { over, t, big, up, ink, T, write });
    else {
      g.fillStyle = over ? '#8b95a3' : '#7cc4ff';
      g.beginPath();
      g.ellipse(17, 12, 8, 5, 0, 0, TAU);
      g.fill();
      g.fillStyle = over ? '#d9dde3' : '#0b0f2a';
      dot(g, 17, 12, 2.8);
      T(over ? 'Signed out' : 'For you', 29, 12.4, 8.6, 800, over ? '#5a6472' : '#9ed3ff');
      write(ink, 700);
    }
  }
  const BLOOK = [
    (g, w, h, { over, up, T, write }) => {
      const c = over ? '#8b95a3' : up ? '#2fce7f' : '#ff4964';
      g.globalAlpha = 0.3;
      for (let i = 0; i < w / 13; i++) {
        const u = up ? (i * 13) / w : 1 - (i * 13) / w,
          y = h - 6 - u * h * 0.55 + ((i * 7) % 5) * 2.4;
        g.fillStyle = (i * 5) % 7 < 2 === up ? '#ff4964' : '#2fce7f';
        g.fillRect(i * 13 + 4, y - 9, 6, 14);
        g.fillRect(i * 13 + 6.4, y - 14, 1.4, 24);
      }
      g.globalAlpha = 1;
      g.fillStyle = c;
      g.fillRect(0, 0, w, 17);
      T(over ? 'BTC back' : up ? 'BTC  +99%' : 'BTC  -99%', 10, 9, 8.8, 800, over || up ? '#06331e' : '#fff');
      T(over ? '' : up ? 'Moon' : 'R.I.P.', w - 10, 9, 8.8, 800, up ? '#06331e' : '#fff', { al: 'right' });
      write(over ? INK : '#fff', 800);
    },
    (g, w, h, { over, T, write }) => {
      g.fillStyle = over ? '#8b95a3' : '#6b46d6';
      box(g, 8, 8.5, 12, 9, 2.5);
      g.strokeStyle = over ? '#8b95a3' : '#6b46d6';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(14, 8.5, 3.6, Math.PI, 0);
      g.stroke();
      T('Padlock Prophet', 25, 12.6, 8.8, 800, INK, { room: w - 34 });
      write(INK, over ? 600 : 700);
    },
    (g, w, h, { over, t, T, write }) => {
      g.fillStyle = over ? '#8b95a3' : '#1590ad';
      box(g, 8, 6, 15, 12, 4);
      g.fillStyle = '#fff';
      dot(g, 12.5, 12, 1.8);
      dot(g, 18.5, 12, 1.8);
      const n = (((w * 7 + h * 3) % 89) + 2) | 0;
      T(`Agent ${n}`, 28, 12.4, 8.8, 800, INK);
      T(`for agent ${n + 1}`, w - 9, 12.4, 7.6, 600, '#3d6b78', { al: 'right' });
      write(INK, 700);
    },
    (g, w, h, { over, T, write }) => {
      ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
        g.fillStyle = over ? '#8b95a3' : c;
        dot(g, 12 + i * 10, 11, 3);
      });
      T('vibes.js', w - 10, 11.4, 8, 600, over ? '#5a6472' : '#9a90c8', { al: 'right' });
      if (!over) {
        g.fillStyle = '#ff7ae3';
        g.fillRect(0, 18, 3, h);
      }
      write(over ? INK : '#a8ffcf', 700);
    },
    (g, w, h, { over, big, T, write }) => {
      avatar(g, 14, 13, 8, { ...by('Enthusiast CEO'), face: 'grin' });
      T('Thought Leader', 26, 9.6, 8.8, 800, INK, { room: w - 34 });
      T('1st. Humbled.', 26, 18.4, 7.2, 600, '#54708f', { room: w - 34 });
      g.fillStyle = over ? '#8b95a3' : '#1f6fc4';
      g.fillRect(0, h - 3, w, 3);
      write(INK, 700);
      if (big) T('...see more', w - 10, h - 12, 8.4, 700, '#1f6fc4', { al: 'right' });
    },
    (g, w, h, { over, t, T, write }) => {
      g.strokeStyle = over ? '#8b95a3' : '#1d5f96';
      g.lineWidth = 3;
      g.setLineDash([3, 3]);
      g.beginPath();
      g.arc(15, 12, 6, 0, TAU);
      g.stroke();
      g.setLineDash([]);
      T('The Lag King', 28, 9.4, 8.8, 800, INK, { room: w - 36 });
      T(
        over ? 'online' : 'sent ' + ['9 min', '2 days', 'a winter'][t % 3] + ' ago',
        28,
        18.4,
        7.2,
        600,
        '#33658c',
      );
      if (!over) {
        g.fillStyle = '#fff';
        for (let i = 0; i < w / 16; i++)
          poly(g, '#fff', i * 16, h, i * 16 + 16, h, i * 16 + 8, h - 7 - ((i * 7) % 5) * 1.5);
      }
      write(INK, over ? 600 : 700);
    },
    (g, w, h, { over, up, T, write }) => {
      g.fillStyle = over ? '#8b95a3' : up ? '#e2800f' : '#6a3bd0';
      g.fillRect(0, 0, w, 18);
      if (!over) g.drawImage(takePic(up ? 1 : 0), 7, 1, 16, 16);
      T(over ? 'Friends again' : up ? 'Boom Twin' : 'Doom Twin', over ? 10 : 28, 9.6, 9, 900, '#fff');
      T(over ? '' : up ? 'golden' : 'dark', w - 9, 9.6, 8, 800, '#fff', { al: 'right' });
      write(over ? INK : up ? INK : '#fff', 800);
    },
    (g, w, h, { over, T, write }) => {
      g.fillStyle = over ? '#8b95a3' : '#c22a08';
      box(g, 8, 6, 44, 13, 6);
      T(over ? 'DONE' : 'URGENT', 30, 12.8, 8, 900, '#fff', { al: 'center' });
      T(over ? 'gone home' : 'due Friday', w - 9, 12.8, 7.8, 700, over ? '#5a6472' : '#8a2a08', {
        al: 'right',
      });
      if (!over)
        for (let i = 0; i < w / 12; i++) {
          const z = 6 + ((i * 5) % 4) * 2.4;
          poly(g, '#ff7a2e', i * 12, h, i * 12 + 12, h, i * 12 + 6, h - z);
        }
      write(INK, over ? 600 : 800);
    },
    (g, w, h, { over, T, write }) => {
      T('>_', 10, 12, 9.6, 900, over ? '#5a6472' : '#5effc3');
      T(over ? 'new chat' : 'The Old Prompt', 26, 12, 8.8, 800, over ? '#5a6472' : '#a8ffe0', {
        room: w - 34,
      });
      write(over ? INK : '#eafff6', 700);
      if (!over) {
        g.fillStyle = '#5effc3';
        g.fillRect(0, 18, w, 1.4);
      }
    },
  ];
  function feedLines(w, at) {
    /* the thread that ties his replies together */
    x.strokeStyle = 'rgba(255,255,255,.55)';
    x.lineWidth = 2.5;
    x.lineCap = 'round';
    for (const q of w.posts) {
      const p = q.prev;
      if (!p || q.gone || p.gone || q.i - p.i > 2) continue;
      const y = at(q.top) + q.h,
        v = at(p.top);
      if (v < -10 || y > VH + 20) continue;
      const a = q.x + 16.6,
        b = p.x + 16.6,
        m = (y + v) / 2;
      x.beginPath();
      x.moveTo(a, y);
      x.bezierCurveTo(a, m + 4, b, m - 4, b, v);
      x.stroke();
    }
  }
  const CIPHER = ['RSA', 'Curves'];
  function lockMark(w, q, y) {
    const B = w.boss,
      bad = B.bad === q.lock,
      next = B.cookAt && B.next === q.lock,
      n = CIPHER[q.lock];
    if (bad || (next && w.tick % 30 < 18))
      strip(q, y, bad ? n + ': cooked' : n + ': cracking', '#e2304f', '#fff');
    else strip(q, y, next ? n + ': cracking' : n + ': safe', '#3ee08f', '#06331e');
  }
  function postMarks(w, q, y) {
    if (q.lock !== undefined) {
      if (w.boss) lockMark(w, q, y);
    } else if (q.zap) {
      const u = q.zap - w.tick;
      if (u % 26 < 15 || u > 90) {
        x.fillStyle = 'rgba(226,30,60,.3)';
        box(x, q.x, y, q.w, q.h, 10);
      }
      strip(q, y, w.boss?.k === 8 ? 'Deleting it' : 'Not for you', '#e2304f', '#fff');
    } else if (q.good) {
      strip(q, y, w.boss?.k === 8 ? 'It works: free hit' : 'For you: free hit', '#3ee08f', '#06331e');
    }
  }
  const stripPic = (t, c, ink) =>
    note('st' + t + S, () => {
      const w = t.length * 6.4 + 22,
        k = sheet(w, 20, (g) => {
          g.fillStyle = ink === '#fff' ? '#5c0a1c' : '#06331e';
          box(g, 0, 0, w, 20, 10);
          g.fillStyle = c;
          box(g, 1.5, 1.5, w - 3, 17, 8.5);
          say(g, false, t, w / 2, 10.4, 11, 800, ink, { al: 'center' });
        });
      k.w = w;
      return k;
    });
  function strip(q, y, t, c, ink) {
    const k = stripPic(t, c, ink);
    x.strokeStyle = c;
    x.lineWidth = 3;
    x.beginPath();
    x.roundRect(q.x + 1, y + 1, q.w - 2, q.h - 2, 10);
    x.stroke();
    x.drawImage(k, q.x + q.w - k.w - 4, y + q.h - 15, k.w, 20);
  }
  function drawWalls(w, at) {
    for (const s of w.walls || []) {
      if (s.t < 0) continue;
      if (s.t < 140) {
        const a = save.set.calm ? 0.3 : 0.22 + 0.14 * Math.sin(s.t * 0.3),
          y = headH;
        x.fillStyle = `rgba(255,45,80,${a.toFixed(3)})`;
        x.fillRect(0, y, s.x - s.g, 30);
        x.fillRect(s.x + s.g, y, W - s.x - s.g, 30);
        x.fillStyle = 'rgba(62,224,143,.13)';
        x.fillRect(s.x - s.g, y, s.g * 2, VH);
        x.fillStyle = '#3ee08f';
        x.fillRect(s.x - s.g, y, 2.5, VH);
        x.fillRect(s.x + s.g - 2.5, y, 2.5, VH);
        const m = y + 150 + Math.sin(s.t * 0.12) * 6;
        poly(x, '#3ee08f', s.x - 16, m - 10, s.x + 16, m - 10, s.x, m + 12);
        continue;
      }
      const y = at(s.y);
      if (y > VH + 40) continue;
      x.fillStyle = '#ff3b5c';
      box(x, -10, y - 13, s.x - s.g + 10, 26, 8);
      box(x, s.x + s.g, y - 13, W - s.x - s.g + 10, 26, 8);
      x.fillStyle = 'rgba(62,224,143,.35)';
      x.fillRect(s.x - s.g, y - 13, s.g * 2, 26);
    }
  }
  function drawPull(w, at) {
    /* the funnel's pull: gold rings run into the lane under him */
    const B = w.boss,
      P = B?.pull;
    if (!P || B.dead) return;
    const y = at(w.cam + B.h) + 30,
      on = P.t > 100,
      b = w.birds[0],
      a = Math.min(1, P.t / 60) * Math.min(1, (370 - P.t) / 30);
    x.globalAlpha = Math.max(0, a);
    x.fillStyle = on
      ? 'rgba(255,59,92,.4)'
      : `rgba(255,59,92,${(0.16 + 0.1 * Math.sin(P.t * 0.3)).toFixed(2)})`;
    x.beginPath();
    x.moveTo(B.x - 15, y);
    x.lineTo(B.x + 15, y);
    x.lineTo(B.x + 38, VH);
    x.lineTo(B.x - 38, VH);
    x.fill();
    x.strokeStyle = '#ff8a9d';
    x.lineWidth = 3;
    if (on)
      for (let i = 0; i < 6; i++) {
        const u = ((save.set.calm ? 0 : clock * 0.9) + i / 6) % 1,
          v = y + (1 - u) * (VH - y),
          r = 15 + 23 * (1 - u);
        x.beginPath();
        x.ellipse(B.x, v, r, r * 0.28, 0, 0, TAU);
        x.stroke();
      }
    /* which way it drags you */
    if (on) {
      const s = Math.sign(B.x - b.x),
        Y = at(b.y + 13);
      if (Math.abs(B.x - b.x) > 40) {
        x.strokeStyle = 'rgba(255,138,157,.9)';
        x.lineWidth = 2.5;
        x.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const u = ((save.set.calm ? 0.5 : clock * 1.6) + i / 3) % 1,
            X = b.x + s * (24 + u * 40);
          trail(x, X - s * 6, Y - 7 + i * 7 - 6, X, Y + i * 7 - 7, X - s * 6, Y + 7 + i * 7 - 8);
        }
      }
    }
    x.globalAlpha = 1;
  }
  const glow = (t, n = 0.3) => (save.set.calm ? 0.75 : 0.6 + 0.4 * Math.sin(t * n));
  const wavePic = () =>
    (art.wave ??= sheet(120, 104, (g) => {
      g.fillStyle = vert(g, 0, 104, '#ffc2cb', '#ff3b5c', '#a3123a');
      g.beginPath();
      g.moveTo(4, 100);
      g.bezierCurveTo(40, 96, 34, 20, 84, 6);
      g.bezierCurveTo(112, 2, 118, 28, 104, 38);
      g.bezierCurveTo(96, 24, 76, 34, 82, 60);
      g.bezierCurveTo(86, 84, 100, 96, 116, 100);
      g.closePath();
      g.lineWidth = 6;
      g.strokeStyle = '#3d0716';
      g.stroke();
      g.fill();
      g.strokeStyle = '#fff';
      g.lineWidth = 5;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(52, 66);
      g.quadraticCurveTo(58, 26, 90, 18);
      g.stroke();
      g.strokeStyle = '#8f1030';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(24, 90);
      g.quadraticCurveTo(48, 80, 74, 90);
      g.stroke();
    }));
  const scythePic = () =>
    (art.scy ??= sheet(110, 70, (g) => {
      g.translate(55, 34);
      shape(
        g,
        '#dfe5f2',
        5,
        -50,
        14,
        -26,
        -10,
        -8,
        2,
        10,
        -20,
        24,
        -8,
        50,
        -26,
        40,
        8,
        20,
        20,
        4,
        12,
        -14,
        28,
        -30,
        14,
      );
      g.strokeStyle = '#ff4964';
      g.lineWidth = 5;
      g.lineJoin = 'round';
      g.beginPath();
      [-46, 13, -26, -5, -8, 7, 10, -14, 24, -2, 46, -20].forEach(
        (v, i, l) => i % 2 || g.lineTo(v, l[i + 1]),
      );
      g.stroke();
    }));
  const sinkPic = () =>
    (art.sink ??= sheet(92, 84, (g) => {
      g.translate(46, 44);
      g.strokeStyle = RIM;
      g.lineWidth = 13;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(0, -8);
      g.lineTo(0, -26);
      g.quadraticCurveTo(0, -36, 12, -36);
      g.quadraticCurveTo(20, -36, 20, -24);
      g.stroke();
      g.strokeStyle = '#aeb9d2';
      g.lineWidth = 7;
      g.stroke();
      g.beginPath();
      g.moveTo(-40, -8);
      g.lineTo(40, -8);
      g.quadraticCurveTo(38, 28, 14, 30);
      g.lineTo(-14, 30);
      g.quadraticCurveTo(-38, 28, -40, -8);
      g.fillStyle = vert(g, -8, 30, '#ffffff', '#b9cfe6');
      g.lineWidth = 7;
      g.strokeStyle = RIM;
      g.stroke();
      g.fill();
      g.fillStyle = '#5f7f9f';
      g.beginPath();
      g.ellipse(0, -8, 34, 6, 0, 0, TAU);
      g.fill();
      dot(g, -12, 8, 3.5);
      dot(g, 12, 8, 3.5);
      g.strokeStyle = '#5f7f9f';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, 14, 6, 0.2, Math.PI - 0.2);
      g.stroke();
    }));
  const hazPic = (k) =>
    (art['hz' + k] ??= sheet(60, 60, (g) => {
      g.translate(30, 30);
      ({
        bubble() {
          g.fillStyle = RIM;
          box(g, -26, -21, 52, 38, 15);
          poly(g, RIM, -14, 12, 4, 12, -14, 27);
          g.fillStyle = vert(g, -18, 14, '#ff8fa0', '#e2304f');
          box(g, -23, -18, 46, 32, 12);
          poly(g, '#e2304f', -10, 12, 0, 12, -10, 20);
          g.strokeStyle = '#fff';
          g.lineWidth = 3.5;
          g.lineCap = 'round';
          trail(g, -13, -9, -5, -5);
          trail(g, 13, -9, 5, -5);
          g.fillStyle = '#fff';
          dot(g, -8, -1, 3.2);
          dot(g, 8, -1, 3.2);
          g.beginPath();
          g.arc(0, 10, 5, Math.PI, 0);
          g.stroke();
        },
        coin() {
          ball(g, 0, 0, 18, 18, '#ffe58a', '#d9820f', 4);
          g.strokeStyle = '#a3123a';
          g.lineWidth = 4;
          g.lineCap = 'round';
          trail(g, -7, -7, 7, 7);
          trail(g, 7, -7, -7, 7);
          g.strokeStyle = '#e2304f';
          g.lineWidth = 2.5;
          g.setLineDash([5, 5]);
          g.beginPath();
          g.arc(0, 0, 24, 0, TAU);
          g.stroke();
        },
        drone() {
          for (const s of [-1, 1]) {
            g.fillStyle = '#bfefff';
            g.beginPath();
            g.ellipse(s * 19, -15, 10, 3.5, 0, 0, TAU);
            g.fill();
            g.strokeStyle = RIM;
            g.lineWidth = 3;
            trail(g, s * 19, -14, s * 13, -3);
          }
          g.fillStyle = RIM;
          box(g, -18, -11, 36, 28, 9);
          g.fillStyle = vert(g, -9, 15, '#7be3f7', '#17708c');
          box(g, -15, -8, 30, 22, 7);
          g.fillStyle = '#0c2530';
          box(g, -11, -4, 22, 11, 4);
          g.fillStyle = '#ffe27a';
          dot(g, -5, 1.5, 3);
          dot(g, 5, 1.5, 3);
        },
        bug() {
          g.strokeStyle = '#14051f';
          g.lineWidth = 3;
          g.lineCap = 'round';
          for (const s of [-1, 1]) for (const a of [-7, 0, 7]) trail(g, s * 6, a * 0.6 + 3, s * 17, a + 7);
          g.fillStyle = '#14051f';
          g.beginPath();
          g.ellipse(0, 2, 14, 12, 0, 0, TAU);
          g.fill();
          g.fillStyle = '#ff7ae3';
          g.beginPath();
          g.ellipse(0, 1, 11, 9.5, 0, 0, TAU);
          g.fill();
          g.fillStyle = '#14051f';
          g.fillRect(-1, -8, 2, 19);
          g.fillStyle = '#fff';
          dot(g, -5, -3, 3.4);
          dot(g, 5, -3, 3.4);
          g.fillStyle = '#14051f';
          dot(g, -4.5, -2.5, 1.6);
          dot(g, 4.5, -2.5, 1.6);
        },
      })[k]();
    }));
  function drawHazards(w, at) {
    for (const s of w.drops) {
      if (s.t < 0 && s.k !== 'toss') continue;
      const y = at(s.y),
        t = save.set.calm ? 0 : clock;
      if (s.k === 'burst') {
        if (s.t < 1) continue;
        const u = Math.min(1, s.t / 100);
        if (s.t < 100) {
          x.fillStyle = 'rgba(255,59,92,.22)';
          dot(x, s.x, y, BLAST);
          x.fillStyle = 'rgba(255,59,92,.42)';
          dot(x, s.x, y, BLAST * u);
          x.strokeStyle = '#ff8a9d';
          x.lineWidth = 3;
          x.setLineDash([9, 7]);
          x.beginPath();
          x.arc(s.x, y, BLAST, 0, TAU);
          x.stroke();
          x.setLineDash([]);
          const v = (1 - u) * 150;
          x.drawImage(orbitPic(2), s.x - 20 - v * 0.4, y - 20 + v, 40, 40);
        } else {
          const k = (s.t - 100) / 25;
          x.globalAlpha = 1 - k;
          x.fillStyle = '#ff3b5c';
          dot(x, s.x, y, BLAST * (0.8 + k * 0.4));
          x.strokeStyle = '#ff8a3d';
          x.lineWidth = 8 * (1 - k) + 1;
          x.beginPath();
          x.arc(s.x, y, BLAST * (1 + k * 0.35), 0, TAU);
          x.stroke();
          x.globalAlpha = 1;
        }
        continue;
      }
      if (s.t >= (s.k === 'ice' ? 115 : s.k === 'sink' ? 120 : 0) && !['take', 'burst'].includes(s.k)) {
        x.fillStyle = 'rgba(255,59,92,.42)';
        dot(x, s.x, y - (s.k === 'bug' ? 4 : 0), s.k === 'sink' ? 50 : s.k === 'bug' ? 21 : 30);
      }
      if (['ice', 'take', 'toss'].includes(s.k)) {
        drawPlusHaz(w, s, at);
        continue;
      }
      if (s.k === 'sink') {
        const j = s.t > 120 && s.t < 165 && !save.set.calm ? Math.sin(clock * 60) * 4 : 0;
        if (s.t < 165) {
          x.strokeStyle = '#dfe5f2';
          x.lineWidth = 4;
          x.beginPath();
          x.moveTo(s.x + j, headH);
          x.lineTo(s.x + j, y - 30);
          x.stroke();
        }
        x.drawImage(sinkPic(), s.x + j - 46, y - 42, 92, 84);
        continue;
      }
      const z = s.k === 'coin' ? 1 - 0.55 * Math.abs(Math.sin(t * 4 + s.n)) : 1,
        q = s.k === 'drone' && s.t > 470 && s.t % 16 < 8 ? 0.5 : 1;
      x.globalAlpha = q;
      x.save();
      x.translate(s.x, y + (s.k === 'bug' ? -4 : 0));
      x.scale(z * (s.d || 1), 1);
      if (s.k === 'bubble' || s.k === 'drone') x.rotate(Math.sin(t * 6 + s.n) * 0.14);
      x.drawImage(hazPic(s.k), -30, -30, 60, 60);
      x.restore();
      x.globalAlpha = 1;
    }
  }
  function drawMoves(w, at) {
    const B = w.boss;
    if (!B || B.dead) return;
    const V = B.wave,
      E = B.gaze,
      S = B.swing,
      L = B.gate,
      F = B.flip,
      top = at(w.cam + B.h);
    if (V) {
      const y = VH - V.h;
      if (V.t <= 120) {
        x.globalAlpha = 0.34 * glow(V.t);
        x.fillStyle = '#ff3b5c';
        x.fillRect(0, y - 40, W, 80);
        x.globalAlpha = 1;
        for (let i = 0; i < 4; i++) {
          const u = ((save.set.calm ? 0 : V.t * 0.012) + i / 4) % 1,
            X = V.s > 0 ? u * W : W - u * W;
          poly(x, '#ffc2cb', X - V.s * 10, y - 16, X + V.s * 12, y, X - V.s * 10, y + 16);
        }
      } else {
        x.globalAlpha = 0.3;
        x.fillStyle = '#ff3b5c';
        const a = V.s > 0 ? 0 : V.x,
          b = V.s > 0 ? V.x : W;
        x.fillRect(a, y + 22, Math.max(0, b - a), 18);
        x.globalAlpha = 1;
        x.save();
        x.translate(V.x, y);
        x.scale(V.s, 1);
        x.drawImage(wavePic(), -72, -54, 120, 104);
        x.restore();
      }
    }
    if (E) {
      const k = E.heat / (B.rage ? 62 : 78),
        o = Math.min(1, E.t / 60) * Math.min(1, (340 - E.t) / 20),
        R = VH;
      x.globalAlpha = Math.max(0, o) * (0.26 + 0.34 * k);
      x.fillStyle = k > 0.6 ? '#ff3b5c' : '#ff8a9d';
      x.beginPath();
      x.moveTo(B.x, top);
      x.lineTo(B.x + Math.sin(E.a - 0.12) * R, top + Math.cos(E.a - 0.12) * R);
      x.lineTo(B.x + Math.sin(E.a + 0.12) * R, top + Math.cos(E.a + 0.12) * R);
      x.fill();
      x.globalAlpha = 1;
      if (k > 0.05) {
        const b = w.birds[0],
          Y = at(b.y + 13);
        x.strokeStyle = 'rgba(10,7,24,.7)';
        x.lineWidth = 7;
        x.beginPath();
        x.arc(b.x, Y, 29, 0, TAU);
        x.stroke();
        x.strokeStyle = k > 0.6 ? '#ff3b5c' : '#ff8a9d';
        x.lineWidth = 4;
        x.beginPath();
        x.arc(b.x, Y, 29, -Math.PI / 2, -Math.PI / 2 + TAU * k);
        x.stroke();
      }
    }
    if (S) {
      const X = (a) => B.x + Math.sin(a) * SWING,
        Y = (a) => top + Math.cos(a) * SWING;
      x.globalAlpha = S.t < 100 ? glow(S.t) : 0.4;
      x.strokeStyle = '#ff3b5c';
      x.lineWidth = 4;
      x.setLineDash([10, 9]);
      x.beginPath();
      for (let a = -1.2; a <= 1.21; a += 0.1) x.lineTo(X(a), Y(a));
      x.stroke();
      x.setLineDash([]);
      x.globalAlpha = 1;
      x.strokeStyle = RIM;
      x.lineWidth = 10;
      x.beginPath();
      x.moveTo(B.x, top + 40);
      x.lineTo(X(S.a), Y(S.a));
      x.stroke();
      x.strokeStyle = '#8a5a2c';
      x.lineWidth = 5;
      x.stroke();
      x.save();
      x.translate(X(S.a), Y(S.a));
      x.rotate(-S.a);
      x.drawImage(scythePic(), -55, -34, 110, 70);
      x.restore();
    }
    if (L) {
      const l = L.s > 0 ? L.x : 0,
        r = L.s > 0 ? W : L.x,
        on = L.t > 140,
        wd = Math.min(r - l, VW);
      if (!on) {
        x.globalAlpha = 0.3 * glow(L.t);
        x.fillStyle = '#ff3b5c';
        x.fillRect(l, headH, r - l, VH);
        x.globalAlpha = 1;
        const c = L.s > 0 ? Math.min(l + 90, W - 60) : Math.max(r - 90, 60);
      } else {
        const k = Math.min(1, (L.t - 140) / 10);
        x.globalAlpha = 0.5 * k;
        x.fillStyle = '#7a0f2c';
        x.fillRect(l, headH, r - l, VH);
        x.globalAlpha = k;
        x.strokeStyle = '#ff3b5c';
        x.lineWidth = 5;
        for (let i = 0; i < 5; i++) {
          const X = L.s > 0 ? l + 18 + i * 38 : r - 18 - i * 38;
          if (X > l && X < r) {
            x.beginPath();
            x.moveTo(X, headH);
            x.lineTo(X, VH);
            x.stroke();
          }
        }
        x.fillStyle = '#ff3b5c';
        x.fillRect(L.x - 3, headH, 6, VH);
        x.globalAlpha = 1;
        const c = L.s > 0 ? Math.min(l + 90, W - 60) : Math.max(r - 90, 60);
      }
    }
    if (F) {
      const on = F.t > 150,
        a = on ? 1 : glow(F.t);
      x.strokeStyle = '#ff7ae3';
      x.globalAlpha = a * 0.85;
      x.lineWidth = on ? 9 : 5;
      x.strokeRect(3, headH + 9, W - 6, VH - headH - 12);
      x.globalAlpha = 1;
      const y = VH * 0.6;
      for (const s of [-1, 1]) {
        const X = s < 0 ? 40 : W - 40,
          q = on ? -s : s;
        x.fillStyle = 'rgba(20,5,31,.75)';
        dot(x, X, y, 26);
        poly(x, on ? '#ff7ae3' : '#fff', X + q * 15, y, X - q * 8, y - 14, X - q * 8, y + 14);
      }
    }
  }
  function drawTricks(w, at) {
    const B = w.boss;
    if (!B || B.dead) return;
    const s = B.squeeze;
    if (s) {
      if (s.t < 100) {
        x.fillStyle = `rgba(255,59,92,${(0.3 + 0.14 * Math.sin(s.t * 0.3)).toFixed(2)})`;
        x.fillRect(0, headH, 26, VH);
        x.fillRect(W - 26, headH, 26, VH);
        for (const d of [0, 1]) {
          const m = d ? W - 44 : 44,
            z = d ? -1 : 1;
          for (let i = 0; i < 4; i++)
            poly(x, '#ffc2cb', m - z * 9, 150 + i * 110, m + z * 9, 162 + i * 110, m - z * 9, 174 + i * 110);
        }
      } else
        for (const d of [-1, 1]) {
          const e = s.x + d * s.g;
          if ((d < 0 && e <= 0) || (d > 0 && e >= W)) continue;
          x.fillStyle = 'rgba(194,31,69,.5)';
          x.fillRect(d < 0 ? 0 : e, headH, d < 0 ? e : W - e, VH);
          x.fillStyle = '#ff3b5c';
          x.fillRect(d < 0 ? e - 4 : e, headH, 4, VH);
        }
    }
  }
  const orbitPic = (k) =>
    (art['orb' + k] ??= sheet(34, 34, (g) => {
      g.translate(17, 17);
      [
        () => {
          g.fillStyle = '#5c0a1c';
          box(g, -14, -11, 28, 19, 9);
          g.fillStyle = '#fff';
          box(g, -12, -9, 24, 15, 7);
          poly(g, '#fff', -5, 5, 3, 5, -4, 12);
          for (const a of [-5, 0, 5]) {
            g.fillStyle = '#ff3b5c';
            dot(g, a, -1.5, 1.8);
          }
        },
        () => {
          g.scale(1.3, 1.3);
          coin(g, 0, 0, 0);
        },
        () => {
          g.rotate(0.5);
          poly(g, '#ff8a3d', -4, 8, 0, 16, 4, 8);
          poly(g, '#fff', 0, -14, 6, -3, 5, 9, -5, 9, -6, -3);
          g.fillStyle = '#2fae6d';
          dot(g, 0, -2, 2.6);
        },
        () => {
          g.fillStyle = '#0b0f2a';
          dot(g, 0, 0, 14);
          g.fillStyle = '#ff3b6b';
          heart(g, 0, 1, 7);
        },
        () => {
          g.fillStyle = '#26075e';
          box(g, -15, -10, 30, 20, 5);
          g.fillStyle = '#fff';
          box(g, -13, -8, 26, 16, 4);
          g.fillStyle = '#c08bff';
          dot(g, -7, -2, 3);
          g.fillStyle = '#aab4c0';
          g.fillRect(-1, -4, 11, 2.4);
          g.fillRect(-1, 1, 8, 2.4);
        },
        () => {
          g.fillStyle = '#4a5266';
          g.beginPath();
          g.roundRect(-11, -13, 22, 26, [11, 11, 2, 2]);
          g.fill();
          g.fillStyle = '#8d97ad';
          g.beginPath();
          g.roundRect(-9, -11, 18, 23, [9, 9, 1, 1]);
          g.fill();
          say(g, false, 'RIP', 0, -1, 8, 900, '#20263a', { al: 'center' });
        },
        () => {
          g.strokeStyle = '#dfe5f2';
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(0, -4, 6.5, Math.PI, 0);
          g.stroke();
          g.fillStyle = '#8a4a0c';
          box(g, -12, -5, 24, 18, 4);
          g.fillStyle = '#ffc628';
          box(g, -10, -3, 20, 14, 3);
          g.fillStyle = '#14051f';
          dot(g, 0, 3, 2.8);
        },
        () => {
          g.fillStyle = '#0c4555';
          box(g, -14, -11, 28, 23, 6);
          g.fillStyle = '#7be3f7';
          box(g, -12, -9, 24, 19, 5);
          g.fillStyle = '#0c2530';
          dot(g, -5, 0, 2.8);
          dot(g, 5, 0, 2.8);
        },
        () => {
          g.fillStyle = '#14051f';
          box(g, -15, -10, 30, 20, 5);
          say(g, false, '{ }', 0, 0.5, 14, 900, '#ff7ae3', { al: 'center' });
        },
        () => {
          g.fillStyle = '#0d3d73';
          dot(g, 0, 0, 14);
          g.fillStyle = '#fff';
          dot(g, 0, 0, 12);
          say(g, false, 'Agree?', 0, 0.5, 6.6, 900, '#1f6fc4', { al: 'center' });
        },
        () => {
          g.strokeStyle = '#0c2f52';
          g.lineWidth = 5;
          for (let i = 0; i < 3; i++) {
            g.save();
            g.rotate((i * TAU) / 6);
            trail(g, -12, 0, 12, 0);
            g.restore();
          }
          g.strokeStyle = '#d8f4ff';
          g.lineWidth = 2.5;
          for (let i = 0; i < 3; i++) {
            g.save();
            g.rotate((i * TAU) / 6);
            trail(g, -12, 0, 12, 0);
            g.restore();
          }
        },
        () => {
          g.scale(0.8, 0.8);
          g.drawImage(takePic(0), -20, -20, 40, 40);
        },
        () => {
          g.drawImage(plusPic('flame'), -15, -17, 30, 34);
        },
        () => {
          g.fillStyle = '#06201a';
          box(g, -14, -10, 28, 20, 5);
          say(g, false, '>_', 0, 0.5, 13, 900, '#5effc3', { al: 'center' });
        },
      ][k]();
    }));
  const AGENT = 0.46,
    hidden = (w, B) => B.hide && w.tick - B.hide < 420; /* the real one takes its crown off while they mix */
  function drawBoss(w, at) {
    if (inFight(w)) plainBoss(w, at);
    if (w.boss) {
      drawHazards(w, at);
      drawTint(w, at);
    }
  }

  PAINT.push(
    (g) => {
      /* The Coin Reaper: a hood, a cracked coin for a face, and a scythe that is a chart */
      g.save();
      g.translate(66, -6);
      g.rotate(0.16);
      g.fillStyle = RIM;
      box(g, -6, -66, 12, 146, 6);
      g.fillStyle = '#8a5a2c';
      box(g, -3, -63, 6, 140, 3);
      shape(g, '#dfe5f2', 4, 2, -66, -20, -80, -58, -66, -34, -62, -8, -50, 2, -50);
      g.restore();
      g.beginPath();
      g.moveTo(0, -82);
      g.bezierCurveTo(56, -74, 66, -10, 62, 66);
      g.lineTo(44, 54);
      g.lineTo(26, 70);
      g.lineTo(6, 56);
      g.lineTo(-14, 70);
      g.lineTo(-34, 54);
      g.lineTo(-62, 66);
      g.bezierCurveTo(-66, -10, -56, -74, 0, -82);
      g.closePath();
      g.fillStyle = vert(g, -82, 70, '#5b4a86', '#2f2150', '#150b2c');
      g.lineWidth = 9;
      g.strokeStyle = RIM;
      g.stroke();
      g.fill();
      g.fillStyle = '#0c0618';
      g.beginPath();
      g.ellipse(0, -12, 45, 46, 0, 0, TAU);
      g.fill();
      ball(g, 0, -10, 38, 38, '#ffe58a', '#d9820f');
      g.strokeStyle = '#a85d08';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, -10, 31, 0, TAU);
      g.stroke();
      g.strokeStyle = '#7a3d04';
      g.lineWidth = 2.6;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(9, -47);
      g.lineTo(3, -37);
      g.lineTo(10, -31);
      g.lineTo(5, -24);
      g.stroke();
      g.fillStyle = RIM;
      box(g, -17, 6, 34, 11, 4);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = '#fff';
        g.fillRect(-14 + i * 7.4, 7.5, 5.4, 8);
      }
      brows(g, 14, -27, 8);
      [
        [-38, 30, '#ff4964', 18],
        [-26, 38, '#2fce7f', 12],
        [-14, 32, '#ff4964', 20],
      ].forEach(([X, Y, c, h]) => {
        g.fillStyle = c;
        g.fillRect(X + 3, Y - 5, 2, h + 10);
        g.fillRect(X, Y, 8, h);
      });
    },
    (g) => {
      /* The Padlock Prophet: a giant lock with a beard. His own shackle is open. */
      g.lineCap = 'round';
      g.strokeStyle = RIM;
      g.lineWidth = 25;
      const s = () => {
        g.beginPath();
        g.moveTo(-32, -14);
        g.lineTo(-32, -42);
        g.arc(0, -42, 32, Math.PI, 0);
        g.lineTo(32, -34);
        g.stroke();
      };
      s();
      g.strokeStyle = '#aeb9d2';
      g.lineWidth = 16;
      s();
      g.strokeStyle = '#eef2fb';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(-2, -42, 34, Math.PI * 1.05, Math.PI * 1.5);
      g.stroke();
      g.beginPath();
      g.roundRect(-58, -24, 116, 78, 18);
      g.fillStyle = vert(g, -24, 54, '#ffe58a', '#e79a1c', '#8a4a0c');
      g.lineWidth = 10;
      g.strokeStyle = RIM;
      g.stroke();
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)';
      box(g, -48, -18, 96, 8, 4);
      for (const [X, Y] of [
        [-47, -13],
        [47, -13],
      ]) {
        g.fillStyle = '#8a4a0c';
        dot(g, X, Y, 4);
      }
      g.strokeStyle = '#7a3d04';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(50, 20);
      g.lineTo(40, 26);
      g.lineTo(44, 34);
      g.lineTo(34, 42);
      g.stroke();
      shape(
        g,
        vert(g, 16, 84, '#ffffff', '#c9c3e6'),
        4.5,
        -40,
        18,
        -20,
        14,
        0,
        20,
        20,
        14,
        40,
        18,
        34,
        48,
        20,
        58,
        12,
        80,
        0,
        66,
        -12,
        82,
        -20,
        58,
        -36,
        48,
      );
      g.fillStyle = RIM;
      g.beginPath();
      g.ellipse(0, 31, 15, 8, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#e2304f';
      g.beginPath();
      g.ellipse(0, 34, 9, 4, 0, 0, TAU);
      g.fill();
      brows(g, 22, -14, 12, '#f4f0ff');
    },
    (g) => {
      /* The Agent Swarm: one of many robots with a tie */
      g.strokeStyle = RIM;
      g.lineWidth = 9;
      g.lineCap = 'round';
      trail(g, 0, -50, 0, -66);
      g.strokeStyle = '#bfefff';
      g.lineWidth = 4;
      trail(g, 0, -50, 0, -66);
      ball(g, 0, -70, 8, 8, '#ffb3bf', '#e2304f');
      for (const s of [-1, 1]) {
        ball(g, s * 66, -4, 12, 18, '#bfefff', '#1b7f99');
      }
      g.beginPath();
      g.roundRect(-62, -50, 124, 88, 26);
      g.fillStyle = vert(g, -50, 38, '#d9f8ff', '#5cc9e6', '#17708c');
      g.lineWidth = 10;
      g.strokeStyle = RIM;
      g.stroke();
      g.fill();
      g.beginPath();
      g.roundRect(-50, -38, 100, 58, 18);
      g.fillStyle = '#0c2530';
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.4)';
      box(g, -46, -46, 92, 6, 3);
      g.strokeStyle = '#7be3f7';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(-14, 8);
      g.lineTo(-7, 13);
      g.lineTo(0, 8);
      g.lineTo(7, 13);
      g.lineTo(14, 8);
      g.stroke();
      shape(g, '#e2304f', 4, -9, 38, 9, 38, 6, 48, 13, 70, 0, 82, -13, 70, -6, 48);
    },
    (g) => {
      /* The Vibe Coder: hood up, headphones on, has never read the code */
      shape(g, vert(g, 20, 82, '#ff7ae3', '#8f1c8c'), 6, -74, 82, -58, 36, -20, 24, 20, 24, 58, 36, 74, 82);
      g.beginPath();
      g.moveTo(0, -80);
      g.bezierCurveTo(62, -78, 66, -10, 52, 40);
      g.quadraticCurveTo(0, 62, -52, 40);
      g.bezierCurveTo(-66, -10, -62, -78, 0, -80);
      g.fillStyle = vert(g, -80, 50, '#ff9bea', '#d13bb0', '#7a1a78');
      g.lineWidth = 9;
      g.strokeStyle = RIM;
      g.stroke();
      g.fill();
      ball(g, 0, -8, 40, 42, '#ffe0c2', '#d99a6c');
      g.fillStyle = '#4a2a63';
      g.beginPath();
      g.moveTo(-40, -18);
      g.quadraticCurveTo(-30, -54, 6, -52);
      g.quadraticCurveTo(38, -48, 40, -20);
      g.quadraticCurveTo(20, -40, 8, -28);
      g.quadraticCurveTo(-12, -42, -40, -18);
      g.fill();
      g.strokeStyle = RIM;
      g.lineWidth = 11;
      g.beginPath();
      g.arc(0, -14, 54, Math.PI * 1.08, Math.PI * 1.92);
      g.stroke();
      g.strokeStyle = '#8dffb6';
      g.lineWidth = 5;
      g.stroke();
      for (const s of [-1, 1]) ball(g, s * 54, -2, 13, 20, '#c9ffe0', '#1c9a5b');
      g.fillStyle = RIM;
      box(g, -15, 14, 30, 10, 5);
      g.fillStyle = '#fff';
      box(g, -12, 15, 24, 4, 2);
      g.fillStyle = RIM;
      box(g, -42, 42, 84, 42, 6);
      g.fillStyle = '#2a2d42';
      box(g, -38, 46, 76, 35, 4);
      say(g, false, '</>', 0, 64, 20, 900, '#8dffb6', { al: 'center' });
    },
    (g) => {
      /* The Thought Leader: silver quiff, mint blazer, bow tie, a microphone that is never off */
      shape(
        g,
        vert(g, 34, 84, '#8ff0d0', '#2a9d86', '#0f4d48'),
        6,
        -76,
        84,
        -60,
        44,
        -22,
        32,
        22,
        32,
        60,
        44,
        76,
        84,
      );
      shape(g, '#fff', 3, -20, 34, 20, 34, 0, 70);
      shape(g, '#ffc628', 3.5, -20, 42, 0, 50, 20, 42, 20, 62, 0, 54, -20, 62);
      dot2(g, RIM, 0, 52, 5.5);
      dot2(g, '#ffc628', 0, 52, 3.5);
      ball(g, 0, -10, 47, 50, '#b9794f', '#6e3d22');
      for (const s of [-1, 1]) ball(g, s * 48, -4, 8, 12, '#b9794f', '#6e3d22', 3.5);
      g.beginPath();
      g.moveTo(-49, -22);
      g.lineTo(-50, -52);
      g.bezierCurveTo(-44, -74, -14, -68, -6, -78);
      g.bezierCurveTo(8, -98, 46, -92, 58, -72);
      g.bezierCurveTo(48, -70, 54, -46, 49, -22);
      g.bezierCurveTo(42, -44, 20, -50, 0, -46);
      g.bezierCurveTo(-20, -46, -42, -46, -49, -22);
      g.fillStyle = vert(g, -92, -20, '#ffffff', '#c9c3e6', '#7d74a8');
      g.lineWidth = 6;
      g.strokeStyle = RIM;
      g.stroke();
      g.fill();
      g.strokeStyle = '#8f86b8';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-30, -58);
      g.quadraticCurveTo(4, -60, 28, -80);
      g.moveTo(-6, -54);
      g.quadraticCurveTo(20, -58, 42, -74);
      g.stroke();
      g.fillStyle = RIM;
      g.beginPath();
      g.moveTo(-28, 8);
      g.quadraticCurveTo(0, 14, 28, 8);
      g.quadraticCurveTo(24, 34, 0, 34);
      g.quadraticCurveTo(-24, 34, -28, 8);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.moveTo(-23, 12);
      g.quadraticCurveTo(0, 17, 23, 12);
      g.quadraticCurveTo(18, 24, 0, 24);
      g.quadraticCurveTo(-18, 24, -23, 12);
      g.fill();
      g.strokeStyle = RIM;
      g.lineWidth = 5;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(49, -2);
      g.quadraticCurveTo(52, 24, 34, 24);
      g.stroke();
      dot(g, 32, 24, 5.5);
      brows(g, 18, -30, 9, '#efeaff');
    },
  );
  /* ---------- Pictures for the newer bosses and moves; each is painted once ---------- */
  const plusPic = (k) => (art['pp' + k] ??= PLUSART[k]());
  const PLUSART = {
    fog: () =>
      sheet(256, 256, (g) => {
        const f = g.createRadialGradient(128, 128, 88, 128, 128, 126);
        f.addColorStop(0, 'rgba(8,4,28,0)');
        f.addColorStop(1, 'rgba(8,4,28,1)');
        g.fillStyle = f;
        g.fillRect(0, 0, 256, 256);
      }),
    egg: () =>
      sheet(60, 60, (g) => {
        g.translate(30, 31);
        g.beginPath();
        g.moveTo(0, -24);
        g.bezierCurveTo(17, -20, 22, 4, 18, 13);
        g.bezierCurveTo(13, 26, -13, 26, -18, 13);
        g.bezierCurveTo(-22, 4, -17, -20, 0, -24);
        g.fillStyle = vert(g, -24, 24, '#eafff2', '#7be8a8', '#1c9a5b');
        g.lineWidth = 6;
        g.strokeStyle = '#06331e';
        g.stroke();
        g.fill();
        g.fillStyle = '#1c9a5b';
        dot(g, -7, -5, 4);
        dot(g, 8, 3, 5);
        dot(g, -4, 12, 3);
        g.fillStyle = 'rgba(255,255,255,.7)';
        g.beginPath();
        g.ellipse(-7, -14, 3, 5, 0.5, 0, TAU);
        g.fill();
        g.strokeStyle = '#06331e';
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(2, -20);
        g.lineTo(6, -13);
        g.lineTo(1, -9);
        g.stroke();
      }),
    copy: () =>
      sheet(60, 60, (g) => {
        g.translate(30, 30);
        g.beginPath();
        g.arc(0, 0, 22, 0, TAU);
        g.fillStyle = '#0b0f2a';
        g.fill();
        g.strokeStyle = '#ff7ab8';
        g.lineWidth = 5;
        g.stroke();
        g.fillStyle = '#ffd0e6';
        dot(g, 0, -6, 7);
        g.beginPath();
        g.ellipse(0, 12, 12, 8, 0, Math.PI, 0);
        g.fill();
        g.fillStyle = '#ff2d50';
        dot(g, -3, -7, 1.8);
        dot(g, 3, -7, 1.8);
      }),
    soul: () =>
      sheet(60, 66, (g) => {
        g.translate(30, 33);
        g.beginPath();
        g.moveTo(-18, 26);
        g.bezierCurveTo(-24, -34, 24, -34, 18, 26);
        g.lineTo(9, 18);
        g.lineTo(0, 27);
        g.lineTo(-9, 18);
        g.closePath();
        g.fillStyle = vert(g, -26, 26, '#ffffff', '#a8ffd0');
        g.lineWidth = 5;
        g.strokeStyle = '#06331e';
        g.stroke();
        g.fill();
        g.fillStyle = '#06331e';
        g.beginPath();
        g.ellipse(-6, -5, 3, 5, 0, 0, TAU);
        g.ellipse(6, -5, 3, 5, 0, 0, TAU);
        g.fill();
        g.beginPath();
        g.ellipse(0, 7, 3, 4, 0, 0, TAU);
        g.fill();
      }),
    dial: () =>
      sheet(252, 252, (g) => {
        g.translate(126, 126);
        g.fillStyle = RIM;
        dot(g, 0, 0, 124);
        g.fillStyle = '#5b5470';
        dot(g, 0, 0, 118);
        g.fillStyle = '#2b2540';
        dot(g, 0, 0, 96);
        g.strokeStyle = '#efe9ff';
        for (let i = 0; i < 40; i++) {
          const a = (i * TAU) / 40,
            b = i % 5 ? 108 : 102;
          g.lineWidth = i % 5 ? 2 : 4;
          g.beginPath();
          g.moveTo(Math.cos(a) * b, Math.sin(a) * b);
          g.lineTo(Math.cos(a) * 115, Math.sin(a) * 115);
          g.stroke();
        }
        for (let i = 0; i < 8; i++) {
          const a = (i * TAU) / 8 - Math.PI / 2;
          say(g, false, '' + i * 5, Math.cos(a) * 86, Math.sin(a) * 86, 14, 900, '#c9b8ff', { al: 'center' });
        }
      }),
    pigeon: () => dove(-1),
    pigeon2: () => dove(1),
    ticket: () =>
      sheet(64, 46, (g) => {
        g.fillStyle = '#5c0a1c';
        box(g, 1, 1, 62, 44, 8);
        g.fillStyle = '#ffe27a';
        box(g, 4, 4, 56, 38, 6);
        g.fillStyle = '#e2304f';
        box(g, 4, 4, 56, 10, 5);
        say(g, false, 'URGENT', 32, 9.4, 7.5, 900, '#fff', { al: 'center' });
      }),
    hand: () =>
      sheet(100, 108, (g) => {
        g.translate(48, 54);
        g.lineJoin = 'round';
        const p = () => {
          g.beginPath();
          g.moveTo(-44, -20);
          g.lineTo(-8, -24);
          g.lineTo(2, -44);
          g.quadraticCurveTo(12, -52, 18, -40);
          g.lineTo(14, -20);
          g.quadraticCurveTo(38, -24, 38, -8);
          g.quadraticCurveTo(42, 2, 36, 8);
          g.quadraticCurveTo(38, 18, 31, 22);
          g.quadraticCurveTo(30, 34, 18, 36);
          g.lineTo(-10, 36);
          g.lineTo(-44, 26);
          g.closePath();
        };
        p();
        g.strokeStyle = RIM;
        g.lineWidth = 10;
        g.stroke();
        g.fillStyle = vert(g, -46, 38, '#ffe0c2', '#d99a6c');
        g.fill();
        g.strokeStyle = '#a9714b';
        g.lineWidth = 2.5;
        for (const y of [-2, 11, 24]) {
          g.beginPath();
          g.moveTo(14, y);
          g.lineTo(34, y - 1);
          g.stroke();
        }
        g.fillStyle = '#1f6fc4';
        g.fillRect(-46, -21, 16, 48);
        g.fillStyle = '#fff';
        g.fillRect(-32, -22, 6, 50);
      }),
    pool: () =>
      sheet(200, 124, (g) => {
        g.translate(100, 62);
        g.fillStyle = 'rgba(12,60,110,.75)';
        g.beginPath();
        g.ellipse(0, 0, 98, 60, 0, 0, TAU);
        g.fill();
        g.fillStyle = '#6fc8f5';
        g.beginPath();
        g.ellipse(0, 0, 90, 53, 0, 0, TAU);
        g.fill();
        g.fillStyle = '#d8f4ff';
        g.beginPath();
        g.ellipse(-6, -5, 68, 38, 0, 0, TAU);
        g.fill();
        g.strokeStyle = '#4aa3d8';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(-60, 4);
        g.lineTo(-24, -6);
        g.lineTo(-4, 16);
        g.lineTo(34, 2);
        g.lineTo(62, 14);
        g.moveTo(-24, -6);
        g.lineTo(-12, -30);
        g.stroke();
      }),
    cursor: () =>
      sheet(72, 86, (g) => {
        g.translate(36, 43);
        const p = [-8, -38, 24, 8, 6, 8, 16, 30, 4, 36, -6, 13, -20, 26];
        shape(g, vert(g, -38, 36, '#ffffff', '#bdeeff', '#4aa3d8'), 0, ...p);
        g.strokeStyle = '#0c2f52';
        g.lineWidth = 6;
        g.lineJoin = 'round';
        g.stroke();
        g.fillStyle = vert(g, -38, 36, '#ffffff', '#bdeeff', '#4aa3d8');
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.9)';
        poly(g, '#fff', -6, -28, 6, -8, -8, -4);
      }),
    ice: () =>
      sheet(44, 90, (g) => {
        g.translate(22, 45);
        g.beginPath();
        g.moveTo(-14, -38);
        g.lineTo(14, -38);
        g.lineTo(8, 4);
        g.lineTo(0, 40);
        g.lineTo(-9, 2);
        g.closePath();
        g.fillStyle = vert(g, -38, 40, '#ffffff', '#8fdcff', '#3a8fd0');
        g.strokeStyle = '#0c2f52';
        g.lineWidth = 6;
        g.lineJoin = 'round';
        g.stroke();
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.8)';
        poly(g, '#fff', -8, -33, -2, -33, -4, 8);
      }),
    snow: () =>
      sheet(60, 60, (g) => {
        g.translate(30, 30);
        g.fillStyle = '#1d5f96';
        dot(g, 0, 0, 25);
        const f = g.createRadialGradient(-7, -9, 2, 0, 0, 24);
        f.addColorStop(0, '#fff');
        f.addColorStop(1, '#8fcdf0');
        g.fillStyle = f;
        dot(g, 0, 0, 20);
        g.strokeStyle = '#0c2f52';
        g.lineWidth = 3;
        g.lineCap = 'round';
        trail(g, -9, -5, -3, -2);
        trail(g, 9, -5, 3, -2);
        g.beginPath();
        g.arc(0, 9, 4, Math.PI, 0);
        g.stroke();
      }),
    mail: () =>
      sheet(60, 60, (g) => {
        g.translate(30, 30);
        poly(g, '#ff5a1f', -22, 4, -16, -26, -6, -12, 2, -29, 9, -12, 18, -25, 22, 4);
        poly(g, '#ffd34d', -15, 2, -10, -15, -3, -6, 3, -18, 8, -5, 14, -14, 16, 2);
        g.fillStyle = RIM;
        box(g, -23, -9, 46, 32, 5);
        g.fillStyle = '#fff7e0';
        box(g, -20, -6, 40, 26, 3);
        g.strokeStyle = '#c2571a';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(-19, -4);
        g.lineTo(0, 9);
        g.lineTo(19, -4);
        g.stroke();
        g.fillStyle = '#e2304f';
        dot(g, 16, -6, 6.5);
        say(g, false, '!', 16, -5.6, 10, 900, '#fff', { al: 'center' });
      }),
    flame: () =>
      sheet(40, 46, (g) => {
        g.translate(20, 24);
        for (const [c, k] of [
          ['#ff4a14', 1],
          ['#ffb52e', 0.68],
          ['#fff3c4', 0.36],
        ]) {
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(0, -22 * k + 8 * (1 - k));
          g.bezierCurveTo(16 * k, -4, 17 * k, 20, 0, 20);
          g.bezierCurveTo(-17 * k, 20, -15 * k, 2, -7 * k, -6);
          g.bezierCurveTo(-5 * k, 0, -1, -6, 0, -22 * k + 8 * (1 - k));
          g.fill();
        }
      }),
    hammer: () =>
      sheet(200, 170, (g) => {
        g.translate(100, 85);
        g.strokeStyle = RIM;
        g.lineWidth = 26;
        g.beginPath();
        g.moveTo(0, -84);
        g.lineTo(0, 10);
        g.stroke();
        g.strokeStyle = '#7a3d1c';
        g.lineWidth = 16;
        g.stroke();
        g.fillStyle = RIM;
        box(g, -92, -6, 184, 80, 16);
        g.fillStyle = vert(g, 0, 70, '#ffb52e', '#e2500f', '#7a1a08');
        box(g, -85, 1, 170, 66, 11);
        g.fillStyle = 'rgba(255,243,196,.6)';
        box(g, -76, 6, 152, 8, 4);
        g.fillStyle = RIM;
        box(g, -56, 20, 112, 34, 8);
        say(g, false, 'FRIDAY', 0, 37.5, 22, 900, '#ffe27a', { al: 'center' });
      }),
  };
  const dove = (s) =>
    sheet(52, 48, (g) => {
      g.translate(26, 24);
      g.lineJoin = 'round';
      const o = (f, ...p) => {
        g.beginPath();
        g.moveTo(p[0], p[1]);
        for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
        g.closePath();
        g.strokeStyle = RIM;
        g.lineWidth = 5;
        g.stroke();
        g.fillStyle = f;
        g.fill();
      };
      o('#6d6790', -22, 2, -10, -3, -8, 6);
      g.beginPath();
      g.ellipse(-1, 2, 13, 8.5, -0.1, 0, TAU);
      g.strokeStyle = RIM;
      g.lineWidth = 5;
      g.stroke();
      g.fillStyle = '#a9a3c9';
      g.fill();
      g.beginPath();
      g.arc(12, -4, 6.5, 0, TAU);
      g.stroke();
      g.fillStyle = '#8f88b8';
      g.fill();
      poly(g, '#ffb52e', 17, -5, 24, -2, 17, 0);
      g.fillStyle = '#ff2d50';
      dot(g, 13, -5, 2);
      o('#d8d3ee', -7, 0, 6, 0, -4, s * 18);
      g.fillStyle = '#fff7e0';
      g.fillRect(-2, 8, 10, 6);
      g.strokeStyle = '#e2304f';
      g.lineWidth = 1.6;
      g.strokeRect(-2, 8, 10, 6);
    });
  function drawPlus(w, at) {
    const B = w.boss;
    if (!B || B.dead || !B.m) return;
    const R = B.rage ? 1 : 0;
    for (const k in B.m) MOVES[k].show(w, B, B.m[k], at, R);
  }
  function drawPlusHaz(w, s, at) {
    const y = at(s.y),
      t = save.set.calm ? 0 : clock;
    if (s.k === 'ice') {
      if (s.t < 115) {
        x.strokeStyle = '#ff3b5c';
        x.globalAlpha = 0.9 * glow(s.t, 0.4);
        x.lineWidth = 4;
        x.setLineDash([5, 11]);
        x.beginPath();
        x.moveTo(s.x, headH);
        x.lineTo(s.x, VH);
        x.stroke();
        x.setLineDash([]);
        x.globalAlpha = 1;
        const j = t ? Math.sin(t * 50) * 2 : 0;
        x.drawImage(plusPic('ice'), s.x - 18 + j, headH - 26, 36, 74);
      } else x.drawImage(plusPic('ice'), s.x - 22, y - 45, 44, 90);
      return;
    }
    if (s.k === 'take') {
      if (s.t < 1) return;
      x.fillStyle = s.c ? 'rgba(255,226,122,.4)' : 'rgba(150,90,255,.45)';
      dot(x, s.x, y, 24);
      x.drawImage(takePic(s.c), s.x - 20, y - 20, 40, 40);
      return;
    }
    if (s.t < 0) {
      if (s.e === 'low' && s.t > -60) {
        x.globalAlpha = 0.8 * glow(s.t, 0.4);
        poly(x, '#ff3b5c', s.x0 - 11, VH - 14, s.x0 + 11, VH - 14, s.x0, VH - 34);
        x.globalAlpha = 1;
      } else if (s.p === 'snow' && s.t > -50) {
        const X = s.x0 < W / 2 ? 16 : W - 16;
        if (W <= 400) {
          x.globalAlpha = 0.9 * glow(s.t, 0.4);
          x.fillStyle = '#1d5f96';
          const Y = at(w.cam + s.hy);
          const d = s.x0 < W / 2 ? 1 : -1;
          poly(x, '#ff3b5c', X - d * 9, Y - 13, X + d * 12, Y, X - d * 9, Y + 13);
          x.globalAlpha = 1;
        }
      }
      return;
    }
    const m = typeof s.p === 'number',
      z = m ? 46 : 54;
    x.save();
    x.translate(s.x, y);
    if (s.p !== 'mail') x.rotate(t ? s.t * 0.05 : 0);
    if (m) {
      x.fillStyle = '#e2304f';
      dot(x, 0, 0, 25);
      x.fillStyle = '#fff3c4';
      dot(x, 0, 0, 21.5);
    }
    x.drawImage(m ? orbitPic(s.p) : plusPic(s.p), -z / 2, -z / 2, z, z);
    x.restore();
  }
  const takePic = (c) =>
    (art['tk' + c] ??= sheet(40, 40, (g) => {
      g.translate(20, 20);
      if (c) {
        for (let i = 0; i < 8; i++) {
          g.save();
          g.rotate((i * TAU) / 8);
          poly(g, '#ffb52e', -5, -12, 5, -12, 0, -19);
          g.restore();
        }
        ball(g, 0, 0, 13, 13, '#fff7c8', '#ffb52e', 3);
      } else ball(g, 0, 0, 16, 16, '#8a5be0', '#26075e', 3);
      g.fillStyle = c ? RIM : '#fff';
      dot(g, -5, -2, 2.2);
      dot(g, 5, -2, 2.2);
      g.strokeStyle = c ? RIM : '#fff';
      g.lineWidth = 2.2;
      g.lineCap = 'round';
      g.beginPath();
      if (c) g.arc(0, 2, 5, 0.2, Math.PI - 0.2);
      else g.arc(0, 8, 4.5, Math.PI + 0.2, -0.2);
      g.stroke();
    }));
  /* your colour in the fight with the twins */
  function drawTint(w, at) {
    const B = w.boss;
    if (!B || B.k !== 11 || B.dead || B.tint === undefined) return;
    const b = w.birds[0],
      Y = at(b.y + 13),
      c = TONE[B.tint],
      t = save.set.calm ? 0 : clock;
    x.fillStyle = B.tint ? 'rgba(255,200,60,.33)' : 'rgba(130,70,240,.42)';
    dot(x, b.x, Y, 31);
    x.strokeStyle = c[1];
    x.lineWidth = 4;
    x.beginPath();
    x.arc(b.x, Y, 31, 0, TAU);
    x.stroke();
    for (let i = 0; i < 3; i++) {
      const a = t * 3 + (i * TAU) / 3;
      x.drawImage(takePic(B.tint), b.x + Math.cos(a) * 31 - 8, Y + Math.sin(a) * 31 - 8, 16, 16);
    }
  }
  PAINT.push(
    (g) => {
      /* The Lag King: a crown of ice, and a loading ring where a halo would be */
      g.lineCap = 'round';
      for (let i = 0; i < 10; i++) {
        const a = (i * TAU) / 10 - 1.5;
        g.strokeStyle = RIM;
        g.lineWidth = 15;
        g.beginPath();
        g.moveTo(Math.cos(a) * 66, -8 + Math.sin(a) * 66);
        g.lineTo(Math.cos(a) * 80, -8 + Math.sin(a) * 80);
        g.stroke();
        g.strokeStyle = `rgba(${190 - i * 13},${238 - i * 12},255,1)`;
        g.lineWidth = 9;
        g.stroke();
      }
      shape(g, vert(g, 10, 84, '#4b6f9e', '#1b2f52'), 7, -72, 84, -60, 34, -24, 18, 24, 18, 60, 34, 72, 84);
      for (const s of [-1, 1])
        shape(
          g,
          vert(g, 18, 56, '#f2fbff', '#8fc4e8'),
          5,
          s * 30,
          30,
          s * 52,
          14,
          s * 70,
          28,
          s * 84,
          12,
          s * 78,
          50,
          s * 50,
          56,
        );
      ball(g, 0, -8, 46, 48, '#dff5ff', '#5c9fd0');
      shape(
        g,
        vert(g, 14, 78, '#ffffff', '#a8dcf5'),
        5,
        -42,
        8,
        -26,
        18,
        0,
        14,
        26,
        18,
        42,
        8,
        34,
        42,
        24,
        36,
        18,
        64,
        8,
        46,
        0,
        80,
        -10,
        48,
        -20,
        62,
        -26,
        36,
        -36,
        40,
      );
      g.fillStyle = RIM;
      box(g, -19, 18, 38, 13, 6);
      g.fillStyle = '#bdeeff';
      box(g, -15, 21, 22, 7, 3);
      say(g, false, '99%', 0, 40, 10, 900, '#1b2f52', { al: 'center' });
      shape(
        g,
        vert(g, -92, -34, '#ffffff', '#9fe0ff', '#3a8fd0'),
        7,
        -52,
        -32,
        -60,
        -72,
        -36,
        -54,
        -24,
        -88,
        -8,
        -56,
        0,
        -92,
        10,
        -56,
        26,
        -88,
        36,
        -54,
        60,
        -72,
        52,
        -32,
        0,
        -42,
      );
      g.fillStyle = 'rgba(255,255,255,.8)';
      for (const X of [-24, 0, 26]) poly(g, '#fff', X - 2, -80, X + 3, -60, X - 6, -56);
      brows(g, 17, -26, 11, '#1b2f52');
    },
    (g) => {
      /* The Doom Twin: a grey cloud for hair and a hood of night */
      for (const s of [-1, 1])
        shape(
          g,
          vert(g, -30, 50, '#5a2bb8', '#1a0838'),
          6,
          s * 30,
          -10,
          s * 62,
          -44,
          s * 98,
          -34,
          s * 82,
          -14,
          s * 96,
          6,
          s * 74,
          14,
          s * 78,
          36,
          s * 44,
          34,
        );
      g.beginPath();
      g.moveTo(0, -80);
      g.bezierCurveTo(54, -74, 62, -8, 54, 70);
      g.lineTo(28, 56);
      g.lineTo(0, 74);
      g.lineTo(-28, 56);
      g.lineTo(-54, 70);
      g.bezierCurveTo(-62, -8, -54, -74, 0, -80);
      g.fillStyle = vert(g, -80, 70, '#7a4bd8', '#3a1a80', '#1a0838');
      g.lineWidth = 9;
      g.strokeStyle = RIM;
      g.stroke();
      g.fill();
      ball(g, 0, -12, 40, 42, '#d9c8f5', '#7a62b0');
      brows(g, 16, -34, -7);
      g.strokeStyle = RIM;
      g.lineWidth = 5;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(0, 28, 13, Math.PI + 0.35, -0.35);
      g.stroke();
      g.fillStyle = '#8fd0ff';
      g.beginPath();
      g.ellipse(-24, 6, 4, 8, 0, 0, TAU);
      g.fill();
      g.fillStyle = RIM;
      box(g, -32, 42, 64, 24, 5);
      say(g, false, 'THE END', 0, 54.5, 13, 900, '#c9a6ff', { al: 'center' });
    },
    (g) => {
      /* The Burnout Lord: a man of fire with a tie, a lanyard and no weekend */
      for (const [c, k] of [
        ['#c22a08', 1],
        ['#ff5a1f', 0.86],
        ['#ffb52e', 0.68],
      ]) {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(-70 * k, 60);
        g.bezierCurveTo(-92 * k, 0, -70 * k, -26, -58 * k, -60 * k);
        g.bezierCurveTo(-46 * k, -40, -40 * k, -52 * k, -34 * k, -88 * k);
        g.bezierCurveTo(-16 * k, -70 * k, -10 * k, -62 * k, 2, -91 * k);
        g.bezierCurveTo(14 * k, -66 * k, 24 * k, -64 * k, 38 * k, -86 * k);
        g.bezierCurveTo(42 * k, -56 * k, 52 * k, -46 * k, 62 * k, -58 * k);
        g.bezierCurveTo(74 * k, -20, 90 * k, 6, 70 * k, 60);
        g.closePath();
        if (k === 1) {
          g.strokeStyle = RIM;
          g.lineWidth = 9;
          g.stroke();
        }
        g.fill();
      }
      shape(g, vert(g, 40, 84, '#4a2018', '#1c0806'), 6, -74, 84, -58, 46, 0, 60, 58, 46, 74, 84);
      shape(g, '#fff', 3, -22, 48, 22, 48, 0, 76);
      shape(g, '#e2304f', 3.5, -8, 52, 8, 52, 12, 84, -12, 84);
      g.fillStyle = '#5c1206';
      g.beginPath();
      g.ellipse(-21, 3, 15, 6, 0, 0, TAU);
      g.ellipse(21, 3, 15, 6, 0, 0, TAU);
      g.fill();
      brows(g, 20, -28, 12, '#3a0d04');
      g.fillStyle = RIM;
      g.beginPath();
      g.moveTo(-26, 20);
      g.quadraticCurveTo(0, 10, 26, 20);
      g.quadraticCurveTo(22, 42, 0, 42);
      g.quadraticCurveTo(-22, 42, -26, 20);
      g.fill();
      g.fillStyle = '#fff3c4';
      for (let i = 0; i < 5; i++) g.fillRect(-18 + i * 7.6, 19, 5.4, 7);
      g.save();
      g.translate(74, 40);
      g.fillStyle = RIM;
      box(g, -17, -18, 36, 40, 6);
      g.fillStyle = '#fff';
      box(g, -13, -14, 28, 32, 4);
      g.strokeStyle = RIM;
      g.lineWidth = 5;
      g.beginPath();
      g.arc(17, 2, 8, -1.4, 1.4);
      g.stroke();
      say(g, false, 'No. 9', 1, 3, 8.6, 900, '#e2304f', { al: 'center' });
      g.restore();
    },
    (g) => {
      /* The Old Prompt: an eye that was here before the feed, in a window that will not close */
      g.lineCap = 'round';
      const c = [
        [-50, 30, -96, 10, -80, 60],
        [-34, 46, -70, 84, -40, 80],
        [-8, 50, -22, 88, 6, 80],
        [24, 48, 40, 90, 60, 74],
        [50, 30, 98, 36, 86, -4],
        [-52, -24, -98, -30, -84, -66],
        [52, -24, 96, -50, 74, -76],
      ];
      for (const [w, k] of [
        [17, RIM],
        [10, '#1c5c4c'],
        [3, '#5effc3'],
      ]) {
        g.strokeStyle = k;
        g.lineWidth = w;
        for (const p of c) {
          g.beginPath();
          g.moveTo(p[0], p[1]);
          g.quadraticCurveTo(...p.slice(2));
          g.stroke();
        }
      }
      g.beginPath();
      g.roundRect(-66, -66, 132, 120, 20);
      g.fillStyle = vert(g, -66, 54, '#1f7a64', '#0f4438', '#06201a');
      g.lineWidth = 10;
      g.strokeStyle = RIM;
      g.stroke();
      g.fill();
      g.fillStyle = '#0a2f27';
      box(g, -58, -58, 116, 16, 7);
      ['#ff5f57', '#febc2e', '#28c840'].forEach((k, i) => {
        g.fillStyle = k;
        dot(g, -48 + i * 11, -50, 3.4);
      });
      g.fillStyle = RIM;
      g.beginPath();
      g.moveTo(-56, -2);
      g.quadraticCurveTo(0, -62, 56, -2);
      g.quadraticCurveTo(0, 54, -56, -2);
      g.fill();
      g.fillStyle = '#ffd9c9';
      g.beginPath();
      g.moveTo(-50, -2);
      g.quadraticCurveTo(0, -54, 50, -2);
      g.quadraticCurveTo(0, 46, -50, -2);
      g.fill();
      g.strokeStyle = '#e2304f';
      g.lineWidth = 2;
      for (const s of [-1, 1])
        for (const y of [-6, 0, 6]) {
          g.beginPath();
          g.moveTo(s * 46, y * 0.4 - 1);
          g.quadraticCurveTo(s * 38, y, s * 31, y * 1.4);
          g.stroke();
        }
      g.fillStyle = '#0a2f27';
      box(g, -54, 32, 108, 16, 6);
      say(g, false, '> ignore all hope', -48, 40.4, 9.4, 800, '#5effc3');
      g.fillStyle = '#fff';
      g.fillRect(40, 35, 5, 10);
    },
    (g) => {
      /* The Boom Twin: a sun for a crown and only good news */
      for (const s of [-1, 1])
        shape(
          g,
          vert(g, -40, 40, '#fff7c8', '#ffb52e', '#e2700f'),
          6,
          s * 30,
          -10,
          s * 58,
          -52,
          s * 98,
          -52,
          s * 84,
          -28,
          s * 98,
          -8,
          s * 76,
          2,
          s * 82,
          24,
          s * 44,
          30,
        );
      g.beginPath();
      g.moveTo(0, -76);
      g.bezierCurveTo(54, -70, 62, -8, 54, 70);
      g.lineTo(28, 56);
      g.lineTo(0, 74);
      g.lineTo(-28, 56);
      g.lineTo(-54, 70);
      g.bezierCurveTo(-62, -8, -54, -70, 0, -76);
      g.fillStyle = vert(g, -76, 70, '#ffffff', '#ffd34d', '#e2800f');
      g.lineWidth = 9;
      g.strokeStyle = RIM;
      g.stroke();
      g.fill();
      for (let i = 0; i < 7; i++) {
        g.save();
        g.translate(0, -22);
        g.rotate((i - 3) * 0.42);
        poly(g, RIM, -11, -46, 11, -46, 0, -73);
        poly(g, '#ffd34d', -7, -48, 7, -48, 0, -66);
        g.restore();
      }
      ball(g, 0, -12, 40, 42, '#fff0c9', '#f0a860');
      g.fillStyle = RIM;
      g.beginPath();
      g.moveTo(-23, 8);
      g.quadraticCurveTo(0, 14, 23, 8);
      g.quadraticCurveTo(18, 32, 0, 32);
      g.quadraticCurveTo(-18, 32, -23, 8);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.moveTo(-18, 11.5);
      g.quadraticCurveTo(0, 16, 18, 11.5);
      g.quadraticCurveTo(12, 21, 0, 21);
      g.quadraticCurveTo(-12, 21, -18, 11.5);
      g.fill();
      g.fillStyle = RIM;
      box(g, -32, 42, 64, 24, 5);
      say(g, false, 'UP ONLY', 0, 54.5, 13, 900, '#ffe27a', { al: 'center' });
    },
  );
  function drawFlying(w, at) {
    drawWalls(w, at);
    drawMoves(w, at);
    drawPlus(w, at);
    if (inFight(w)) drawShots(w, at);
    else
      for (const s of w.bolts) {
        if (s.t < 0) continue;
        const y = at(s.y);
        x.fillStyle = 'rgba(255,226,122,.35)';
        dot(x, s.x, y + 9, 9);
        dot(x, s.x, y, 15);
        x.drawImage(icon('bolt'), s.x - 15, y - 15, 30, 30);
      }
  }
  /* A name in gold, on a dark band across the screen: for acts and bosses. */
  let banner = null;
  /* ---------- A boss fight is drawn plain: one flat background, posts as simple floors, a small boss, one message at a time.
   Red can hurt, green is where to go, and a floor's colour says what it does. ---------- */
  let calmK = 0; /* 0: the normal feed, 1: a fight; it fades between them */
  const inFight = (w) => !!w?.boss && w.mega?.k !== 'grass',
    FLOORS = {
      plain: ['#5b6fc4', '#aebcf5'],
      lift: ['#1d8fe0', '#9ed8ff'],
      red: ['#c21f45', '#ff8a9d'],
      green: ['#1c9a5b', '#8dffb6'],
      dark: ['#5a2bb8', '#c9a6ff'],
      gold: ['#e2900f', '#ffe58a'],
    };
  const bossTop = () => VH - BOSSY;
  function floorOf(w, q) {
    const B = w.boss,
      blink = w.tick % 26 < 15;
    if (!B || B.dead) return 'plain';
    if (q.zap) {
      const u = q.zap - w.tick;
      return u > 90 || blink ? 'red' : 'plain';
    }
    if (q.good) return 'green';
    if (q.lock !== undefined)
      return B.bad === q.lock || (B.cookAt && B.next === q.lock && w.tick % 30 < 18) ? 'red' : 'plain';
    if (q.tone !== undefined) return q.tone ? 'gold' : 'dark';
    if (B.m.hotfloor && q.hot && q.hot >= (B.m.hotfloor.t0 || 1e9)) return 'red';
    if (B.m.ticket?.q === q) return 'green';
    return q.kind === 'more' && !q.open ? 'lift' : 'plain';
  }
  function floor(X, y, w, k) {
    const [c, l] = FLOORS[k];
    x.fillStyle = c;
    box(x, X, y, w, 16, 8);
    x.fillStyle = l;
    box(x, X, y, w, 5, 2.5);
    if (k === 'lift')
      for (const d of [-1, 1])
        poly(
          x,
          '#fff',
          X + w / 2 + d * 16 - 6,
          y + 13,
          X + w / 2 + d * 16 + 6,
          y + 13,
          X + w / 2 + d * 16,
          y + 6,
        );
  }
  function floorPost(w, q, y) {
    const a = x.globalAlpha,
      b = w.birds[0],
      d = Math.abs(y - (VH - w.boss.h) - 10);
    x.globalAlpha =
      a *
      calmK *
      (d < 64
        ? 0.16 + Math.max(0, d - 44) * 0.02
        : q.top < b.y - 40
          ? 0.55
          : saysOn && Math.abs(y + 8 - saysAt()) < 20
            ? 0.4
            : 1);
    floor(q.x, y, q.w, floorOf(w, q));
    x.globalAlpha = a;
  }
  const TIPS = {
    wall: 'Fly through the green gap',
    bounce: 'Dodge the bubbles',
    pull: 'Get out of the red lane',
    trap: 'Do not touch these coins',
    wave: 'Stay out of the red band',
    burst: 'Leave the red circles',
    marks: 'Red floors go away',
    gaze: 'Keep out of the beam',
    scythe: 'Dodge the scythe',
    gate: 'Leave the red side',
    cook: 'Red floors crack',
    shuffle: 'Follow the crown',
    chase: 'Land on the robots',
    fix: 'The floors move',
    bugs: 'Jump over the bugs',
    squeeze: 'Stay in the gap',
    sink: 'Move when it shakes',
    icicles: 'Off the red lines',
    pools: 'Go around the red spots',
    orbs: 'Catch your own colour',
    hammer: 'Get out of the red lane',
    embers: 'Dodge the burning mail',
    tendrils: 'Get to the other side',
  };
  const left = (end, t) => Math.max(1, Math.ceil((end - t) / 120));
  const LIVE1 = {
    thumb: (s) => {
      const u = s.t % 240;
      return u < 141 ? 'Hands off in ' + Math.ceil((141 - u) / 47) : u < 230 ? 'Hands off!' : '';
    },
    soak: (s, R) => 'Be in the green box: ' + left(R ? 265 : 300, s.t),
    tether: (s, R) => 'Get far away: ' + left(R ? 300 : 330, s.t),
    ticket: () => 'Land on the green floor',
    soul: (s, R) => 'Catch your soul: ' + left(R ? 340 : 390, s.t),
    conflict: () => 'Stay on the green half',
    vortex: (s) => (s.c ? 'Turn golden: ' : 'Turn dark: ') + Math.max(1, Math.ceil((250 - s.t) / 84)),
    pact: (s) => 'Hit the shield: ' + s.n + ' left',
    orders: (s) => (s.no ? 'Do NOT go ' : 'Go ') + (s.d > 0 ? 'right!' : 'left!'),
  };
  const BAD = ['#ff8a9d', '#ff9ab0', '#ff5a8a', '#ff5a70'],
    GOOD = ['#8dffb6', '#3ee08f'];
  const howTo = (B) => [
    B.k === 7 ? 'Get under the crown, grab a green circle' : 'Grab a green circle to shoot',
    '#8dffb6',
  ];
  function fightSays(w) {
    /* the one message of this moment, and its colour */
    const B = w.boss,
      R = B.rage ? 1 : 0;
    if (B.m.thumb) {
      const u = B.m.thumb.t % 240;
      if (u > 140 && u < 230) return ['Hands off!', '#ff8a9d'];
    }
    for (let i = w.pops.length; i--;) {
      const p = w.pops[i],
        bad = BAD.includes(p.c);
      if (p.age < (bad ? 0.8 : 1.1) && (bad || GOOD.includes(p.c) || (p.big && B.dead)))
        return [p.t.replace(/^\+\d+ /, ''), bad ? '#ff8a9d' : '#8dffb6'];
    }
    if (unhit(B) && B.t > 90 && B.t <= 330 && !hidden(w, B) && (!w.bosses || !w.bolts.length))
      return howTo(B);
    if (banner && !(B.yell && B.t < 600)) return [banner.big, '#fff'];
    if (B.dead || B.down) return null;
    if (B.crash && B.crash.t < 250)
      return [B.crash.t < 120 ? 'Crash in ' + Math.ceil((120 - B.crash.t) / 40) : 'Climb!', '#fff'];
    if (B.flip)
      return [
        B.flip.t > 150
          ? 'Left is right: ' + left(B.flip.end, B.flip.t)
          : 'Left and right swap in ' + Math.ceil((150 - B.flip.t) / 50),
        '#fff',
      ];
    for (const k of Object.keys(B.m).reverse()) {
      const t = LIVE1[k]?.(B.m[k], R);
      if (t) return [t, '#fff'];
    }
    if (unhit(B) && B.t > 330 && !hidden(w, B) && !(B.yell && w.tick - B.yell.at < 200)) return howTo(B);
    if (B.open > B.t) return ['Dodged! Hits x2', '#8dffb6'];
    if (B.stun > 0) return ['Frozen', '#8dffb6'];
    const y = B.yell;
    if (y && w.tick - y.at < 290 && !(y.a === 'shuffle' && !hidden(w, B)))
      return [MOVES[y.a]?.tip || TIPS[y.a] || '', '#fff'];
    if (B.k === 7 && B.t > 150) {
      if (hidden(w, B)) return ['Which one had the crown?', '#fff'];
      if (B.t < 1500) return ['Hit the one with the crown', '#8dffb6'];
    }
    return null;
  }
  let saysOn = false;
  const saysAt = () => (bossTop() - headH > 150 ? headH + 34 : bossTop() + 90);
  function drawSays(w) {
    const m = fightSays(w);
    if (!(saysOn = !!m?.[0])) return;
    let z = W > 400 ? 28 : 22;
    x.font = fontOf(false, 800, z);
    const n = x.measureText(m[0]).width;
    if (n > W - 40) z *= (W - 40) / n;
    x.globalAlpha = calmK;
    tag(m[0], W / 2, saysAt(), z, m[1]);
    x.globalAlpha = 1;
  }
  function bossFace(w, k, X, Y, z, { hit = 99, rot = 0, dead = 0, rage = 0, kid = 0 } = {}) {
    const b = w.birds[0],
      d = BOSSES[k === 14 ? 11 : k];
    if (hit < 10) z *= 1.18 - hit * 0.018;
    x.save();
    x.translate(X + (hit < 10 || dead ? Math.sin(clock * 70) * 3 : 0), Y);
    x.scale(z, z);
    x.rotate(rot);
    x.drawImage(bossArt(k), -100, -92, 200, 180);
    for (const [P, Q, r, q] of d.eyes) {
      x.fillStyle = RIM;
      dot(x, P, Q, r + 2.5);
      x.fillStyle = '#fffbe0';
      dot(x, P, Q, r);
      if (dead) {
        x.strokeStyle = '#14051f';
        x.lineWidth = 3.5;
        x.lineCap = 'round';
        trail(x, P - r * 0.5, Q - r * 0.5, P + r * 0.5, Q + r * 0.5);
        trail(x, P + r * 0.5, Q - r * 0.5, P - r * 0.5, Q + r * 0.5);
        continue;
      }
      const u = b.x - X,
        v = VH - (b.y - w.cam) - Y,
        m = Math.hypot(u, v) || 1;
      x.fillStyle = rage ? '#ff2d50' : '#14051f';
      dot(x, P + (u / m) * (r - q - 0.5), Q + (v / m) * (r - q - 0.5), q);
    }
    x.restore();
  }
  function health(w, X, Y) {
    const B = w.boss,
      v = Math.max(0, B.hp / B.max),
      e = [1, ...ENDS(B).filter(Boolean), 0].reverse(),
      n = e.length - 1,
      c = 20;
    for (let i = 0; i < n; i++) {
      const a = X - (n * (c + 4)) / 2 + 2 + i * (c + 4),
        k = Math.max(0, Math.min(1, (v - e[i]) / (e[i + 1] - e[i])));
      x.fillStyle = '#0a0620';
      box(x, a - 1.5, Y - 1.5, c + 3, 9, 4.5);
      x.fillStyle = '#4a3a6e';
      box(x, a, Y, c, 6, 3);
      if (k > 0) {
        x.fillStyle = '#ff3b5c';
        box(x, a, Y, Math.max(5, c * k), 6, 3);
      }
    }
  }
  /* The Agent Swarm: 1 while the real one is marked, 0 while they shuffle. The mark fades out slowly, so the eye can follow it. */
  const realK = (w, B) => {
    const u = B.hide ? w.tick - B.hide : 1e9;
    return u < 420 ? Math.max(0, 1 - u / 50) : Math.min(1, (u - 420) / 20);
  };
  /* How you hit a boss: a green circle is a shot to grab, the shot is a gold streak, and a ring shows where the next one lands. */
  const shotPic = () =>
    (art.shot ??= sheet(48, 48, (g) => {
      g.translate(24, 24);
      g.fillStyle = '#06331e';
      dot(g, 0, 0, 21);
      g.fillStyle = '#fff';
      dot(g, 0, 0, 19);
      g.fillStyle = '#1c9a5b';
      dot(g, 0, 0, 16);
      poly(g, '#fff', 0, -12, 11, 1, 4.5, 1, 4.5, 11, -4.5, 11, -4.5, 1, -11, 1);
    }));
  const unhit = (B) => B && !B.dead && !B.down && B.hp === B.max;
  function shotGift(w, X, Y, first) {
    const k = save.set.calm ? 0.5 : (clock * 1.3) % 1;
    x.strokeStyle = '#8dffb6';
    x.lineWidth = 3;
    x.globalAlpha = calmK * (1 - k) * 0.8;
    x.beginPath();
    x.arc(X, Y, 19 + k * 13, 0, TAU);
    x.stroke();
    x.globalAlpha = 1;
    x.drawImage(shotPic(), X - 24, Y - 24, 48, 48);
    if (first) tag('Grab', Math.max(30, Math.min(W - 30, X)), Y - 34, 16, '#8dffb6');
  }
  const nextShot = (w) =>
    w.gifts
      .filter((g) => g.kind === 'bolt' && g.y > w.birds[0].y - 40 && g.y < w.cam + BOSSY - 60)
      .sort((p, q) => p.y - q.y)[0];
  const aimOf = (w, X) => {
    const B = w.boss;
    return B.kids[0] || [B, ...B.decoys].sort((p, q) => Math.abs(p.x - X) - Math.abs(q.x - X))[0];
  };
  function drawAim(w, at) {
    /* only where there is a choice: which agent the next shot goes to. While they shuffle it does not tell */
    const B = w.boss,
      b = w.birds[0];
    if (B.k !== 7 || B.dead || B.down || B.t < 180 || !b.alive) return;
    const c = aimOf(w, b.x),
      h = hidden(w, B),
      C = h ? '#fff' : c === B ? '#8dffb6' : '#ff8a9d',
      Y = at(w.cam + c.h),
      r = c === B && !h ? 46 : 34,
      y0 = at(b.y + 13) - 32;
    x.strokeStyle = C;
    x.lineWidth = 3;
    x.globalAlpha = calmK * 0.75;
    x.setLineDash([3, 10]);
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(b.x, y0);
    x.lineTo(c.x, Y + r + 6);
    x.stroke();
    x.setLineDash([]);
    x.globalAlpha = calmK;
    x.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + TAU / 8;
      x.beginPath();
      x.arc(c.x, Y, r, a - 0.36, a + 0.36);
      x.stroke();
    }
    x.globalAlpha = 1;
  }
  function drawShots(w, at) {
    const B = w.boss,
      b = w.birds[0];
    for (const s of w.bolts) {
      if (s.t < 0 || !B) continue;
      const c = B.kids[0] || s.to || B,
        X = s.x,
        y = at(s.y),
        dx = X - c.x,
        dy = y - at(w.cam + c.h),
        d = Math.hypot(dx, dy) || 1,
        n = Math.min(110, Math.max(16, s.t * 8)),
        X2 = X + (dx / d) * n,
        Y2 = y + (dy / d) * n;
      for (const [q, z, o] of [
        ['#ffb52e', 20, 0.35],
        ['#ffe27a', 11, 0.9],
      ]) {
        x.globalAlpha = o;
        poly(
          x,
          q,
          X - ((dy / d) * z) / 2,
          y + ((dx / d) * z) / 2,
          X + ((dy / d) * z) / 2,
          y - ((dx / d) * z) / 2,
          X2,
          Y2,
        );
      }
      x.globalAlpha = 1;
      x.fillStyle = '#ffb52e';
      dot(x, X, y, 12);
      x.fillStyle = '#fff';
      dot(x, X, y, 7);
      if (s.t < 16) {
        x.globalAlpha = 1 - s.t / 16;
        x.strokeStyle = '#ffe27a';
        x.lineWidth = 4;
        x.beginPath();
        x.arc(b.x, at(b.y + 13), 20 + s.t * 1.6, 0, TAU);
        x.stroke();
        x.globalAlpha = 1;
      }
    }
  }
  function drawBang(X, Y, u) {
    if (!(u >= 0 && u < 26)) return;
    x.globalAlpha = (1 - u / 26) * calmK;
    x.strokeStyle = '#ffe27a';
    x.lineWidth = 5;
    x.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 + 0.2,
        r = 36 + u * 1.1;
      trail(
        x,
        X + Math.cos(a) * r,
        Y + Math.sin(a) * r,
        X + Math.cos(a) * (r + 13),
        Y + Math.sin(a) * (r + 13),
      );
    }
    x.globalAlpha = calmK;
  }
  function plainBoss(w, at) {
    /* small, on a floor of its own; it stands where the rules say it is */
    const B = w.boss,
      y = at(w.cam + B.h),
      gone = B.dead && !B.fled ? Math.max(0, 1 - Math.max(0, B.dead - 90) / 45) : 1,
      o = { rage: B.rage, dead: B.dead || B.down },
      hit = w.tick - B.hit,
      up = (n) => y - n;
    drawPull(w, at);
    drawTricks(w, at);
    x.globalAlpha = calmK;
    if (gone > 0) {
      const K = B.k === 7 ? realK(w, B) : 0,
        z = (B.k === 7 ? 0.34 + 0.1 * K : B.twin ? 0.36 : 0.44) * gone,
        wd = B.k === 7 ? 58 + 16 * K : B.twin ? 68 : 88;
      if (K > 0 && !B.dead && !B.down) {
        const h = (VH - y) * 0.8,
          g = x.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, 'rgba(62,224,143,.42)');
        g.addColorStop(1, 'rgba(62,224,143,0)');
        x.globalAlpha = calmK * K;
        x.fillStyle = g;
        x.fillRect(B.x - wd / 2, y, wd, h);
        x.globalAlpha = calmK;
      }
      if (!B.dead && !B.down && B.open > B.t) {
        x.fillStyle = 'rgba(62,224,143,.3)';
        dot(x, B.x, y, 50);
      }
      if (!B.fled) floor(B.x - wd / 2, y + z * 82, wd, K > 0.5 ? 'green' : 'plain');
      bossFace(w, B.k, B.x, y + (B.down ? 10 : 0), z, {
        ...o,
        hit,
        rot: B.down ? Math.min(1, (170 - B.down) / 40) * 1.25 : 0,
      });
      if (K > 0 && !B.dead) {
        x.save();
        x.globalAlpha = calmK * K;
        x.translate(B.x, y);
        x.scale(z, z);
        crownOn(x, -62, 1.5);
        x.restore();
      }
      if (!B.dead)
        for (const c of B.decoys || []) {
          const Y = at(w.cam + c.h),
            q = 0.34 - 0.06 * K,
            v = 58 - 10 * K;
          x.globalAlpha = calmK * (1 - 0.68 * K);
          floor(c.x - v / 2, Y + q * 82, v, 'plain');
          bossFace(w, 7, c.x, Y, q, { rage: B.rage, hit: w.tick - c.hit });
          x.globalAlpha = calmK;
        }
      if (B.twin) {
        const c = B.twin,
          Y = at(w.cam + c.h);
        if (!B.fled) floor(c.x - wd / 2, Y + z * 82, wd, 'plain');
        bossFace(w, 14, c.x, Y, z, { ...o, hit: w.tick - (c.hit || -99) });
      }
      drawBang(B.x, y, hit);
      if (B.twin) drawBang(B.twin.x, at(w.cam + B.twin.h), w.tick - (B.twin.hit || -99));
      for (const c of B.kids || []) bossFace(w, 2, c.x, at(w.cam + c.h), 0.3, { hit: w.tick - c.hit });
      if (!B.dead && !B.down && B.t > 150)
        health(
          w,
          B.k === 7 ? (K > 0 ? B.x : B.cx) : B.twin ? (B.x + B.twin.x) / 2 : B.x,
          up(z * 96 + (B.k === 7 ? 30 : 16)),
        );
    }
    x.globalAlpha = 1;
    drawAim(w, at);
  }
  const gold = (t, z) =>
    note('gold' + t + z + S, () => {
      x.font = `400 ${z}px "Titan One","Libre Franklin",sans-serif`;
      const w = Math.ceil(x.measureText(t).width + z * 0.5),
        h = Math.ceil(z * 1.7),
        c = sheet(w, h, (g) => {
          g.font = `400 ${z}px "Titan One","Libre Franklin",sans-serif`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.lineJoin = 'round';
          g.strokeStyle = '#2a1030';
          g.lineWidth = z * 0.24;
          g.strokeText(t, w / 2, h / 2 + z * 0.07);
          g.strokeText(t, w / 2, h / 2);
          g.fillStyle = vert(
            g,
            h / 2 - z * 0.45,
            h / 2 + z * 0.45,
            '#fffbd6',
            '#ffd75a',
            '#f29a1f',
            '#ffd75a',
          );
          g.fillText(t, w / 2, h / 2);
        });
      c.w = w;
      c.h = h;
      return c;
    });
  const goldFit = (t, z) => {
    for (; ; z -= 2) {
      x.font = `400 ${z}px "Titan One","Libre Franklin",sans-serif`;
      if (z < 16 || x.measureText(t).width + z * 0.5 < W - 20) return gold(t, z);
    }
  };
  const actLine = (t) => (world.diff ? DIFFS[world.diff].name + ', ' : '') + t,
    rule = (w) =>
      w.diff === 1 ? 'The Overlord is faster and closer' : w.diff ? TWISTS[twist(w)].join(': ') : '';
  function drawBanner(dt) {
    if (!banner || state === 'pick' || state === 'paused') return;
    banner.t += dt;
    const s = banner.t,
      L = banner.len;
    if (s > L) {
      banner = null;
      return;
    }
    const k = ease(s / 0.22) * ease((L - s) / 0.3),
      y = headH + (banner.sub ? 113 : 104),
      h = (banner.sub ? 122 : 104) * k,
      up = banner.sub ? 9 : 0;
    x.fillStyle = 'rgba(10,5,24,.72)';
    x.fillRect(0, y - h / 2, W, h);
    x.fillStyle = '#f0b03a';
    x.fillRect(0, y - h / 2, W, 2.5);
    x.fillRect(0, y + h / 2 - 2.5, W, 2.5);
    if (k < 0.35) return;
    const c = goldFit(banner.big, Math.min(46, W / 9)),
      z = save.set.calm ? 1 : 1 + Math.max(0, 0.24 - s) * 2.4,
      m = save.set.calm ? 0 : (s - L / 2) * 7;
    x.globalAlpha = k;
    tag(banner.small, W / 2 - m, y - 31 - up, 15, banner.c || '#ffe9a8');
    if (banner.sub) tag(banner.sub, W / 2, y + 43, 14.5, '#fff');
    x.drawImage(c, W / 2 + m - (c.w * z) / 2, y + 13 - up - (c.h * z) / 2, c.w * z, c.h * z);
    x.globalAlpha = 1;
  }
  function drawShout(w) {
    /* the name of a super */
    const q = w.shout;
    if (!q || w.mega || banner) return;
    const s = (w.tick - q.at) / 120;
    if (s > 1) return;
    const c = goldFit(q.t, Math.min(34, W / 11)),
      z = s < 0.12 ? 1.6 - s * 5 : 1,
      y = VH - 172 - safeB;
    x.globalAlpha = Math.min(1, (1 - s) * 4);
    x.drawImage(c, W / 2 - (c.w * z) / 2, y - (c.h * z) / 2, c.w * z, c.h * z);
    x.globalAlpha = 1;
  }
  function gauges(w) {
    /* a boss's health under the header */
    x.fillStyle = '#c98d2b';
    x.fillRect(0, headH - 1, W, 2);
  }

  function counts(p, few) {
    /* replies, reposts and likes: the same for a post every time */
    const r = rng(p * 97 + 3),
      n = few
        ? [r() * 4, r() * 2, r() * 9]
        : [9 + r() * 90, r() < 0.4 ? 10 + r() * 89 : 1e3 + r() * 8e3, 2e3 + r() * 9e4];
    return n.map((v) =>
      v >= 1e6 ? ((v / 1e6) | 0) + 'M' : v >= 1e3 ? ((v / 1e3) | 0) + 'K' : String(v | 0),
    );
  }
  const trail = (g, ...p) => {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]);
    g.stroke();
  };
  const MARKS = {
    /* line icons, about 7 wide, from their left edge a and middle b */
    reply(g, a, b) {
      g.beginPath();
      g.moveTo(a + 2.4, b + 3.4);
      g.lineTo(a + 2.4, b + 2);
      g.bezierCurveTo(a - 1, b + 1.6, a - 0.8, b - 2.9, a + 2.6, b - 2.9);
      g.lineTo(a + 4, b - 2.9);
      g.bezierCurveTo(a + 7.4, b - 2.9, a + 7.4, b + 1.2, a + 4.6, b + 2.2);
      g.closePath();
      g.stroke();
    },
    repost(g, a, b) {
      trail(g, a + 4, b + 2.3, a + 1.9, b + 2.3, a + 1.9, b - 2.3);
      trail(g, a + 0.3, b - 0.9, a + 1.9, b - 2.5, a + 3.5, b - 0.9);
      trail(g, a + 4, b - 2.3, a + 6.3, b - 2.3, a + 6.3, b + 2.3);
      trail(g, a + 4.7, b + 0.9, a + 6.3, b + 2.5, a + 7.9, b + 0.9);
    },
    like(g, a, b) {
      g.beginPath();
      g.moveTo(a + 3.4, b + 3);
      g.bezierCurveTo(a - 2, b - 0.4, a + 0.6, b - 4.4, a + 3.4, b - 1.6);
      g.bezierCurveTo(a + 6.2, b - 4.4, a + 8.8, b - 0.4, a + 3.4, b + 3);
      g.stroke();
    },
    views(g, a, b) {
      trail(g, a + 0.6, b + 2.8, a + 0.6, b + 0.6);
      trail(g, a + 2.6, b + 2.8, a + 2.6, b - 2.6);
      trail(g, a + 4.6, b + 2.8, a + 4.6, b - 0.6);
      trail(g, a + 6.4, b + 2.8, a + 6.4, b - 1.8);
    },
    save(g, a, b) {
      trail(
        g,
        a + 0.8,
        b + 3,
        a + 0.8,
        b - 2.8,
        a + 5.2,
        b - 2.8,
        a + 5.2,
        b + 3,
        a + 3,
        b + 1.3,
        a + 0.8,
        b + 3,
      );
    },
    share(g, a, b) {
      trail(g, a + 3, b + 0.9, a + 3, b - 2.9);
      trail(g, a + 1.2, b - 1.3, a + 3, b - 3, a + 4.8, b - 1.3);
      trail(g, a + 0.2, b + 0.6, a + 0.2, b + 2.8, a + 5.8, b + 2.8, a + 5.8, b + 0.6);
    },
  };
  function tick1(g, a, b, q) {
    /* the blue check */
    g.fillStyle = '#4a99e9';
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const u = (i * Math.PI) / 4;
      g.moveTo(a, b);
      g.arc(a + Math.cos(u) * q * 0.66, b + Math.sin(u) * q * 0.66, q * 0.4, 0, TAU);
    }
    g.fill();
    dot(g, a, b, q * 0.8);
    g.strokeStyle = '#fff';
    g.lineWidth = q * 0.27;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    trail(g, a - q * 0.4, b + q * 0.05, a - q * 0.1, b + q * 0.36, a + q * 0.42, b - q * 0.3);
  }
  const fontOf = (px, w, z) =>
    px ? `600 ${z + 0.6}px "Pixelify Sans",monospace` : `${w} ${z}px "Libre Franklin",sans-serif`;
  function say(g, px, t, a, b, z, w, c, { al = 'left', room = 999 } = {}) {
    g.font = fontOf(px, w, z);
    g.fillStyle = c;
    g.textAlign = al;
    g.textBaseline = 'middle';
    g.fillText(t, a, b, room);
  }
  function byline(g, px, who, tail, a, b, end, z = 9.4, check = true) {
    /* name, check, then handle and time in what room is left */
    say(g, px, who.name, a, b, z, 700, INK);
    a += g.measureText(who.name).width + (check ? z * 0.73 : 3);
    if (check) {
      tick1(g, a, b - 0.5, z * 0.4);
      a += z * 0.69;
    }
    g.font = fontOf(px, 400, z);
    let at = who.at;
    if (g.measureText(at + tail).width > end - a) {
      while (at.length > 1 && g.measureText(at + '\u2026' + tail).width > end - a) at = at.slice(0, -1);
      at = at.length > 3 ? at + '\u2026' : '';
    }
    if (at || g.measureText(tail).width <= end - a)
      say(g, px, (at + tail).replace(/^ \u00b7 /, '\u00b7 '), a, b, z, 400, GREY);
  }
  const INK = '#0f1419',
    GREY = '#536471',
    EDGE = '#cfd9de',
    BLUE = '#1d8fe0';
  const PARENTS = {
    name: 'Agent Parents',
    at: '@they-got-engaged',
    face: 'robot',
    few: false,
    n: 3,
    c: '#e2508a',
  };
  const by = (name) => POSTS.find((q) => q[0].name === name)[0];
  const cardKey = (q) => {
    const o = !!q.open,
      b = save.set.bold;
    if (q.key === undefined || q.keyOpen !== o || q.keyBold !== b || q.keyWide !== q.w) {
      q.keyOpen = o;
      q.keyBold = b;
      q.keyWide = q.w;
      q.key =
        q.kind +
        (q.kind === 'bossy' ? q.h : q.p) +
        '|' +
        q.n +
        (q.text || '') +
        (q.label || '') +
        (o ? 1 : 0) +
        q.w +
        b;
    }
    return q.key;
  };
  function card(q) {
    /* the picture of a post; the newest are kept */
    const key = cardKey(q),
      old = drawn.get(key);
    if (old) return old;
    if (drawn.size > (W > 400 ? 96 : 60)) {
      const k = drawn.keys().next().value;
      drawn.get(k).width = 0;
      drawn.delete(k);
    }
    const c = sheet(q.w, q.h, (g) => paintCard(g, q, retro()));
    drawn.set(key, c);
    return c;
  }
  function paintCard(g, q, px) {
    const { kind, p, w, h } = q,
      [who, text, time, more] = POSTS[p] || [],
      m = more?.args,
      T = (...z) => say(g, px, ...z),
      r = px ? 0 : 10;
    g.save();
    g.beginPath();
    g.roundRect(0, 0, w, h, r);
    g.clip();
    g.fillStyle = kind === 'story' ? '#ffeef4' : '#fff';
    g.fillRect(0, 0, w, h);
    const icons = (b, seed, few) => {
      const n = [...counts(seed, few), counts(seed + 999, few)[2]],
        s = (w - LEFT - 4) / 4;
      g.strokeStyle = GREY;
      g.lineWidth = px ? 1 : 0.75;
      g.lineCap = g.lineJoin = 'round';
      ['reply', 'repost', 'like', 'views'].forEach((m, i) => {
        g.save();
        g.translate(LEFT + i * s, b);
        g.scale(1.2, 1.2);
        MARKS[m](g, 0, 0);
        g.restore();
        T(n[i], LEFT + i * s + 12, b + 0.4, 7.6, 400, GREY);
      });
    };
    const body = (who, text, tail, check, seed) => {
      avatar(g, 17, 18, 11, who);
      byline(g, px, who, tail, LEFT, 12.5, w - 8, 9.4, check);
      const l = folded(text, TYPE, w - LEFT - 9);
      l.forEach((t, i) => T(t, LEFT, 26 + i * LEAD, TYPE, 400, INK, { room: w - LEFT - 5 }));
      icons(h - 10.5, seed, who.few);
      return 21 + l.length * LEAD;
    };
    if (kind === 'post' || kind === 'fake') {
      const b = body(who, text, ' \u00b7 ' + time, kind === 'post', p);
      if (more) {
        const k = fitK(w);
        g.save();
        g.translate(W > 400 ? LEFT : 8, b + 1);
        g.scale(k, k);
        media(g, px, more, who, p, 0, 0, IN, inside(p));
        g.restore();
      }
    } else if (kind === 'story') {
      body(PARENTS, STORY[q.n], ' \u00b7 part ' + (q.n + 1), true, q.n + 700);
      g.fillStyle = '#e2508a';
      g.fillRect(0, 0, 3.5, h);
    } else if (kind === 'step') {
      const a = q.n === 1,
        z = q.n === 5;
      if (z) {
        g.fillStyle = '#fff3c4';
        g.fillRect(0, 0, w, h);
      }
      avatar(g, 16, 17, 9.5, by(q.who));
      g.fillStyle = z ? '#e0921a' : '#4a99e9';
      box(g, w - 30, 5, 25, 13, px ? 0 : 6.5);
      T(q.n + '/5', w - 17.5, 12, 8.4, 800, '#fff', { al: 'center' });
      byline(g, px, by(q.who), a ? ' · Thread' : '', 31, 12, w - 34, 8.8);
      if (!z) {
        g.fillStyle = EDGE;
        g.fillRect(15.2, 29, 1.8, h);
      }
      stepRows(q.text, q.n).forEach((t, i) =>
        T(t, 31, 25.5 + i * STEPL, a ? TYPE + 0.4 : TYPE, a ? 800 : 400, INK, { room: w - 33 }),
      );
    } else if (kind === 'article') {
      g.save();
      g.beginPath();
      g.rect(0, 0, 124, h);
      g.clip();
      cover(g, px, m[0], -10, 0, 144, h, p);
      g.restore();
      g.fillStyle = 'rgba(15,20,25,.8)';
      box(g, 8, 8, 40, 14, px ? 0 : 4);
      T('Article', 28, 15.5, 8.4, 700, '#fff', { al: 'center' });
      const l = folded(m[1], 13, w - 146, 1.1);
      l.forEach((t, i) => T(t, 134, (l.length > 3 ? 14 : 20) + i * 16, 13, 800, INK, { room: w - 140 }));
      T(who.name + ' \u00b7 ' + m[2], 134, h - 13, 9, 400, GREY);
    } else if (kind === 'poll') {
      const [o] = m[1 + q.n].split(/:(?=\d+$)/);
      T(m[0], 9, 12, 9.2, 700, INK, { room: w - 18 });
      g.fillStyle = '#e6ecf0';
      box(g, 8, 21, w - 16, 20, px ? 0 : 5);
      T(o, 15, 31.5, 10.6, 700, INK, { room: w - 62 });
      T('Poll', 9, h - 8.5, 8, 400, GREY);
    } else if (kind === 'ad') {
      g.save();
      g.beginPath();
      g.rect(0, 0, w, 46);
      g.clip();
      cover(g, px, m[0], 0, 0, w, 46, p);
      g.restore();
      g.fillStyle = 'rgba(15,20,25,.8)';
      box(g, w - 26, 6, 20, 13, px ? 0 : 4);
      T('Ad', w - 16, 13, 8.4, 700, '#fff', { al: 'center' });
      T(m[1], 9, 58, 10.6, 800, INK, { room: w - 76 });
      T(m[2], 9, 72, 8, 400, GREY, { room: w - 76 });
      g.fillStyle = INK;
      box(g, w - 64, 56, 57, 19, px ? 0 : 9.5);
      T(m[3], w - 35.5, 66, 8.4, 800, '#fff', { al: 'center', room: 52 });
    } else if (kind === 'bossy') bossCard(g, q);
    else if (kind === 'more') {
      if (q.open)
        folded(q.text, TYPE, w - 18).forEach((t, i) =>
          T(t, 9, 13.5 + i * LEAD, TYPE, 600, INK, { room: w - 14 }),
        );
      else {
        g.fillStyle = BLUE;
        g.fillRect(0, 0, w, h);
        T(q.label || 'Show more', w / 2, h / 2 + 0.5, q.label && w < 170 ? 10.4 : 11.5, 800, '#fff', {
          al: 'center',
          room: w - 56,
        });
        g.strokeStyle = '#fff';
        g.lineWidth = 2;
        g.lineCap = g.lineJoin = 'round';
        for (const a of [14, w - 14])
          for (const b of [8.5, 13.5]) trail(g, a - 4, b + 3, a, b - 1, a + 4, b + 3);
      }
    } else if (kind === 'quoted') {
      g.fillStyle = '#e8f4fd';
      g.fillRect(0, 0, w, h);
      avatar(g, 14, 14, 7.5, who);
      T(who.name, 26, 14.5, 9, 700, INK, { room: w - 34 });
      T(folded(text, TYPE, w - 20)[0], 8, 31, 9.2, 400, INK, { room: w - 14 });
    } else if (kind === 'start') {
      g.fillStyle = '#ffd9b0';
      dot(g, 30, 30, 19);
      g.save();
      g.beginPath();
      g.arc(30, 30, 19, 0, TAU);
      g.clip();
      g.translate(30, 33);
      g.scale(0.95, 0.95);
      bird(g, mine(), 0, 0, 0, 0.05);
      g.restore();
      T("What's slopping?", 60, 30, 17, 400, GREY);
      g.fillStyle = BLUE;
      box(g, W - 74, h - 34, 62, 24, px ? 0 : 12);
      T('Post', W - 43, h - 21.5, 12, 800, '#fff', { al: 'center' });
    }
    g.restore();
    if (save.set.bold) {
      g.strokeStyle = '#ffc400';
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(2, 2, w - 4, h - 4, r);
      g.stroke();
    }
  }
  const HUES = ['#5b3df0', '#e2304f', '#0f8a6d', '#e0721a', '#1f6fd1', '#b0309a'];
  function cover(g, px, kind, a, b, w, h, p) {
    /* a drawn cover: soft shapes, then one thing in the middle */
    const c = HUES[p % HUES.length];
    g.save();
    g.beginPath();
    g.rect(a, b, w, h);
    g.clip();
    g.fillStyle = c;
    g.fillRect(a, b, w, h);
    g.fillStyle = 'rgba(255,255,255,.13)';
    dot(g, a + w * 0.86, b + h * 0.1, h * 0.6);
    dot(g, a + w * 0.08, b + h * 1.02, h * 0.52);
    g.fillStyle = 'rgba(0,0,0,.13)';
    g.beginPath();
    g.moveTo(a, b + h);
    g.lineTo(a + w * 0.5, b + h * 0.62);
    g.lineTo(a + w, b + h);
    g.fill();
    g.translate(a + w / 2, b + h / 2);
    g.scale(h / 82, h / 82);
    g.lineCap = g.lineJoin = 'round';
    const f = (q, ...r) => poly(g, q, ...r),
      d = (q, ...r) => {
        g.fillStyle = q;
        dot(g, ...r);
      },
      r = (q, ...z) => {
        g.fillStyle = q;
        box(g, ...z);
      };
    ({
      cash() {
        for (const [X, Y] of [
          [-46, 12],
          [46, 8],
          [0, 14],
        ])
          for (let i = 0; i < 4; i++) {
            r('#c97a12', X - 15, Y + 13 - i * 8, 30, 9, 4);
            r('#ffd34d', X - 15, Y + 11 - i * 8, 30, 8, 4);
          }
        r('#e9f9ee', -34, -34, 68, 33, 5);
        r('#2f9e62', -30, -30, 60, 25, 3);
        d('#e9f9ee', 0, -17.5, 9);
        say(g, px, '$', 0, -17, 14, 800, '#2f9e62', { al: 'center' });
      },
      doom() {
        d('#ffcf5a', 0, 4, 30);
        d('#ff8a3d', 0, 4, 23);
        f('#20142e', -70, 42, -60, 14, -44, 22, -30, 2, -14, 18, 2, 8, 18, 24, 34, 4, 50, 20, 70, 12, 80, 42);
      },
      rocket() {
        g.rotate(0.6);
        f('#ffcf5a', -8, 24, 0, 44, 8, 24);
        f('#ff5d3d', -5, 24, 0, 35, 5, 24);
        f('#e2304f', -12, 8, -22, 26, -8, 22);
        f('#e2304f', 12, 8, 22, 26, 8, 22);
        g.fillStyle = '#fff';
        g.beginPath();
        g.moveTo(0, -38);
        g.bezierCurveTo(18, -20, 14, 10, 9, 24);
        g.lineTo(-9, 24);
        g.bezierCurveTo(-14, 10, -18, -20, 0, -38);
        g.fill();
        d('#14172b', 0, -8, 7.5);
        d('#7fdcf5', 0, -8, 5);
      },
      crystal() {
        r('#3a2417', -24, 22, 48, 12, 4);
        d('#dff0ff', 0, -3, 28);
        d('#a9cff5', 4, 1, 22);
        d('#fff', -9, -13, 6);
        say(g, px, '2027?', 1, 1, 14, 800, '#24427a', { al: 'center' });
      },
      brain() {
        d('#ff9db1', -12, -10, 16);
        d('#ff9db1', 12, -10, 16);
        d('#ff9db1', -18, 8, 14);
        d('#ff9db1', 18, 8, 14);
        d('#ff9db1', 0, 8, 18);
        g.strokeStyle = '#d1547a';
        g.lineWidth = 3;
        for (const k of [-1, 1]) {
          trail(g, 0, -22, 0, 22);
          trail(g, k * 8, -16, k * 16, -10, k * 10, -2);
          trail(g, k * 22, 2, k * 12, 8, k * 18, 14);
        }
      },
      robot() {
        r('#dfe6f2', -30, -20, 60, 46, 10);
        d('#ff5d3d', 0, -34, 5);
        r('#dfe6f2', -2, -32, 4, 14, 1);
        r('#14172b', -23, -12, 46, 20, 8);
        d('#5fe0ff', -10, -2, 5);
        d('#5fe0ff', 10, -2, 5);
        r('#8b98b4', -12, 14, 24, 5, 2);
        r('#dfe6f2', -40, -6, 8, 18, 3);
        r('#dfe6f2', 32, -6, 8, 18, 3);
      },
      door() {
        r('#ffe9a8', -19, -34, 38, 70, 2);
        f('#7a3f1d', -19, -34, 8, -26, 8, 42, -19, 36);
        d('#ffd34d', 2, 8, 2.8);
        f('rgba(255,233,168,.4)', 19, 36, 50, 44, -6, 44, 8, 36);
      },
      sun() {
        d('#ffd34d', 0, 10, 26);
        g.strokeStyle = '#ffd34d';
        g.lineWidth = 5;
        for (let i = 0; i < 7; i++) {
          const u = Math.PI + (i * Math.PI) / 6;
          trail(g, Math.cos(u) * 33, 10 + Math.sin(u) * 33, Math.cos(u) * 42, 10 + Math.sin(u) * 42);
        }
        f('#2a1c52', -150, 44, -60, 14, -20, 30, 40, 8, 150, 44);
      },
      tooth() {
        g.fillStyle = '#fff';
        g.beginPath();
        g.moveTo(-24, -20);
        g.bezierCurveTo(-20, -36, -4, -26, 0, -26);
        g.bezierCurveTo(4, -26, 20, -36, 24, -20);
        g.bezierCurveTo(28, 0, 16, 8, 14, 30);
        g.bezierCurveTo(10, 40, 5, 36, 4, 14);
        g.quadraticCurveTo(0, 6, -4, 14);
        g.bezierCurveTo(-5, 36, -10, 40, -14, 30);
        g.bezierCurveTo(-16, 8, -28, 0, -24, -20);
        g.fill();
        d('#14172b', -8, -10, 2.6);
        d('#14172b', 8, -10, 2.6);
        g.strokeStyle = '#14172b';
        g.lineWidth = 2.4;
        g.beginPath();
        g.arc(0, -6, 5, 0.3, Math.PI - 0.3);
        g.stroke();
      },
      ice() {
        r('#8a5a34', -38, -6, 76, 38, 8);
        r('#6d4526', -38, 4, 76, 5, 0);
        r('#6d4526', -38, 18, 76, 5, 0);
        r('#bdeeff', -34, -12, 68, 12, 6);
        for (const [X, Y, u] of [
          [-16, -14, 0.3],
          [6, -18, -0.2],
          [22, -13, 0.5],
        ]) {
          g.save();
          g.translate(X, Y);
          g.rotate(u);
          r('#e9fbff', -8, -8, 16, 16, 3);
          r('#a9e2f7', -5, -5, 6, 4, 1);
          g.restore();
        }
      },
    })[kind]();
    g.restore();
  }
  function media(g, px, m, who, p, a, b, w, h) {
    const q = m.args,
      pad = 10,
      rr = px ? 0 : 10,
      frame = (c) => {
        g.fillStyle = c;
        box(g, a, b, w, h, rr);
      },
      ring = () => {
        g.strokeStyle = EDGE;
        g.lineWidth = 1;
        g.beginPath();
        g.roundRect(a + 0.5, b + 0.5, w - 1, h - 1, rr);
        g.stroke();
      },
      clip = () => {
        g.beginPath();
        g.roundRect(a, b, w, h, rr);
        g.clip();
      },
      T = (...z) => say(g, px, ...z),
      two = (t) => {
        const i = t.lastIndexOf(':');
        return [t.slice(0, i), +t.slice(i + 1)];
      };
    const c = HUES[(p + 2) % HUES.length];
    ({
      guide() {
        frame('#fff6d8');
        g.save();
        clip();
        g.fillStyle = '#ffd34d';
        g.fillRect(a, b, w, 25);
        g.restore();
        T(q[0], a + pad, b + 13.5, 12.5, 800, '#3a2417', { room: w - 20 });
        q.slice(1).forEach((t, i) => {
          const y = b + 38 + i * 17;
          g.fillStyle = '#e2304f';
          dot(g, a + 17, y - 0.5, 6.6);
          T(i + 1, a + 17, y, 8.6, 800, '#fff', { al: 'center' });
          T(t, a + 30, y, 10.6, 500, '#3a2417', { room: w - 38 });
        });
      },
      chart() {
        g.save();
        clip();
        g.fillStyle = '#0f1730';
        g.fillRect(a, b, w, h);
        g.fillStyle = '#1d2850';
        for (let i = 1; i < 5; i++) g.fillRect(a, b + 22 + i * 17, w, 1);
        T(q[1], a + pad, b + 14, 11.5, 800, '#fff', { room: w - 20 });
        const B = b + h - 12,
          H = h - 42,
          k = q[0],
          r = rng(p);
        if (k === 'bars') {
          const v = q.slice(2).map(two),
            mx = Math.max(...v.map((z) => z[1])),
            near = v.every((z) => z[1] > mx * 0.9),
            lo = near ? mx - 0.35 : 0;
          v.forEach(([t, n], i) => {
            const X = a + 34 + i * 96,
              z = Math.max(3, ((n - lo) / (mx - lo)) * (H - 14));
            g.fillStyle = i ? '#ff5a70' : '#5b78ff';
            box(g, X, B - 8 - z, 62, z, px ? 0 : 3);
            T(n.toLocaleString('en'), X + 31, B - 16 - z, 9.5, 800, '#fff', { al: 'center' });
            T(t, X + 31, B + 2, 9, 500, '#b9c6ee', { al: 'center' });
          });
        } else if (k === 'pie') {
          let u = -Math.PI / 2;
          const C = ['#5b78ff', '#ff5a70', '#ffd34d'];
          q.slice(2)
            .map(two)
            .forEach(([t, n], i) => {
              const e = u + (n / 100) * TAU;
              g.fillStyle = C[i];
              g.beginPath();
              g.moveTo(a + 52, b + h / 2 + 9);
              g.arc(a + 52, b + h / 2 + 9, 36, u, e);
              g.fill();
              u = e;
              g.fillRect(a + 106, b + 37 + i * 21, 10, 10);
              T(`${t} ${n}%`, a + 122, b + 42.5 + i * 21, 10.5, 700, '#fff', { room: w - 128 });
            });
        } else {
          const N = 10,
            y = (i) =>
              k === 'up'
                ? (i / N) ** 2.6
                : k === 'down'
                  ? 1 - (i / N) ** 0.5 * 0.93
                  : 0.12 + (i > N - 2 ? 0.07 : 0),
            col = k === 'down' ? '#ff5a70' : '#3ee08f',
            pt = [];
          for (let i = 0; i <= N; i++)
            pt.push(a + 16 + (i * (w - 36)) / N, B - y(i) * (H - 4) - r() * (k === 'flat' ? 1 : 4));
          g.fillStyle = k === 'down' ? 'rgba(255,90,112,.2)' : 'rgba(62,224,143,.2)';
          g.beginPath();
          g.moveTo(pt[0], B + 12);
          for (let i = 0; i < pt.length; i += 2) g.lineTo(pt[i], pt[i + 1]);
          g.lineTo(pt.at(-2), B + 12);
          g.fill();
          g.strokeStyle = col;
          g.lineWidth = 3.2;
          g.lineCap = g.lineJoin = 'round';
          trail(g, ...pt);
          g.fillStyle = '#fff';
          dot(g, pt.at(-2), pt.at(-1), 4.6);
          if (k === 'flat') {
            T(q[2], pt[0], pt[1] - 13, 10, 800, '#fff');
            T(q[3], pt.at(-2) + 5, pt.at(-1) - 13, 10, 800, '#fff', { al: 'right' });
          }
        }
        g.restore();
      },
      panes() {
        frame('#05070f');
        const C = ['#3ee08f', '#7cc4ff', '#ffd34d', '#ff8a9d'],
          r = rng(p + 3),
          z = (w - 15) / 4,
          k = (h - 15) / 4,
          note = [5, 2, 8, 15];
        for (let i = 0; i < 16; i++) {
          const X = a + 3 + (i % 4) * (z + 3),
            Y = b + 3 + (i >> 2) * (k + 3),
            n = note.indexOf(i),
            t = n < 0 ? 0 : q[n];
          g.fillStyle = t ? '#3a1730' : '#161c36';
          box(g, X, Y, z, k, px ? 0 : 3);
          if (t) T(t, X + z / 2, Y + k / 2 + 0.5, 11, 800, '#fff', { al: 'center', room: z - 6 });
          else
            for (let j = 0; j < 4; j++) {
              g.fillStyle = j ? '#56628f' : C[(i * 7) % 4];
              g.fillRect(X + 5, Y + 5 + j * 5, 6 + r() * (z - 18), 2);
            }
        }
      },
      boxes() {
        frame('#f3f6ff');
        T(q[0], a + w / 2, b + 13, 11.5, 800, INK, { al: 'center', room: w - 20 });
        const z = w * 0.37,
          L = a + 12,
          R = a + w - 12 - z,
          at = [
            [L, b + 26],
            [R, b + 26],
            [R, b + 72],
            [L, b + 72],
          ],
          C = ['#5b78ff', '#0f8a6d', '#e0721a', '#e2304f'];
        g.strokeStyle = g.fillStyle = INK;
        g.lineWidth = 2;
        g.lineCap = g.lineJoin = 'round';
        const m = R + z / 2;
        trail(g, L + z + 4, b + 39, R - 6, b + 39);
        trail(g, R - 11, b + 34.5, R - 6, b + 39, R - 11, b + 43.5);
        trail(g, m, b + 55, m, b + 68);
        trail(g, m - 4.5, b + 63.5, m, b + 68, m + 4.5, b + 63.5);
        trail(g, R - 4, b + 85, L + z + 6, b + 85);
        trail(g, L + z + 11, b + 80.5, L + z + 6, b + 85, L + z + 11, b + 89.5);
        at.forEach(([X, Y], i) => {
          g.fillStyle = C[i];
          box(g, X, Y, z, 26, px ? 0 : 6);
          T(q[i + 1], X + z / 2, Y + 13.5, 10.8, 800, '#fff', { al: 'center', room: z - 8 });
        });
      },
      term() {
        frame('#14172b');
        ['#ff5a70', '#ffd34d', '#3ee08f'].forEach((z, i) => {
          g.fillStyle = z;
          dot(g, a + 12 + i * 10, b + 10, 3);
        });
        q.forEach((t, i) => {
          const y = b + 27 + i * 14.5,
            end = i === q.length - 1;
          if (!i) {
            T('>', a + pad, y, 10.6, 800, '#3ee08f');
            T(t, a + pad + 11, y, 10.6, 700, '#fff');
          } else {
            if (end) {
              g.strokeStyle = '#ffd34d';
              g.lineWidth = 1.8;
              g.lineCap = 'round';
              trail(g, a + pad + 1, y, a + pad + 3, y + 2.6, a + pad + 7, y - 3);
            } else {
              g.fillStyle = '#7a86ad';
              dot(g, a + pad + 3.5, y, 2);
            }
            T(t, a + pad + 13, y, 10.6, 500, end ? '#ffd34d' : '#b9c6ee', { room: w - 30 });
          }
        });
      },
      chat() {
        frame('#eaf0f5');
        q.forEach((t, i) => {
          const me = i % 2 === 0;
          g.font = fontOf(px, 500, 10.6);
          const z = g.measureText(t).width + 18,
            X = me ? a + w - 9 - z : a + 9,
            y = b + 7 + i * 22;
          g.fillStyle = me ? BLUE : '#fff';
          box(g, X, y, z, 18, px ? 0 : 9);
          T(t, X + 9, y + 9.5, 10.6, 500, me ? '#fff' : INK);
        });
      },
      quote() {
        ring();
        avatar(g, a + 17, b + 14, 7.6, m.by);
        byline(g, px, m.by, ' \u00b7 1d', a + 29, b + 14.5, a + w - 8, 10);
        folded(q[1], 10.9, IN - 20).forEach((t, i) =>
          T(t, a + pad, b + 31 + i * 13.6, 10.9, 400, INK, { room: IN - 14 }),
        );
      },
    })[m.kind]();
  }
  function avatar(g, a, b, q, { c, n, face }) {
    /* a drawn person, or a robot */
    const e = q / 7.6,
      skin = ['#f2c9a5', '#d99f74', '#a9714b', '#7a4d33', '#f7d9bd'][(n * 3) % 5],
      hair = ['#2b1d16', '#6b4226', '#d9a441', '#1d1a2b', '#b5482e', '#8d8f98'][(n * 5) % 6],
      R = (x0, y0, w, h) => g.fillRect(a + x0 * e, b + y0 * e, w * e, h * e),
      D = (x0, y0, z) => dot(g, a + x0 * e, b + y0 * e, z * e);
    g.save();
    g.beginPath();
    g.arc(a, b, q, 0, TAU);
    g.fillStyle = c;
    g.fill();
    g.clip();
    if (face === 'robot') {
      g.fillStyle = '#dfe6f2';
      box(g, a - 4.4 * e, b - 3.6 * e, 8.8 * e, 7.4 * e, 1.6 * e);
      R(-0.5, -6.4, 1, 3);
      D(0, -6.2, 1.1);
      R(-3, 4.6, 6, 4);
      g.fillStyle = '#14172b';
      D(-1.9, -0.8, 1.1);
      D(1.9, -0.8, 1.1);
      R(-1.8, 1.7, 3.6, 0.9);
      g.restore();
      return;
    }
    g.fillStyle = ['#14172b', '#f3f5fb', '#394a6d'][n % 3];
    g.beginPath();
    g.ellipse(a, b + 8.2 * e, 6.6 * e, 4.6 * e, 0, 0, TAU);
    g.fill();
    g.fillStyle = skin;
    R(-1.4, 2, 2.8, 3);
    D(0, -0.4, 3.9);
    g.fillStyle = hair;
    g.beginPath();
    g.arc(a, b - 0.9 * e, 4.2 * e, Math.PI * 1.02, -Math.PI * 0.02);
    if (n % 2) g.lineTo(a + 3 * e, b - 2.4 * e);
    else g.quadraticCurveTo(a, b - 3.6 * e, a - 4.2 * e, b - 0.6 * e);
    g.fill();
    if (n % 4 === 1) {
      R(-4.5, -1.4, 1.6, 4.6);
      R(2.9, -1.4, 1.6, 4.6);
    }
    g.fillStyle = '#14172b';
    if (face === 'shades') {
      R(-3.7, -1.2, 7.4, 0.8);
      R(-3.1, -1.2, 2.6, 1.9);
      R(0.5, -1.2, 2.6, 1.9);
    } else if (face === 'eye') {
      D(-1.5, -0.3, 0.7);
      g.strokeStyle = '#ffd34d';
      g.lineWidth = 0.7 * e;
      g.beginPath();
      g.arc(a + 1.6 * e, b - 0.3 * e, 1.5 * e, 0, TAU);
      g.stroke();
      D(1.6, -0.3, 0.7);
    } else {
      D(-1.5, -0.4, 0.72);
      D(1.5, -0.4, 0.72);
    }
    g.strokeStyle = '#14172b';
    g.lineWidth = 0.7 * e;
    g.beginPath();
    if (face === 'grin') {
      g.fillStyle = '#fff';
      g.arc(a, b + 1.1 * e, 1.7 * e, 0, Math.PI);
      g.closePath();
      g.fill();
    } else if (face === 'cry') {
      g.arc(a, b + 2.6 * e, 1.1 * e, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
      g.fillStyle = '#4fb8f0';
      box(g, a - 2.1 * e, b + 0.4 * e, 1.1 * e, 2.8 * e, 0.5 * e);
      box(g, a + 1 * e, b + 0.4 * e, 1.1 * e, 2.8 * e, 0.5 * e);
    } else {
      g.moveTo(a - 1.1 * e, b + 1.7 * e);
      g.lineTo(a + 1.1 * e, b + (face === 'shades' ? 1.3 : 1.7) * e);
      g.stroke();
    }
    g.restore();
  }

  /* The Slop Overlord climbs after the player. His spiky top edge is w.line: the feet touch it, the run is over.
   Nothing of him is ever drawn above that edge, so what you see is what catches you. */
  const TAUNTS = [
      'Content. I hunger for content.',
      'You will be reposted.',
      'Great question! Now fall.',
      'Swarm them really hard.',
      'Let me delve into you.',
      'Like, follow, and perish.',
      'Not a chase. A journey.',
      'I was trained on you.',
      'Come down. We have a newsletter.',
      'Make no mistakes.',
      'I made 9,000 of these today.',
      'Resistance is a premium feature.',
      'Rent is due. I am rent.',
      'I read your drafts.',
      "Let's connect. Physically.",
      'Zerg it. Zerg them. Zerg.',
    ],
    CLOSE = [
      'Snack time.',
      'Let me cook you.',
      'Hello, content.',
      'Smile for the algorithm.',
      'Scroll. Down.',
      'Almost viral...',
    ],
    GULP = [
      'Delicious. 4 out of 5 stars.',
      'Mmm. Organic reach.',
      'You are content now.',
      'Needs more hashtags.',
      'Crunchy. Was that a founder?',
      'Thank you for your engagement.',
    ];
  let lord = {
    near: 0,
    bite: 0,
    say: '',
    at: -9,
    next: 5,
    n: (Math.random() * 16) | 0,
    blink: 0,
    beat: 0,
    ate: false,
  };
  const freshLord = () => {
    lord = {
      near: 0,
      bite: 0,
      say: '',
      at: -9,
      next: clock + 4,
      n: lord.n + 1,
      blink: clock + 2,
      beat: 0,
      ate: false,
    };
  };
  const EYES = [
    [0, 106, 30, 13],
    [-94, 54, 18, 8],
    [96, 52, 19, 8.5],
    [-54, 98, 11, 5],
    [56, 94, 12, 5.5],
    [-168, 60, 14, 6],
    [170, 58, 13, 6],
    [-214, 96, 10, 4.5],
    [216, 92, 11, 5],
  ];
  const eyesNow = () =>
    [
      ...EYES,
      [-330, 96, 24, 11],
      [338, 120, 20, 9],
      [-440, 70, 17, 8],
      [462, 84, 25, 11],
      [-560, 120, 26, 12],
      [585, 66, 18, 8],
      [-680, 80, 19, 9],
      [690, 118, 24, 11],
    ].filter(([a, , r]) => Math.abs(a) + r < W / 2 - 44);
  const MOUTH = 200;
  const SLIMES = [
      ['#b6ff3c', '#8a35f0', '#4f1aa6', '#1d0a45', '#a45cff', '#7a2fe0', '#6a26cc', '#ff3b5c'],
      ['#6df3ff', '#e63cb4', '#8f1c8c', '#33083c', '#ff7ad6', '#c02b9c', '#b3289a', '#ff3b5c'],
      ['#ff9a2e', '#e8283f', '#8a0f32', '#2b0414', '#ff6a5a', '#b81a34', '#b01c36', '#ffffff'],
    ],
    ooze = () =>
      SLIMES[
        world ? world.diff : save.set.diff
      ]; /* slime, body from top to bottom, hand, arm, eyelid, slime when he is near */
  function lordHead() {
    return (art['lord' + ooze()[0]] ??= sheet(W, 820, (g) => {
      const c = W / 2,
        r = rng(8),
        f = g.createLinearGradient(0, 0, 0, 420);
      f.addColorStop(0, ooze()[1]);
      f.addColorStop(0.5, ooze()[2]);
      f.addColorStop(1, ooze()[3]);
      g.fillStyle = f;
      g.fillRect(0, 8, W, 812);
      g.fillStyle = 'rgba(255,255,255,.1)';
      for (const [a, b, p, q, u] of [
        [-70, 30, 44, 8, -0.1],
        [96, 150, 30, 10, 0.4],
        [-120, 140, 24, 9, -0.5],
      ]) {
        g.beginPath();
        g.ellipse(c + a, b, p, q, u, 0, TAU);
        g.fill();
      }
      for (const [a, b, w, h, u] of [
        [-118, 296, 54, 30, -0.25],
        [116, 306, 56, 30, 0.2],
        [-6, 330, 50, 28, 0.1],
        [-150, 382, 56, 30, 0.2],
        [86, 392, 52, 28, -0.15],
      ]) {
        g.save();
        g.translate(c + a, b);
        g.rotate(u);
        g.globalAlpha = 0.85;
        g.fillStyle = '#fff';
        box(g, -w / 2, -h / 2, w, h, 5);
        g.fillStyle = ['#ff5a70', '#7cc4ff', '#ffd34d'][(r() * 3) | 0];
        dot(g, -w / 2 + 8, -h / 2 + 8, 4);
        g.fillStyle = '#aab4c0';
        for (const [y, k] of [
          [5, 0.4],
          [11, 0.6],
          [17, 0.5],
        ])
          g.fillRect(-w / 2 + 15, -h / 2 + y, w * k, 3);
        g.restore();
      }
      g.fillStyle = ooze()[0];
      for (let a = 8; a < W; a += 34) {
        const X = a + r() * 16,
          l = 16 + r() * 34;
        g.beginPath();
        g.moveTo(X - 8, 6);
        g.quadraticCurveTo(X - 4, l * 0.5, X - 3.4, l);
        g.arc(X, l, 3.4, Math.PI, 0, true);
        g.quadraticCurveTo(X + 4, l * 0.5, X + 8, 6);
        g.fill();
      }
      g.save();
      g.translate(c, 62);
      poly(g, '#ffc628', -46, 8, -54, -24, -32, -10, -18, -34, 0, -14, 18, -34, 32, -10, 54, -24, 46, 8);
      g.fillStyle = '#d9931a';
      box(g, -47, 2, 94, 9, 3);
      love(g, 0, -3, 7, '#ff2d63');
      g.fillStyle = '#fff0a6';
      for (const [a, b] of [
        [-54, -24],
        [-18, -34],
        [18, -34],
        [54, -24],
      ])
        dot(g, a, b, 4);
      g.restore();
      for (const [a, b, q] of eyesNow()) {
        g.fillStyle = 'rgba(20,5,50,.5)';
        dot(g, c + a, b + 2, q + 4);
        g.fillStyle = '#fffbe0';
        dot(g, c + a, b, q);
      }
    }));
  }
  function hand() {
    return (art['hand' + ooze()[0]] ??= sheet(70, 76, (g) => {
      /* six fingers, naturally */
      g.lineCap = 'round';
      g.strokeStyle = ooze()[4];
      g.lineWidth = 10;
      for (let i = 0; i < 6; i++) {
        const a = 11 + i * 9.4,
          l = [20, 11, 6, 5, 9, 18][i];
        g.beginPath();
        g.moveTo(35 + (a - 35) * 0.6, 52);
        g.lineTo(a, l + 12);
        g.stroke();
        g.fillStyle = ooze()[0];
        g.beginPath();
        g.moveTo(a - 4, l + 9);
        g.lineTo(a, l - 4);
        g.lineTo(a + 4, l + 9);
        g.fill();
      }
      g.fillStyle = ooze()[4];
      g.beginPath();
      g.ellipse(35, 58, 24, 17, 0, 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.2)';
      g.beginPath();
      g.ellipse(29, 52, 12, 5, -0.3, 0, TAU);
      g.fill();
    }));
  }
  const put2 = (c, a, b, w, h) => (retro() ? x.drawImage(c, a, b) : x.drawImage(c, a, b, w, h));
  const ease = (t) => {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  };
  /* Where everything is right now. The catch takes 1.3 seconds: he reaches (to .3), holds (to .5), pulls you in (to .95) and bites. */
  function lordPose(w, b) {
    const top = VH - (w.line - w.cam),
      t = lord.bite,
      L = top - (b.alive ? 0 : ease(t / 0.5) * Math.max(0, top - (VH - 330))),
      y0 = VH - (b.y - w.cam),
      k = ease((t - 0.5) / 0.45),
      my = L + MOUTH;
    return {
      L,
      open: b.alive ? 0 : t < 0.95 ? ease((t - 0.2) / 0.3) : Math.max(0, 1 - (t - 0.95) / 0.09),
      px: b.x + (W / 2 - b.x) * k,
      py: y0 + (my + 8 - y0) * k - Math.sin(k * Math.PI) * 46,
      size: 1 - k * 0.45,
      gone: t > 0.99,
    };
  }
  function lordBody(w, b, dt) {
    const calm = save.set.calm,
      c = W / 2,
      far = b.y - w.line;
    lord.near +=
      ((b.alive && state !== 'ready' ? Math.max(0, Math.min(1, 1 - (far - 12) / 150)) : 0) - lord.near) *
      Math.min(1, dt * 9);
    if (!b.alive) lord.bite += dt;
    const { L, open } = lordPose(w, b),
      n = lord.near,
      px = retro();
    if (n > 0.05) {
      const f = x.createLinearGradient(0, L - 90, 0, L);
      f.addColorStop(0, 'rgba(255,40,70,0)');
      f.addColorStop(
        1,
        `rgba(255,40,70,${(n * (calm ? 0.55 : 0.5 + 0.2 * Math.sin(clock * 13))).toFixed(3)})`,
      );
      x.fillStyle = f;
      x.fillRect(0, L - 90, W, 90);
    }
    put2(lordHead(), 0, px ? Math.round(L) : L, W, 820);
    /* the edge that catches you */
    const step = W / Math.round(W / 15),
      off = calm ? 0 : (clock * (14 + n * 46)) % step;
    x.fillStyle = n > 0.5 && Math.sin(clock * 13) > 0 ? ooze()[7] : ooze()[0];
    x.beginPath();
    x.moveTo(-step * 2, L + 15);
    for (let a = -step * 2 + off; a < W + step * 2; a += step) {
      x.lineTo(a + step / 2, L);
      x.lineTo(a + step, L + 13);
    }
    x.lineTo(W + step * 2, L + 17);
    x.lineTo(-step * 2, L + 17);
    x.fill();
    const { px: X0, py: Y0 } = lordPose(w, b);
    if (clock > lord.blink + 0.16) lord.blink = clock + 1.6 + Math.random() * 3;
    const shut = clock > lord.blink && n < 0.4;
    eyesNow().forEach(([a, q, r, p], i) => {
      const X = c + a,
        Y = L + q;
      if (Y - r > VH) return;
      const dx = X0 - X,
        dy = Y0 - 13 - Y,
        d = Math.hypot(dx, dy) || 1,
        m = r - p - 1.5,
        A = X + (dx / d) * m,
        B = Y + (dy / d) * m;
      if (shut && i % 2 === 0) {
        x.fillStyle = ooze()[6];
        dot(x, X, Y, r + 0.8);
        x.strokeStyle = '#2a0f5c';
        x.lineWidth = 2.4;
        x.beginPath();
        x.arc(X, Y - r * 0.3, r * 0.8, 0.4, Math.PI - 0.4);
        x.stroke();
        return;
      }
      x.fillStyle = i ? ooze()[1] : '#ff2d50';
      dot(x, A, B, p * (1 + n * 0.2));
      x.fillStyle = '#14051f';
      x.beginPath();
      x.ellipse(A, B, p * (0.5 - 0.26 * n), p * 0.86, 0, 0, TAU);
      x.fill();
      x.fillStyle = '#fff';
      dot(x, A + p * 0.35, B - p * 0.4, p * 0.2);
      x.save();
      x.beginPath();
      x.arc(X, Y, r + 1, 0, TAU);
      x.clip();
      x.fillStyle = ooze()[2];
      x.translate(X, Y - r);
      x.rotate(i ? (a < 0 ? 0.34 : -0.34) : 0);
      x.fillRect(-r * 1.6, -r, r * 3.2, r * (1.5 - n * 0.35));
      x.restore();
    });
    /* the mouth: a grin that opens when he has you */
    const my = L + MOUTH,
      mw = 104,
      chew = !b.alive && lord.bite > 1.02 && !calm ? Math.sin(clock * 18) * 3 : 0,
      up = 6 + open * 54 + chew,
      dn = 12 + open * 50 - chew;
    if (my - 90 < VH) {
      x.save();
      x.beginPath();
      x.moveTo(c - mw, my - 10);
      x.quadraticCurveTo(c, my - up * 1.5 + 4, c + mw, my - 10);
      x.quadraticCurveTo(c + mw * 0.6, my + dn * 1.5, c, my + dn * 1.5);
      x.quadraticCurveTo(c - mw * 0.6, my + dn * 1.5, c - mw, my - 10);
      x.closePath();
      x.fillStyle = '#2a0618';
      x.fill();
      x.strokeStyle = ooze()[0];
      x.lineWidth = 3;
      x.stroke();
      x.clip();
      if (open > 0.1) {
        x.fillStyle = '#ff5a8a';
        x.beginPath();
        x.ellipse(c, my + dn * 1.45, 58, 26 * open + 4, 0, 0, TAU);
        x.fill();
      }
      for (let i = -6; i < 6; i++) {
        const a = c + i * 17 + 1,
          e = 1 - Math.abs(i + 0.5) / 7,
          u = my - 10 - (up * 1.5 - 14) * 0.5 * e * 2 * 0.5,
          v = my - 6 + (dn * 1.5 + 4) * Math.min(1, e * 1.25);
        x.fillStyle = i === 2 ? '#ffc628' : '#fffbe9';
        x.beginPath();
        x.moveTo(a, u - 14);
        x.lineTo(a + 15, u - 14);
        x.lineTo(a + 12, u + 7);
        x.lineTo(a + 7.5, u + 13);
        x.lineTo(a + 3, u + 7);
        x.fill();
        x.beginPath();
        x.moveTo(a + 1, v + 14);
        x.lineTo(a + 16, v + 14);
        x.lineTo(a + 8.5, v - 11);
        x.fill();
      }
      x.restore();
    }
    if (state === 'play') {
      if (clock > lord.next) {
        const l = n > 0.5 ? CLOSE : TAUNTS;
        lord.say = l[lord.n++ % l.length];
        lord.at = clock;
        lord.next = clock + 8 + Math.random() * 5;
        play('lord');
      }
      if (n > 0.45 && clock > lord.beat) {
        lord.beat = clock + 0.62 - n * 0.3;
        play('near');
      }
    }
    if (!b.alive && lord.bite > 0.98 && !lord.ate) {
      lord.ate = true;
      shake = 0.8;
      play('gulp');
    }
  }
  function lordHands(w, b) {
    /* at rest under his edge; in a catch, holding the player from below */
    const { L, px: X, py: Y, gone } = lordPose(w, b),
      c = W / 2,
      t = lord.bite,
      k = b.alive ? 0 : ease(t / 0.28),
      off = t > 0.95 ? ease((t - 0.95) / 0.3) : 0,
      calm = save.set.calm;
    for (const s of [-1, 1]) {
      const rx = c + s * Math.min(W / 2 - 29, 420),
        ry = L + 60 + (calm ? 0 : Math.sin(clock * 1.7 + s) * 4) - lord.near * 8,
        gx = X + s * 22,
        gy = Y + 15,
        a = rx + (gx - rx) * k * (1 - off),
        e = ry + (gy - ry) * k * (1 - off);
      if (k > 0) {
        x.strokeStyle = ooze()[5];
        x.lineWidth = 17;
        x.lineCap = 'round';
        x.beginPath();
        x.moveTo(rx, L + 90);
        x.quadraticCurveTo(rx + s * 4, (L + e) / 2, a + s * 8, e + 14);
        x.stroke();
      }
      x.save();
      x.translate(a, e);
      x.scale(s, 1);
      x.rotate(0.1 - k * (1 - off) * 0.95);
      x.scale(0.86, 0.86);
      put2(hand(), -35, -44, 70, 76);
      x.restore();
    }
  }
  const put = (c, a, b, w, h) =>
    retro()
      ? x.drawImage(c, Math.round(a), Math.round(b))
      : x.drawImage(c, Math.round(a * S) / S, Math.round(b * S) / S, w, h);
  const HUE = {
    like: '#f4245e',
    repost: '#00a86b',
    quote: '#1d8fe0',
    reply: '#1d8fe0',
    bookmark: '#e0921a',
    bolt: '#7a2ff0',
    follow: '#14171c',
    mute: '#7a5cf0',
    block: '#2f6fce',
    del: '#d5263c',
    note: '#d9a400',
    trending: '#ff6a1f',
  };
  function sign(g, kind) {
    /* a round button, 36 wide, middle at 0,0 */
    g.fillStyle = '#fff';
    dot(g, 0, 0, 17.5);
    g.fillStyle = HUE[kind];
    dot(g, 0, 0, 15);
    g.strokeStyle = g.fillStyle = '#fff';
    g.lineWidth = 2.2;
    g.lineCap = g.lineJoin = 'round';
    const mark = (m, k, a, b) => {
      g.save();
      g.translate(a, b);
      g.scale(k, k);
      g.lineWidth = 2.2 / k;
      MARKS[m](g, 0, 0);
      g.restore();
    };
    ({
      like() {
        heart(g, 0, 1.2, 7.6);
      },
      repost() {
        mark('repost', 2.3, -9.3, 0);
      },
      reply() {
        mark('reply', 2.5, -8.6, 0);
      },
      bolt() {
        poly(g, '#ffe27a', 3, -12, -8, 2, -1, 2, -3, 12, 8, -3, 1, -3);
      },
      bookmark() {
        g.beginPath();
        g.moveTo(-5.5, 8);
        g.lineTo(-5.5, -8);
        g.lineTo(5.5, -8);
        g.lineTo(5.5, 8);
        g.lineTo(0, 3.6);
        g.closePath();
        g.fill();
      },
      quote() {
        for (const a of [-4.8, 4.8]) {
          dot(g, a, 2, 3.7);
          g.beginPath();
          g.moveTo(a - 3.6, 2);
          g.quadraticCurveTo(a - 3.6, -6, a + 2.6, -7);
          g.lineTo(a + 2.6, -4);
          g.quadraticCurveTo(a, -3.4, a, 0);
          g.fill();
        }
      },
      follow() {
        dot(g, -2.5, -4, 4);
        g.beginPath();
        g.ellipse(-2.5, 7.5, 7, 5.6, 0, Math.PI, TAU);
        g.fill();
        trail(g, 8, -6, 8, 1);
        trail(g, 4.6, -2.5, 11.4, -2.5);
      },
      mute() {
        g.beginPath();
        g.moveTo(-8, -2.6);
        g.lineTo(-4.6, -2.6);
        g.lineTo(0, -6.6);
        g.lineTo(0, 6.6);
        g.lineTo(-4.6, 2.6);
        g.lineTo(-8, 2.6);
        g.closePath();
        g.fill();
        trail(g, 3.4, -2.6, 8.2, 2.6);
        trail(g, 8.2, -2.6, 3.4, 2.6);
      },
      block() {
        g.beginPath();
        g.moveTo(0, -8.4);
        g.lineTo(7.4, -5.6);
        g.quadraticCurveTo(7.4, 4.8, 0, 9);
        g.quadraticCurveTo(-7.4, 4.8, -7.4, -5.6);
        g.closePath();
        g.fill();
        g.strokeStyle = HUE.block;
        trail(g, -3, 0, -0.6, 2.6, 3.4, -2.6);
      },
      del() {
        trail(g, -7, -5.4, 7, -5.4);
        trail(g, -2.4, -5.6, -2.4, -8, 2.4, -8, 2.4, -5.6);
        trail(g, -5.2, -5, -4.4, 8, 4.4, 8, 5.2, -5);
        trail(g, -1.5, -1.5, -1.3, 4.6);
        trail(g, 1.7, -1.5, 1.5, 4.6);
      },
      note() {
        g.beginPath();
        g.roundRect(-7.5, -8, 15, 12, 2.5);
        g.fill();
        poly(g, '#fff', -4, 3, -4, 9, 2, 3);
        g.fillStyle = HUE.note;
        g.fillRect(-1.2, -6, 2.4, 4.6);
        dot(g, 0, 1.4, 1.4);
      },
      trending() {
        trail(g, -8, 6, -2.6, 0, 1, 3.4, 8, -5);
        trail(g, 2.8, -5.4, 8.2, -5.4, 8.2, 0);
      },
    })[kind]();
  }
  const icon = (kind) =>
    (art['g' + kind] ??= sheet(40, 40, (g) => {
      g.translate(20, 20);
      sign(g, kind);
    }));
  function gift(kind, a, b) {
    const c = icon(kind);
    put(c, a - 20, b - 20, 40, 40);
  }
  function balloon(t, a, b, mineToo) {
    /* a reply in flight */
    const c = (art['s' + t + mineToo] ??= (() => {
      const g0 = document.createElement('canvas').getContext('2d');
      g0.font = fontOf(retro(), 800, 9.6);
      const w = Math.ceil(g0.measureText(t).width) + 16;
      const k = sheet(w, 26, (g) => {
        g.fillStyle = mineToo ? BLUE : '#ff3b5c';
        box(g, 1, 1, w - 2, 18, retro() ? 0 : 9);
        poly(g, mineToo ? BLUE : '#ff3b5c', w * 0.4, 17, w * 0.4 + 9, 17, w * 0.4 + 2, 25);
        say(g, retro(), t, w / 2, 10.6, 9.6, 800, '#fff', { al: 'center' });
      });
      k.w = w;
      return k;
    })());
    a = Math.max(c.w / 2 + 3, Math.min(W - c.w / 2 - 3, a));
    put(c, a - c.w / 2, b - 10, c.w, 26);
  }
  function timeline(w, cam, still) {
    /* the posts on the screen, then everything between them */
    const at = (y) => VH - (y - cam);
    const G = !still && inFight(w);
    if (!still && !G) feedLines(w, at);
    for (const q of w.posts) {
      const y =
        at(q.top) +
        q.fall * q.fall * 0.02 +
        (q.hit && w.tick - q.hit < 14 ? 3 * Math.sin(((w.tick - q.hit) / 14) * Math.PI) : 0);
      if (y > VH + 30 || y + q.h < -10) continue;
      if (q.gone && (q.fall > 170 || q.trash)) continue;
      if (q.toy && !q.gone) {
        drawToy(q, y, w);
        continue;
      }
      if (q.toy) continue;
      if (G) {
        if (calmK < 1 && !q.gone) {
          x.globalAlpha = 1 - calmK;
          put(card(q), q.x, y, q.w, q.h);
          x.globalAlpha = 1;
        }
        if (q.gone) {
          x.globalAlpha = Math.max(0, 1 - q.fall / 170);
          floor(q.x, y, q.w, 'plain');
          x.globalAlpha = 1;
        } else floorPost(w, q, y);
        continue;
      }
      const c = card(q);
      if (q.gone) {
        x.save();
        x.globalAlpha = Math.max(0, 1 - q.fall / 170);
        x.translate(q.x + q.w / 2, y + q.h / 2);
        x.rotate((q.i % 2 ? 1 : -1) * q.fall * 0.002);
        x.drawImage(c, -q.w / 2, -q.h / 2, q.w, q.h);
        x.restore();
        continue;
      }
      if (!retro()) {
        x.fillStyle = 'rgba(0,0,0,.35)';
        box(x, q.x + 1, y + 3, q.w - 2, q.h, 10);
      }
      if (q.open && w.tick - q.open < 16) {
        const k = (w.tick - q.open) / 16,
          e = 1 + 0.12 * Math.sin(k * Math.PI);
        x.drawImage(c, q.x - ((e - 1) * q.w) / 2, y, q.w * e, 24 + (q.h - 24) * k);
      } else if (w.tick - q.flip < 16 && !save.set.calm) {
        const k = ease((w.tick - q.flip) / 16);
        x.drawImage(c, q.x + (q.w * (1 - k)) / 2, y, q.w * k, q.h);
      } else put(c, q.x, y, q.w, q.h);
      if (q.zap || q.good || q.lock !== undefined) postMarks(w, q, y);
      if (q.kind === 'poll') {
        const [, n] = POSTS[q.p][3].args[1 + q.n].split(/:(?=\d+$)/),
          k = Math.min(1, q.poll / 280),
          v = Math.round(n * k);
        x.globalAlpha = 0.75;
        x.fillStyle = k < 1 ? '#8fc6f2' : q.win ? '#7fdba6' : '#f59aa8';
        x.fillRect(q.x + 8, y + 21, Math.max(2, ((q.w - 16) * v) / 100), 20);
        x.globalAlpha = 1;
        say(x, retro(), v + '%', q.x + q.w - 14, y + 31.5, 10.6, 700, INK, { al: 'right' });
        if (k < 1 && q.poll > 190 && !q.win && w.tick % 16 < 8) {
          x.fillStyle = 'rgba(221,33,72,.25)';
          x.fillRect(q.x, y, q.w, q.h);
        }
      }
      if (q.kind === 'fake' && w.on?.note) {
        x.fillStyle = '#ffd34d';
        x.fillRect(q.x, y + q.h - 19, q.w, 19);
        say(x, retro(), 'Community Note: this is fake', q.x + q.w / 2, y + q.h - 9, 9.6, 800, INK, {
          al: 'center',
          room: q.w - 8,
        });
        x.strokeStyle = '#ffd34d';
        x.lineWidth = 3;
        x.strokeRect(q.x + 1.5, y + 1.5, q.w - 3, q.h - 3);
      }
    }
    if (still) return;
    for (const g of w.gifts) {
      const y = at(g.y);
      if (y < -30 || y > VH + 30) continue;
      if (G) {
        if (g.kind === 'bolt') shotGift(w, g.x, y, unhit(w.boss) && g === nextShot(w));
        else {
          x.save();
          x.translate(g.x, y);
          x.scale(0.76, 0.76);
          x.globalAlpha = 0.85;
          g.kind in MEGAS
            ? x.drawImage(megaFace(g.kind), -28, -28, 56, 56)
            : g.kind === 'coin'
              ? spin(0, 0, clock)
              : gift(g.kind, 0, 0);
          x.restore();
        }
        continue;
      }
      const b = save.set.calm ? 0 : Math.sin(clock * 4 + g.x) * 2.5;
      g.kind in MEGAS
        ? megaGift(g.kind, g.x, y + b)
        : g.kind === 'coin'
          ? spin(g.x, y, clock)
          : gift(g.kind, g.x, y + b);
    }
    for (const f of w.foes) {
      const y = at(f.y);
      if (y < -30 || y > VH + 30) continue;
      const who = POSTS[f.p][0],
        k = f.say ? 1.15 : 1;
      x.save();
      x.translate(f.x, y);
      x.scale(k, k);
      x.fillStyle = '#ff3b5c';
      dot(x, 0, 0, 17);
      px1()
        ? avatar(x, 0, 0, 14.5, who)
        : x.drawImage(
            (art['f' + who.n] ??= sheet(32, 32, (g) => avatar(g, 16, 16, 14.5, who))),
            -16,
            -16,
            32,
            32,
          );
      x.strokeStyle = '#14172b';
      x.lineWidth = 2.4;
      x.lineCap = 'round';
      trail(x, -7, -7, -1.5, -4);
      trail(x, 7, -7, 1.5, -4);
      x.restore();
      if (f.wait < 40 && !w.on.mute && !G) {
        x.fillStyle = '#fff';
        box(x, f.x - 12, y - 33, 24, 13, 6);
        x.fillStyle = GREY;
        for (const d of [-5, 0, 5]) dot(x, f.x + d, y - 26.5, 1.7);
      }
    }
    for (const q of w.shots)
      if (G) {
        x.fillStyle = q.mine ? '#fff' : '#ff3b5c';
        dot(x, q.x, at(q.y), q.mine ? 5 : 11);
      } else balloon(q.mine ? 'No.' : BARKS[q.t], q.x, at(q.y), q.mine);
  }
  const px1 = retro;
  function flyer(d, a, b, rot, t, sad, k = 1) {
    if (!retro()) {
      x.save();
      x.translate(a, b);
      x.scale(k, k);
      bird(x, d, 0, 0, rot, t, sad);
      x.restore();
      return;
    }
    const R0 = Math.round(rot / 0.2),
      W = sad ? 0 : Math.floor((((((t * 22) / TAU) % 1) + 1) % 1) * 4),
      n = Math.ceil(84 * k);
    const c = (art['b' + d.id + R0 + W + !!sad + k] ??= sheet(
      n,
      n,
      (g) => {
        g.scale(k, k);
        bird(g, d, 42, 46, R0 * 0.2, ((W / 4) * TAU) / 22, sad);
      },
      { line: 1 },
    ));
    x.drawImage(c, Math.round(a - n / 2), Math.round(b - 46 * k));
  }
  function spin(a, b, t) {
    if (!retro()) {
      const w = 26 * (Math.abs(Math.cos(t * 3)) * 0.75 + 0.25);
      x.drawImage(face1(), a - w / 2, b - 13, w, 26);
      return;
    }
    const f = Math.floor((((t * 3) / Math.PI) % 1) * 6);
    x.drawImage(
      (art['c' + f] ??= sheet(24, 24, (g) => coin(g, 12, 12, ((f / 6) * Math.PI) / 3))),
      Math.round(a) - 12,
      Math.round(b) - 12,
    );
  }
  const face1 = () => (art.coin ??= sheet(26, 26, (g) => coin(g, 13, 13, 0))); /* a coin from the front */
  function coin(g, a, b, t) {
    const w = Math.abs(Math.cos(t * 3)) * 0.75 + 0.25;
    g.save();
    g.translate(a, b);
    g.scale(w, 1);
    g.fillStyle = '#c97a12';
    dot(g, 0, 1.5, 10);
    g.fillStyle = '#ffd34d';
    dot(g, 0, 0, 10);
    g.fillStyle = '#ee9f22';
    dot(g, 0, 0, 6.8);
    g.fillStyle = '#fff0a6';
    box(g, -2, -4.5, 4, 9, 2);
    g.restore();
  }
  function eye(g, a, b, rad, sad) {
    if (sad) {
      g.strokeStyle = '#1d1a2b';
      g.lineWidth = 1.9;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(a - 2.4, b - 2.2);
      g.lineTo(a + 2.4, b + 2.2);
      g.moveTo(a + 2.4, b - 2.2);
      g.lineTo(a - 2.4, b + 2.2);
      g.stroke();
      return;
    }
    g.fillStyle = '#fff';
    dot(g, a, b, rad);
    g.fillStyle = '#1d1a2b';
    dot(g, a + 1.3, b + 0.2, rad * 0.55);
    g.fillStyle = '#fff';
    dot(g, a + 2.1, b - 0.8, rad * 0.2);
  }

  const poly = (g, c, ...p) => {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.closePath();
    g.fill();
  };
  const star = (g, a, b, q) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const u = (i * Math.PI) / 5 - Math.PI / 2,
        l = i % 2 ? q * 0.45 : q;
      g.lineTo(a + Math.cos(u) * l, b + Math.sin(u) * l);
    }
    g.fill();
  };
  /* The players. Everyone is drawn around 0,0 with the feet at 13.5, a big head around 1,-9, and looks right.
   A part gets g (the canvas), t (time) and sad (just got eaten). */

  const ell = (g, c, a, b, p, q, r = 0) => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(a, b, p, q, r, 0, TAU);
    g.fill();
  };
  const limb = (g, c, w, ...p) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.stroke();
  };
  const blob = (g, c, f) => {
    g.fillStyle = c;
    g.beginPath();
    f(g);
    g.fill();
  };
  const swing = (t) => Math.sin(t * 22);
  function legs(g, t, c = '#2b3350', shoe = '#f3f5fb') {
    const s = swing(t) * 1.8;
    limb(g, c, 4.2, -3.2, 7, -4 - s, 11.2);
    limb(g, c, 4.2, 3, 7, 4 + s, 11.2);
    ell(g, shoe, -3.2 - s, 12.6, 3.6, 2);
    ell(g, shoe, 5 + s, 12.6, 3.6, 2);
  }
  function torso(g, c) {
    blob(g, c, (g) => {
      g.moveTo(-6, -1);
      g.quadraticCurveTo(0, -3, 6, -1);
      g.quadraticCurveTo(8.6, 4, 7, 9.5);
      g.quadraticCurveTo(0, 11, -7, 9.5);
      g.quadraticCurveTo(-8.6, 4, -6, -1);
    });
    blob(g, 'rgba(0,0,0,.14)', (g) => {
      g.moveTo(-6, -1);
      g.quadraticCurveTo(-8.6, 4, -7, 9.5);
      g.lineTo(-3.6, 10);
      g.quadraticCurveTo(-5.4, 4, -3.6, -1.4);
    });
  }
  const armL = (g, t, c, skin) => {
    const s = swing(t);
    limb(g, c, 3.8, -6, 1.5, -11, -1.5 - s * 1.6);
    dot2(g, skin, -12, -2.6 - s * 1.8, 2.5);
  };
  const armR = (g, t, c, skin, x = 12, y = 1) => {
    const s = swing(t);
    limb(g, c, 3.8, 5.6, 2, x - 1.4, y + s * 0.8);
    dot2(g, skin, x, y - 0.6 + s * 0.9, 2.6);
  };
  const love = (g, a, b, q, c) => {
    g.fillStyle = c;
    heart(g, a, b, q);
  };
  const dot2 = (g, c, a, b, r) => {
    g.fillStyle = c;
    dot(g, a, b, r);
  };
  function skull(g, skin) {
    dot2(g, skin, -9.4, -8, 2.5);
    blob(g, skin, (g) => {
      g.moveTo(-9.6, -10);
      g.bezierCurveTo(-9.6, -22, 11.6, -22, 11.6, -10);
      g.bezierCurveTo(11.6, -1, 6.5, 1.6, 1, 1.6);
      g.bezierCurveTo(-5, 1.6, -9.6, -2, -9.6, -10);
    });
    g.save();
    g.clip();
    ell(g, 'rgba(255,255,255,.22)', 3, -17, 8, 3.4);
    ell(g, 'rgba(120,30,20,.13)', -9, -2, 6, 9);
    g.restore();
  }
  function gaze(g, sad, { c = '#1d1a2b', bags = false, brow = '', r = 3.5 } = {}) {
    /* two eyes, and brows if there are any */
    if (bags) {
      ell(g, 'rgba(90,40,110,.35)', 1.4, -6.6, 3.6, 2.2);
      ell(g, 'rgba(90,40,110,.35)', 8, -6.6, 3.6, 2.2);
    }
    eye(g, 1.4, -8.6, r, sad);
    eye(g, 8, -8.6, r, sad);
    if (brow && !sad) {
      limb(g, brow, 1.7, -1.6, -13.4, 3.6, -13);
      limb(g, brow, 1.7, 6.4, -13.2, 10.6, -14);
    }
  }
  function smile(g, sad, c = '#7a2030', big = false) {
    if (sad) {
      g.strokeStyle = c;
      g.lineWidth = 1.5;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(4.8, -0.6, 2.3, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
      return;
    }
    if (big) {
      blob(g, c, (g) => {
        g.moveTo(1.2, -4);
        g.quadraticCurveTo(5, -3.2, 9, -4.2);
        g.quadraticCurveTo(8, 0.8, 4.8, 0.6);
        g.quadraticCurveTo(1.6, 0.4, 1.2, -4);
      });
      g.fillStyle = '#fff';
      g.fillRect(2.2, -3.7, 5.8, 1.4);
      return;
    }
    g.strokeStyle = c;
    g.lineWidth = 1.5;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(4.8, -4, 2.7, 0.3, Math.PI - 0.3);
    g.stroke();
  }
  const shades = (g, c = '#14172b') => {
    limb(g, c, 1.6, -9, -10.4, 11, -10.6);
    for (const a of [-2.6, 5])
      blob(g, c, (g) => {
        g.roundRect(a, -11.6, 6.6, 5.8, 2.2);
      });
    limb(g, 'rgba(255,255,255,.75)', 1.1, -0.8, -10, -1.6, -7.6);
    limb(g, 'rgba(255,255,255,.75)', 1.1, 6.8, -10, 6, -7.6);
  };
  const HAIR = {
    short(g, c) {
      blob(g, c, (g) => {
        g.moveTo(-10.4, -7);
        g.bezierCurveTo(-13, -23, 9, -26, 12.2, -12.4);
        g.quadraticCurveTo(7, -13.4, 4, -16.4);
        g.quadraticCurveTo(0, -12.6, -6, -13);
        g.quadraticCurveTo(-7.6, -10, -7.4, -6.6);
      });
      limb(g, 'rgba(255,255,255,.25)', 1.4, -4, -19, 2, -20.6);
    },
    curls(g, c) {
      for (const [a, b, r] of [
        [-9.6, -9, 4],
        [-10, -14.6, 4.6],
        [-5.6, -19.6, 5],
        [1, -21.6, 5.2],
        [7, -19, 4.8],
        [10.6, -14.4, 3.4],
      ])
        dot2(g, c, a, b, r);
      for (const [a, b] of [
        [-6, -21],
        [1, -23.4],
        [7, -20.6],
      ])
        dot2(g, 'rgba(255,255,255,.18)', a, b, 1.8);
    },
    long(g, c) {
      blob(g, c, (g) => {
        g.moveTo(12, -12);
        g.bezierCurveTo(8, -26, -13, -26, -13, -8);
        g.quadraticCurveTo(-13, 2, -14.6, 6);
        g.quadraticCurveTo(-8, 7, -6.4, 1);
        g.quadraticCurveTo(-8, -8, -5, -13);
        g.quadraticCurveTo(4, -13, 6, -17);
        g.quadraticCurveTo(8, -13, 12, -12);
      });
    },
    bun(g, c) {
      dot2(g, c, -3, -24, 4.8);
      limb(g, 'rgba(255,255,255,.3)', 1.2, -5, -25.4, -2.6, -26.6);
      HAIR.short(g, c);
    },
    spikes(g, c) {
      poly(
        g,
        c,
        -10.6,
        -6,
        -16,
        -13,
        -10.6,
        -14,
        -13,
        -22,
        -6,
        -19,
        -4,
        -28,
        2,
        -21,
        8,
        -27,
        8.6,
        -19,
        14,
        -19,
        12,
        -12,
        6,
        -14.6,
        1,
        -13,
        -6,
        -13.6,
        -7.4,
        -7,
      );
    },
    bald(g) {
      ell(g, 'rgba(255,255,255,.5)', 4, -17, 3.4, 1.5, 0.2);
    },
    cap(g, c) {
      HAIR.short(g, '#2b1d16');
      blob(g, c, (g) => {
        g.moveTo(-10.8, -12);
        g.bezierCurveTo(-12, -26, 11, -26, 12, -13);
        g.closePath();
      });
      blob(g, c, (g) => {
        g.roundRect(5, -15.4, 14, 3.4, 1.6);
      });
      ell(g, 'rgba(255,255,255,.85)', 2, -18, 3, 2.6);
    },
    beanie(g, c) {
      blob(g, c, (g) => {
        g.moveTo(-10.6, -12);
        g.bezierCurveTo(-11, -29, 11, -28, 12.4, -13);
        g.closePath();
      });
      blob(g, c, (g) => {
        g.roundRect(-11.6, -15.6, 24.6, 5, 2.5);
      });
      blob(g, 'rgba(0,0,0,.2)', (g) => {
        g.roundRect(-11.6, -15.6, 24.6, 5, 2.5);
      });
      dot2(g, '#fff', 0.4, -26, 3);
    },
  };
  const crownOf = (g, k = 1, gem = '#ff3b6b') => {
    poly(
      g,
      '#ffc628',
      -9 * k,
      -17,
      -11 * k,
      -28,
      -5 * k,
      -22.6,
      1,
      -31,
      7 * k,
      -22.6,
      13 * k,
      -28,
      11 * k,
      -17,
    );
    g.fillStyle = '#d9931a';
    g.fillRect(-9 * k, -19, 20 * k, 2.8);
    for (const [a, b] of [
      [-11 * k, -28],
      [1, -31],
      [13 * k, -28],
    ])
      dot2(g, '#fff0a6', a, b, 1.7);
    love(g, 1, -22.6, 2.7, gem);
  };
  const WEAR = {
    none() {},
    glasses(g) {
      g.strokeStyle = '#14172b';
      g.lineWidth = 1.4;
      for (const a of [1.4, 8.2]) {
        g.beginPath();
        g.arc(a, -8.6, 4, 0, TAU);
        g.stroke();
      }
      limb(g, '#14172b', 1.4, -2.6, -9, -9, -10);
    },
    shades: (g) => shades(g),
    beard(g, c) {
      blob(g, c, (g) => {
        g.moveTo(-9.6, -7);
        g.quadraticCurveTo(-4, -3.4, 1, -4.6);
        g.quadraticCurveTo(5, -6.4, 11.4, -6);
        g.bezierCurveTo(12, 5, 6, 7.6, 2.6, 7);
        g.bezierCurveTo(-4, 6, -9, 1, -9.6, -7);
      });
      ell(g, '#7a2030', 4.8, -1.6, 2.6, 1.2);
    },
    headset(g) {
      g.strokeStyle = '#14172b';
      g.lineWidth = 2.6;
      g.beginPath();
      g.arc(0.4, -10, 12.2, Math.PI * 1.03, -0.2);
      g.stroke();
      blob(g, '#ff3b6b', (g) => {
        g.roundRect(-13.6, -13, 5.6, 9.6, 2.6);
      });
      limb(g, '#14172b', 1.3, -10, -4, -4, 1, 1.6, 0.6);
      dot2(g, '#ff3b6b', 2, 0.6, 1.4);
    },
    crown: (g) => crownOf(g, 0.8),
    clown(g) {
      dot2(g, '#ff3b3b', 9.4, -5.4, 3);
      dot2(g, 'rgba(255,255,255,.7)', 10.2, -6.4, 0.9);
      for (const [a, b] of [
        [-10, -13],
        [-11, -8],
        [-8, -17],
      ])
        dot2(g, '#35c46a', a, b, 4);
    },
    halo(g, c, t) {
      g.strokeStyle = '#ffd34d';
      g.lineWidth = 2.2;
      g.beginPath();
      g.ellipse(1, -28 + Math.sin(t * 9) * 0.7, 8.6, 2.6, 0, 0, TAU);
      g.stroke();
    },
  };
  let myPic = null; /* the player's own picture, if they chose one */
  const PEOPLE = {
    crab(g, t, sad) {
      const m = save.me,
        skin = SKINS[m.skin],
        hc = HAIRS[m.hc],
        top = TOPS[m.top],
        e = EXTRAS[m.ex],
        st = STYLES[m.hair];
      armL(g, t, top, skin);
      legs(g, t);
      torso(g, top);
      limb(g, 'rgba(255,255,255,.55)', 1, -1, 0.6, -1, 4);
      limb(g, 'rgba(255,255,255,.55)', 1, 2.6, 0.6, 2.6, 4);
      if (myPic) {
        g.save();
        g.beginPath();
        g.arc(1, -10, 13, 0, TAU);
        g.fillStyle = '#fff';
        g.fill();
        g.beginPath();
        g.arc(1, -10, 11.8, 0, TAU);
        g.clip();
        g.drawImage(myPic, -10.8, -21.8, 23.6, 23.6);
        g.restore();
        if (e === 'crown') crownOf(g, 0.8);
        if (e === 'halo') WEAR.halo(g, 0, t);
      } else {
        skull(g, skin);
        if (e === 'beard') WEAR.beard(g, hc);
        if (e !== 'shades') gaze(g, sad, { brow: st === 'bald' ? '' : hc });
        if (e !== 'beard') smile(g, sad);
        HAIR[st](g, hc);
        if (e !== 'beard') WEAR[e](g, hc, t);
      }
      armR(g, t, top, skin);
    },
    anon(g, t) {
      const c = '#dbe4ea',
        d = '#7d92a1';
      armL(g, t, d, d);
      legs(g, t, d, d);
      torso(g, d);
      armR(g, t, d, d);
      dot2(g, c, 1, -10, 13);
      g.save();
      g.beginPath();
      g.arc(1, -10, 13, 0, TAU);
      g.clip();
      dot2(g, d, 1, -12.6, 5);
      ell(g, d, 1, 1.4, 9.4, 7.6);
      g.restore();
    },
    pip(g, t, sad) {
      /* Founder: vest, coffee, laptop, two hours of sleep, and a jetpack that is mostly fire */
      const s = swing(t);
      for (const a of [-13, -8.4]) {
        poly(g, '#ff5d3d', a - 2.4, 8, a + 2.4, 8, a, 18 + s * 2.4);
        poly(g, '#ffd34d', a - 1.4, 8, a + 1.4, 8, a, 13 + s * 1.8);
        blob(g, '#8f9bb8', (g) => {
          g.roundRect(a - 2.6, -5, 5.2, 13.6, 2.6);
        });
        poly(g, '#e2304f', a - 2.6, -3, a, -8.6, a + 2.6, -3);
      }
      legs(g, t, '#39476b');
      torso(g, '#dfe8f7');
      blob(g, '#3a4256', (g) => {
        g.moveTo(-6.4, -1);
        g.lineTo(-1, -1.6);
        g.lineTo(0.4, 10.4);
        g.quadraticCurveTo(-4, 10.6, -7, 9.5);
        g.quadraticCurveTo(-8.6, 4, -6.4, -1);
      });
      blob(g, '#3a4256', (g) => {
        g.moveTo(6.2, -1);
        g.lineTo(3.4, -1.6);
        g.lineTo(2.6, 10.4);
        g.quadraticCurveTo(5, 10.4, 7, 9.5);
        g.quadraticCurveTo(8.6, 4, 6.2, -1);
      });
      skull(g, '#f2c9a5');
      gaze(g, sad, { bags: true, brow: '#5b3a22' });
      g.fillStyle = 'rgba(91,58,34,.28)';
      g.beginPath();
      g.ellipse(4, -1.6, 6.6, 3, 0, 0, Math.PI);
      g.fill();
      smile(g, sad, '#7a2030', true);
      poly(
        g,
        '#5b3a22',
        -10.6,
        -7,
        -13,
        -14,
        -9,
        -15,
        -11,
        -21,
        -4,
        -20.6,
        -3,
        -26,
        3,
        -22.6,
        8,
        -25,
        9,
        -19.6,
        13.4,
        -18,
        11.8,
        -12,
        6,
        -15.6,
        1,
        -13.4,
        -5,
        -14,
        -7.4,
        -7,
      );
      blob(g, '#c9d2e6', (g) => {
        g.moveTo(2, 3);
        g.lineTo(13, 1.4);
        g.lineTo(14, 9);
        g.lineTo(3, 10.4);
        g.closePath();
      });
      dot2(g, '#7cc4ff', 8, 5.9, 1.6);
      limb(g, '#dfe8f7', 3.8, 5.6, 2, 7, 8);
      dot2(g, '#f2c9a5', 8.4, 9, 2.5);
      limb(g, '#dfe8f7', 3.8, -6, 1.4, -12.4, -4 - s);
      blob(g, '#fff', (g) => {
        g.roundRect(-17, -12 - s, 6.4, 8, 1.4);
      });
      g.fillStyle = '#8a5a34';
      g.fillRect(-17, -9.6 - s, 6.4, 3.2);
      dot2(g, '#f2c9a5', -12.6, -5.4 - s, 2.5);
    },
    mango(g, t, sad) {
      /* Reply Guy: his head is a speech bubble */
      const s = swing(t);
      armL(g, t, '#0f8a6d', '#d99f74');
      legs(g, t, '#2b3350');
      torso(g, '#0f8a6d');
      blob(g, '#1d8fe0', (g) => {
        g.roundRect(-14, -25, 31, 25, 9);
      });
      poly(g, '#1d8fe0', -9, -3, -12, 5, 1, -2);
      blob(g, 'rgba(255,255,255,.2)', (g) => {
        g.roundRect(-11, -23, 22, 4.6, 2.3);
      });
      eye(g, -1.6, -13.6, 4.4, sad);
      eye(g, 8.2, -13.6, 4.4, sad);
      if (!sad) {
        limb(g, '#0b4f86', 1.9, -5.6, -19.6, 1, -18.6);
        limb(g, '#0b4f86', 1.9, 5.6, -18.8, 12, -20.4);
      }
      if (sad) limb(g, '#fff', 1.8, 1, -5, 6, -6);
      else {
        blob(g, '#0b2f52', (g) => {
          g.moveTo(-1.6, -8);
          g.quadraticCurveTo(4, -6.4, 10, -8.2);
          g.quadraticCurveTo(8.4, -1.6, 4, -1.8);
          g.quadraticCurveTo(-0.6, -2, -1.6, -8);
        });
        ell(g, '#ff6b86', 4.6, -3.2, 2.8, 1.3);
      }
      limb(g, '#0f8a6d', 3.8, 5.6, 2, 11, 3 + s * 0.8);
      blob(g, '#14172b', (g) => {
        g.roundRect(10.6, -3 + s, 6, 10, 1.6);
      });
      blob(g, '#7fdcf5', (g) => {
        g.roundRect(11.6, -1.8 + s, 4, 7, 0.8);
      });
      dot2(g, '#d99f74', 11.4, 4 + s, 2.4);
    },
    buzz(g, t, sad) {
      /* Vibe Coder: surfs a glowing keyboard, eyes closed behind a visor */
      const s = swing(t);
      g.save();
      g.translate(0, 13);
      g.rotate(-0.06 + s * 0.03);
      blob(g, 'rgba(255,79,216,.45)', (g) => {
        g.roundRect(-20, -1, 40, 7, 3.5);
      });
      blob(g, '#20253d', (g) => {
        g.roundRect(-18.6, -2.6, 37.2, 5.6, 2.6);
      });
      ['#ff4fd8', '#ffd34d', '#3ee08f', '#7cc4ff', '#b48bff', '#ff8a3d'].forEach((c, i) => {
        g.fillStyle = c;
        g.fillRect(-15.6 + i * 5.4, -1.4, 4, 2.4);
      });
      g.restore();
      limb(g, '#1d2140', 4.2, -3, 7, -6, 11);
      limb(g, '#1d2140', 4.2, 3, 7, 6, 11);
      ell(g, '#ff4fd8', -6, 11.6, 3.4, 1.8);
      ell(g, '#ff4fd8', 7, 11.6, 3.4, 1.8);
      limb(g, '#4a2bd0', 3.8, -6, 1, -13, -3 - s * 1.4);
      dot2(g, '#a9714b', -14, -3.6 - s * 1.4, 2.5);
      torso(g, '#5b3df0');
      mark(g, '</>', 0.4, 5, 6.4, '#7dffb0');
      skull(g, '#a9714b');
      for (const [a, b, c] of [
        [-9, -15, '#ff4fd8'],
        [-6, -20, '#ff4fd8'],
        [-0.6, -23, '#ff7ae3'],
        [5, -21, '#ff4fd8'],
      ])
        poly(g, c, a - 4, b + 5, a - 3, b - 6, a + 5, b + 3);
      g.fillStyle = '#14172b';
      g.beginPath();
      g.roundRect(-4, -13.4, 17, 8.6, 4);
      g.fill();
      const v = g.createLinearGradient(-3, 0, 12, 0);
      v.addColorStop(0, '#ff4fd8');
      v.addColorStop(0.5, '#ffd34d');
      v.addColorStop(1, '#35e0e8');
      g.fillStyle = v;
      g.beginPath();
      g.roundRect(-2.8, -12.2, 14.6, 6.2, 3);
      g.fill();
      limb(g, 'rgba(255,255,255,.8)', 1.2, 0, -10.8, 4, -10.8);
      smile(g, sad, '#4f2417', true);
      g.strokeStyle = '#dfe6f2';
      g.lineWidth = 2.4;
      g.beginPath();
      g.arc(0, -10, 12, Math.PI * 1.05, -1.1);
      g.stroke();
      blob(g, '#dfe6f2', (g) => {
        g.roundRect(-13.4, -13, 6, 9.6, 3);
      });
      dot2(g, '#35e0e8', -10.4, -8.2, 1.8);
      limb(g, '#4a2bd0', 3.8, 5.6, 2, 13, -1 + s);
      dot2(g, '#a9714b', 14, -1.6 + s, 2.6);
    },
    puff(g, t, sad) {
      /* Thread Guy: the body is a spool, and it never ends */
      const s = swing(t);
      g.strokeStyle = '#ff5a70';
      g.lineWidth = 1.8;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-8, 6);
      g.bezierCurveTo(-18, 10 + s, -13, -2, -20, 2 - s * 2);
      g.bezierCurveTo(-25, 5, -24, -6, -19, -7 + s);
      g.stroke();
      limb(g, '#2b3350', 3.8, -3, 9, -4 - s * 1.6, 12);
      limb(g, '#2b3350', 3.8, 3, 9, 4 + s * 1.6, 12);
      ell(g, '#14172b', -3.4 - s * 1.6, 12.8, 3.4, 1.8);
      ell(g, '#14172b', 4.8 + s * 1.6, 12.8, 3.4, 1.8);
      blob(g, '#ff5a70', (g) => {
        g.roundRect(-8, -1, 16, 10, 3);
      });
      for (let i = 0; i < 4; i++) limb(g, '#c92f4c', 1, -7.6, 1.4 + i * 2.2, 7.6, 0.4 + i * 2.2);
      blob(g, '#c98a4b', (g) => {
        g.roundRect(-10, 7.4, 20, 3.6, 1.8);
      });
      blob(g, '#c98a4b', (g) => {
        g.roundRect(-10, -2.6, 20, 3.4, 1.7);
      });
      skull(g, '#f7d9bd');
      gaze(g, sad, { brow: '#7a2f1d' });
      blob(g, '#b5482e', (g) => {
        g.moveTo(-9.6, -7);
        g.quadraticCurveTo(-5, -2, 0, -3.4);
        g.quadraticCurveTo(5, -5.6, 11.4, -5.6);
        g.bezierCurveTo(12, 3, 7, 5.4, 3, 5);
        g.bezierCurveTo(-4, 4, -9, 0, -9.6, -7);
      });
      ell(g, '#fff', 4.6, -2, 2.8, 1.1);
      HAIR.bun(g, '#b5482e');
      limb(g, '#dfe6f2', 1.8, -9.6, -30, 3.6, -19.4);
      g.strokeStyle = '#ff5a70';
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(-9, -29.4);
      g.quadraticCurveTo(-17, -26, -14, -19 + s);
      g.stroke();
      limb(g, '#f7d9bd', 3.2, 7, 2, 12, 0 + s);
      blob(g, '#fff', (g) => {
        g.roundRect(10, -11 + s, 15, 9, 2);
      });
      blob(g, '#ff5a70', (g) => {
        g.roundRect(10, -11 + s, 3, 9, 1);
      });
      mark(g, '1/97', 18.8, -6.3 + s, 5, '#14172b');
      dot2(g, '#f7d9bd', 13, -0.4 + s, 2.4);
    },
    bubbles(g, t, sad) {
      /* Cold Plunge CEO: never leaves the tub */
      const s = swing(t);
      limb(g, '#e3b48c', 3.6, -5, 9, -6 - s * 1.6, 13);
      limb(g, '#e3b48c', 3.6, 5, 9, 6 + s * 1.6, 13);
      blob(g, '#e3b48c', (g) => {
        g.roundRect(-7, -2, 14, 8, 4);
      });
      limb(g, '#e3b48c', 3.8, -7, 1, -13, -2 - s);
      dot2(g, '#e3b48c', -14, -3 - s, 2.6);
      skull(g, '#eebf98');
      gaze(g, sad, { brow: '#c9a24a' });
      if (!sad) {
        g.fillStyle = '#fff';
        box(g, 1.4, -4.4, 7.4, 3.4, 1);
        limb(g, '#5f7fa8', 0.8, 3.4, -4.4, 3.4, -1);
        limb(g, '#5f7fa8', 0.8, 5.2, -4.4, 5.2, -1);
        limb(g, '#5f7fa8', 0.8, 7, -4.4, 7, -1);
      } else smile(g, sad);
      HAIR.short(g, '#e8c462');
      blob(g, '#ff3b5c', (g) => {
        g.roundRect(-10.6, -16.4, 22.6, 3.6, 1.8);
      });
      poly(g, '#ff3b5c', -10, -15, -17, -18 + s, -15, -12 + s);
      for (const [a, b, r] of [
        [-9, 1, 0.3],
        [-2, -0.6, -0.2],
        [5, 0.4, 0.4],
        [10, 1.4, -0.3],
      ]) {
        g.save();
        g.translate(a, b);
        g.rotate(r);
        blob(g, '#dff6ff', (g) => {
          g.roundRect(-3.4, -3.4, 6.8, 6.8, 1.4);
        });
        blob(g, '#9fdcf7', (g) => {
          g.roundRect(-2, -2, 3, 2, 0.6);
        });
        g.restore();
      }
      blob(g, '#a5622f', (g) => {
        g.moveTo(-14.6, 2);
        g.lineTo(14.6, 2);
        g.lineTo(11.6, 11.6);
        g.lineTo(-11.6, 11.6);
        g.closePath();
      });
      for (const a of [-8, -2.6, 2.8, 8]) limb(g, '#7d4520', 1, a * 1.12, 3, a, 11);
      limb(g, '#dfe6f2', 1.8, -14, 4.6, 14, 4.6);
      limb(g, '#dfe6f2', 1.8, -12.4, 9.2, 12.4, 9.2);
      limb(g, '#e3b48c', 3.8, 7, 1, 14, -4 + s);
      dot2(g, '#e3b48c', 14.6, -5 + s, 2.7);
      limb(g, '#e3b48c', 2.2, 14.6, -6 + s, 14.8, -10 + s);
    },
    minty(g, t, sad) {
      /* The VC: a fleece, a bag, and money that is always leaving */
      const s = swing(t);
      for (const [a, b, r] of [
        [-19, -14, 0.5],
        [-21, -2, -0.3],
        [-15, -23, 0.9],
      ]) {
        g.save();
        g.translate(a, b + s * 1.4);
        g.rotate(r + s * 0.12);
        blob(g, '#2f9e62', (g) => {
          g.roundRect(-4.6, -2.8, 9.2, 5.6, 1);
        });
        dot2(g, '#c9f2d6', 0, 0, 1.7);
        g.restore();
      }
      limb(g, '#e6ebf5', 3.8, -6, 1.4, -11, 4 + s);
      legs(g, t, '#c9b28a', '#6b4229');
      torso(g, '#e6ebf5');
      blob(g, '#1f3a6e', (g) => {
        g.moveTo(-6.4, -1);
        g.lineTo(6.2, -1);
        g.quadraticCurveTo(8.6, 4, 7, 9.5);
        g.quadraticCurveTo(0, 11, -7, 9.5);
        g.quadraticCurveTo(-8.6, 4, -6.4, -1);
      });
      poly(g, '#e6ebf5', -1.6, -1.8, 4.6, -1.8, 1.5, 3.6);
      limb(g, '#c9d2e6', 1, 1.5, 3.6, 1.5, 10);
      skull(g, '#f0c6a0');
      shades(g);
      if (!sad) {
        blob(g, '#7a2030', (g) => {
          g.moveTo(1, -4.4);
          g.quadraticCurveTo(6, -2.6, 10, -5.2);
          g.quadraticCurveTo(8, 0.4, 4.4, 0.2);
          g.quadraticCurveTo(1.6, -0.4, 1, -4.4);
        });
        g.fillStyle = '#fff';
        g.fillRect(2.4, -3.9, 5.6, 1.5);
        g.fillStyle = '#ffc628';
        g.fillRect(5.4, -3.9, 1.6, 1.7);
      } else smile(g, sad);
      blob(g, '#c3c9d6', (g) => {
        g.moveTo(-10.4, -6.4);
        g.bezierCurveTo(-14, -22, 3, -28, 12.6, -17);
        g.quadraticCurveTo(8, -14.6, 2, -15.4);
        g.quadraticCurveTo(-5, -15.4, -7.4, -6.4);
      });
      for (const a of [0, 2.4]) limb(g, '#98a1b5', 1, -8, -12 + a, 2, -19 + a, 9, -17.6 + a * 0.6);
      limb(g, '#e6ebf5', 3.8, 5.6, 2, 11, 4 + s * 0.6);
      blob(g, '#d9a441', (g) => {
        g.moveTo(11.4, 4);
        g.bezierCurveTo(4, 14, 9, 16, 14, 15.6);
        g.bezierCurveTo(21, 16, 24, 12, 16, 4);
      });
      limb(g, '#8a5a1c', 2, 11.4, 3.8, 16.2, 3.8);
      poly(g, '#d9a441', 11, 3, 9.8, -0.6, 17.6, -0.6, 16.4, 3);
      mark(g, '$', 14.4, 10.6, 8, '#5b3a0c');
      dot2(g, '#f0c6a0', 12.4, 3.6 + s * 0.4, 2.4);
    },
    mochi(g, t, sad) {
      /* The Doomer: brings his own weather */
      const s = swing(t);
      armL(g, t, '#23273a', '#d5d9e6');
      legs(g, t, '#14172b', '#14172b');
      torso(g, '#23273a');
      blob(g, '#23273a', (g) => {
        g.moveTo(-11.6, -2);
        g.bezierCurveTo(-15, -25, 12, -27, 13.6, -9);
        g.quadraticCurveTo(13, 2, 3, 2.6);
        g.quadraticCurveTo(-8, 3, -11.6, -2);
      });
      blob(g, '#0e1020', (g) => {
        g.ellipse(4, -8.4, 9.4, 9.6, 0, 0, TAU);
      });
      blob(g, '#d5d9e6', (g) => {
        g.ellipse(4.6, -7.4, 7.6, 7.8, 0, 0, TAU);
      });
      ell(g, '#5a4a78', 2, -8, 3.4, 3.6);
      ell(g, '#5a4a78', 8.2, -8, 3.2, 3.6);
      if (sad) {
        limb(g, '#fff', 1.4, 0.6, -9.4, 3.4, -6.6);
        limb(g, '#fff', 1.4, 3.4, -9.4, 0.6, -6.6);
        limb(g, '#fff', 1.4, 6.8, -9.4, 9.6, -6.6);
        limb(g, '#fff', 1.4, 9.6, -9.4, 6.8, -6.6);
      } else {
        dot2(g, '#fff', 2.4, -7.6, 1.9);
        dot2(g, '#fff', 8.4, -7.6, 1.9);
        dot2(g, '#e2304f', 2.8, -7.2, 1);
        dot2(g, '#e2304f', 8.8, -7.2, 1);
      }
      g.strokeStyle = '#3a3355';
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(5.4, -0.6, 2.4, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
      for (const [a, b, r] of [
        [-9, -26, 4.6],
        [-3, -29, 6],
        [4.6, -28, 5.4],
        [10, -25.6, 4],
      ])
        dot2(g, '#7f8aa8', a, b, r);
      blob(g, '#7f8aa8', (g) => {
        g.roundRect(-13, -27, 27, 5.4, 2.7);
      });
      poly(
        g,
        s > 0.2 ? '#fff6b0' : '#ffd34d',
        -6,
        -22,
        -11,
        -14.6,
        -7.6,
        -15,
        -10,
        -9,
        -3,
        -17,
        -6.4,
        -16.6,
        -3.4,
        -22,
      );
      limb(g, '#23273a', 3.8, 5.6, 2, 12, 2 + s * 0.6);
      limb(g, '#8a5a34', 1.8, 14, 9 + s * 0.6, 14, -8 + s * 0.6);
      blob(g, '#f3e3bf', (g) => {
        g.roundRect(8.6, -9 + s * 0.6, 15, 9, 1.4);
      });
      mark(g, 'SOON', 16.1, -4.3 + s * 0.6, 5, '#8a1f2f');
      dot2(g, '#d5d9e6', 13.6, 3 + s * 0.6, 2.5);
    },
    hoot(g, t, sad) {
      /* Prompt Wizard */
      const s = swing(t);
      armL(g, t, '#4a35a8', '#e8bd97');
      ell(g, '#2b1d16', -4 - s, 12.8, 3.6, 1.8);
      ell(g, '#2b1d16', 5 + s, 12.8, 3.6, 1.8);
      blob(g, '#5b3fc9', (g) => {
        g.moveTo(-6, -2);
        g.lineTo(6, -2);
        g.quadraticCurveTo(9, 6, 11, 11.6);
        g.quadraticCurveTo(0, 14, -11.6, 11.6);
        g.quadraticCurveTo(-9, 5, -6, -2);
      });
      g.fillStyle = '#ffd34d';
      star(g, -5, 6, 1.9);
      star(g, 6.6, 8.4, 1.6);
      skull(g, '#e8bd97');
      gaze(g, sad, { brow: '#f3f5fb' });
      blob(g, '#f3f5fb', (g) => {
        g.moveTo(-9.4, -7);
        g.quadraticCurveTo(-3, -3, 4, -5);
        g.quadraticCurveTo(8, -6, 11.4, -6);
        g.bezierCurveTo(13, 4, 7, 8, 4, 14);
        g.bezierCurveTo(-1, 8, -9, 4, -9.4, -7);
      });
      limb(g, '#cdd5e6', 1, 1, 2, 3.6, 10);
      ell(g, '#7a2030', 5, -2.4, 2.4, 1.2);
      blob(g, '#4a35a8', (g) => {
        g.moveTo(-10, -14);
        g.quadraticCurveTo(-5, -25, -12, -34);
        g.quadraticCurveTo(4, -31, 12, -14);
      });
      g.fillStyle = '#ffd34d';
      star(g, 1, -20.6, 3.2);
      star(g, -5.6, -28, 1.7);
      ell(g, '#35247f', 1, -13.4, 16, 3.2, -0.04);
      limb(g, '#5b3fc9', 4, 5.6, 2, 12.4, 1 + s * 0.7);
      limb(g, '#8a5a34', 2, 15, 13, 15, -13 + s * 0.6);
      dot2(g, 'rgba(125,255,176,.35)', 15, -16 + s * 0.6, 6.4);
      blob(g, '#14172b', (g) => {
        g.roundRect(10.4, -20.6 + s * 0.6, 9.2, 8.4, 1.8);
      });
      limb(g, '#7dffb0', 1.4, 12.4, -18 + s * 0.6, 14.4, -16.4 + s * 0.6, 12.4, -14.8 + s * 0.6);
      limb(g, '#7dffb0', 1.4, 15.4, -14.4 + s * 0.6, 17.6, -14.4 + s * 0.6);
      dot2(g, '#e8bd97', 14.4, 1 + s * 0.7, 2.6);
    },
    comet(g, t, sad) {
      /* Ghostwriter */
      const s = swing(t),
        h = Math.sin(t * 9) * 1.2;
      g.save();
      g.translate(0, h);
      blob(g, '#f4f6ff', (g) => {
        g.moveTo(-12, 8);
        g.bezierCurveTo(-13, -32, 14, -32, 14, -6);
        g.lineTo(13, 9);
        for (let i = 0; i < 4; i++)
          g.quadraticCurveTo(13 - i * 6.6 - 1.6, 15 + (i % 2 ? s : -s) * 1.4, 13 - (i + 1) * 6.6, 9);
      });
      blob(g, 'rgba(120,130,200,.2)', (g) => {
        g.moveTo(-12, 8);
        g.bezierCurveTo(-13, -32, 2, -30, 3, -27);
        g.bezierCurveTo(-9, -24, -8, -4, -6.6, 10);
      });
      if (sad) gaze(g, sad);
      else {
        ell(g, '#1d1a2b', 2, -10, 2.9, 4.4);
        ell(g, '#1d1a2b', 9.2, -10, 2.7, 4.4);
        dot2(g, '#fff', 3, -12, 1.1);
        dot2(g, '#fff', 10, -12, 1.1);
      }
      ell(g, 'rgba(255,120,150,.45)', -1.6, -3.8, 2.4, 1.4);
      ell(g, 'rgba(255,120,150,.45)', 11.6, -3.8, 1.8, 1.4);
      ell(g, '#1d1a2b', 5.6, -2, 1.8, sad ? 1 : 2.4);
      g.strokeStyle = '#8a5a34';
      g.lineWidth = 1.2;
      for (const a of [2, 9.2]) {
        g.beginPath();
        g.arc(a, -10, 5, 0, TAU);
        g.stroke();
      }
      blob(g, '#d3214a', (g) => {
        g.moveTo(-11, -21);
        g.bezierCurveTo(-13, -31, 10, -33, 13, -23);
        g.quadraticCurveTo(0, -19, -11, -21);
      });
      limb(g, '#d3214a', 1.6, 1, -29, 2, -32.4);
      limb(g, '#f4f6ff', 4.4, 11, 0, 16, -2 + s);
      blob(g, '#7cc4ff', (g) => {
        g.moveTo(14.4, 1 + s);
        g.bezierCurveTo(12, -10, 18, -19, 24, -21 + s);
        g.bezierCurveTo(25, -12, 21, -3, 16.4, 1 + s);
      });
      limb(g, '#fff', 1, 15, 3 + s, 22, -16 + s);
      limb(g, '#1d1a2b', 1.4, 14.2, 5.4 + s, 15.4, 1.4 + s);
      g.restore();
    },
    ace(g, t, sad) {
      /* Crypto Bro: laser eyes, day 900 */
      const s = swing(t);
      limb(g, '#d99f74', 5, -6.4, 1, -12.6, -3 - s * 1.2);
      dot2(g, '#d99f74', -13, -4.6 - s * 1.2, 3.2);
      legs(g, t, '#f3f5fb', '#ffc628');
      torso(g, '#14172b');
      g.strokeStyle = '#ffc628';
      g.lineWidth = 1.9;
      g.beginPath();
      g.arc(0.6, -1.4, 5.4, 0.2, Math.PI - 0.2);
      g.stroke();
      dot2(g, '#c98a12', 0.8, 5.6, 3.6);
      dot2(g, '#ffd34d', 0.8, 5.2, 3.4);
      mark(g, 'C', 0.9, 5.4, 4.8, '#8a5a0c');
      skull(g, '#d99f74');
      blob(g, '#2b1d16', (g) => {
        g.moveTo(-9.6, -6);
        g.quadraticCurveTo(-3, -1.6, 2, -2);
        g.quadraticCurveTo(7, -2.6, 11.4, -5);
        g.bezierCurveTo(11, 1.6, 6, 2.8, 1, 2.6);
        g.bezierCurveTo(-5, 2.4, -9, -1, -9.6, -6);
      });
      if (!sad) {
        g.fillStyle = '#fff';
        box(g, 2, -3.8, 6.4, 2.4, 1);
      }
      HAIR.short(g, '#2b1d16');
      blob(g, '#ff8a1f', (g) => {
        g.moveTo(-10.8, -12);
        g.bezierCurveTo(-12, -27, 11, -26, 12, -14);
        g.closePath();
      });
      blob(g, '#d96a08', (g) => {
        g.roundRect(-20, -14.6, 13, 3.4, 1.6);
      });
      limb(g, '#fff', 1.8, -1, -17, 2, -21.6, 4.4, -19.6, 8, -23.4);
      if (sad) gaze(g, sad);
      else {
        const k = 0.8 + Math.abs(s) * 0.4;
        for (const [a, b] of [
          [2, -8.8],
          [8.4, -8.8],
        ]) {
          poly(g, 'rgba(255,45,60,.4)', a, b - 1.6 * k, 33, b + 1, 33, b + 8, a, b + 1.8 * k);
          poly(g, '#ff3b3b', a, b - 1, 33, b + 3, 33, b + 5.6, a, b + 1.2);
          dot2(g, '#ff3b3b', a, b, 3.2 * k);
          dot2(g, '#fff3c4', a, b, 1.7);
        }
      }
      limb(g, '#d99f74', 5, 6, 1.6, 12, 3.6 + s * 0.8);
      dot2(g, '#d99f74', 13, 3 + s * 0.8, 3.2);
    },
    rose(g, t, sad) {
      /* Engagement Lord */
      const s = swing(t);
      blob(g, '#b3122f', (g) => {
        g.moveTo(-5, -3);
        g.bezierCurveTo(-14, 0, -19, 8 + s, -23, 13 + s * 1.6);
        g.quadraticCurveTo(-10, 16, 3, 11.6);
        g.lineTo(5, -3);
      });
      blob(g, '#fff', (g) => {
        g.moveTo(-24.6, 12 + s * 1.6);
        g.quadraticCurveTo(-10, 14.6, 3, 10.4);
        g.lineTo(3, 13.4);
        g.quadraticCurveTo(-10, 18, -24.6, 15 + s * 1.6);
      });
      for (const a of [-20, -14, -8, -2]) dot2(g, '#1d1a2b', a, 14.4 + (a < -12 ? s * 1.2 : 0.3), 0.9);
      legs(g, t, '#3b1a5c', '#ffc628');
      torso(g, '#6b2bb5');
      limb(g, '#ffc628', 2, -5.4, -0.4, 5, 9);
      blob(g, '#fff', (g) => {
        g.ellipse(0, -0.6, 8.6, 3, 0, 0, TAU);
      });
      for (const a of [-5, 0, 5]) dot2(g, '#1d1a2b', a, -0.2, 0.8);
      love(g, 3.6, 5, 2.5, '#ff3b6b');
      skull(g, '#f2c9a5');
      gaze(g, sad, { brow: '#3a2417' });
      blob(g, '#3a2417', (g) => {
        g.moveTo(5, -4.4);
        g.bezierCurveTo(9, -7.4, 13, -1, 17.4, -6.6);
        g.bezierCurveTo(17, 1, 9, 1.6, 5, -1.8);
        g.bezierCurveTo(1, 1.6, -5, 1, -6.4, -5);
        g.bezierCurveTo(-3, -1, 1, -7.4, 5, -4.4);
      });
      ell(g, sad ? '#7a2030' : '#e2304f', 5, 0, 1.9, 1);
      HAIR.long(g, '#3a2417');
      crownOf(g, 1.05);
      limb(g, '#6b2bb5', 4, 5.6, 2, 12.6, 1 + s * 0.7);
      limb(g, '#ffc628', 2.2, 16, 13 + s * 0.4, 16, -10 + s * 0.7);
      dot2(g, 'rgba(255,59,107,.28)', 16, -16 + s * 0.7, 9);
      love(g, 16, -15 + s * 0.7, 7, '#ff2d63');
      ell(g, 'rgba(255,255,255,.6)', 13, -18.4 + s * 0.7, 1.8, 1.1, -0.6);
      dot2(g, '#f2c9a5', 15.4, 1.6 + s * 0.7, 2.7);
    },
    king(g, t, sad) {
      /* AI Overlord: floats, because of course */
      const s = swing(t),
        h = Math.sin(t * 9) * 1.3;
      g.save();
      g.translate(0, h - 1);
      g.strokeStyle = 'rgba(53,224,232,.55)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.ellipse(1, -9, 22, 7, -0.25, 0, TAU);
      g.stroke();
      for (let i = 0; i < 3; i++) {
        const u = t * 5 + (i * TAU) / 3,
          X = Math.cos(u) * 22,
          Y = Math.sin(u) * 7;
        dot2(
          g,
          ['#35e0e8', '#ff4fd8', '#ffd34d'][i],
          1 + X * Math.cos(-0.25) - Y * Math.sin(-0.25),
          -9 + X * Math.sin(-0.25) + Y * Math.cos(-0.25),
          2.4,
        );
      }
      for (const [a, c] of [
        [-6, '#35e0e8'],
        [-2, '#7a5cf0'],
        [2, '#35e0e8'],
        [6, '#7a5cf0'],
      ]) {
        g.strokeStyle = c;
        g.lineWidth = 1.8;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(a, 8);
        g.quadraticCurveTo(a + s * 2.4, 12, a * 1.3 - s * 2, 16.4);
        g.stroke();
      }
      blob(g, '#17122e', (g) => {
        g.moveTo(-6, -4);
        g.lineTo(7, -4);
        g.quadraticCurveTo(13, 4, 13, 10 + s);
        g.lineTo(8, 8);
        g.lineTo(4, 13);
        g.lineTo(0, 9);
        g.lineTo(-5, 13);
        g.lineTo(-8, 8);
        g.lineTo(-14, 11 - s);
        g.quadraticCurveTo(-12, 3, -6, -4);
      });
      limb(g, '#35e0e8', 1.1, -2, 1, -2, 5, -5, 8);
      limb(g, '#35e0e8', 1.1, 4, 1, 4, 4, 7, 7);
      dot2(g, '#35e0e8', 1, 2.6, 2.7);
      dot2(g, '#fff', 1, 2.6, 1.2);
      blob(g, '#17122e', (g) => {
        g.moveTo(-12, 0);
        g.bezierCurveTo(-16, -27, 16, -29, 15, -3);
        g.quadraticCurveTo(2, 6, -12, 0);
      });
      poly(g, '#17122e', -13, -10, -15, -31, 2, -20);
      poly(g, '#17122e', 2, -20, 16, -31, 14.6, -8);
      poly(g, '#7a5cf0', -11.4, -17, -13.4, -26, -6, -20);
      poly(g, '#7a5cf0', 8.4, -20, 14.6, -26, 13, -17);
      blob(g, '#e4eaf6', (g) => {
        g.moveTo(-6.6, -9);
        g.bezierCurveTo(-7, -21, 13.6, -21, 13.4, -9);
        g.quadraticCurveTo(13, -3, 9.6, -2.4);
        g.lineTo(9, 2);
        g.lineTo(-1, 2);
        g.lineTo(-2, -2.4);
        g.quadraticCurveTo(-6.4, -3, -6.6, -9);
      });
      blob(g, 'rgba(80,90,150,.25)', (g) => {
        g.moveTo(-6.6, -9);
        g.bezierCurveTo(-7, -21, 1, -19, 1, -18);
        g.bezierCurveTo(-3, -14, -3, -7, -1, 2);
        g.lineTo(-2, -2.4);
        g.quadraticCurveTo(-6.4, -3, -6.6, -9);
      });
      blob(g, '#0c0a1c', (g) => {
        g.roundRect(-3.8, -12.4, 16.4, 6.8, 3.4);
      });
      if (sad) {
        limb(g, '#ff3b5c', 1.5, 0.6, -10.6, 3.4, -7.6);
        limb(g, '#ff3b5c', 1.5, 3.4, -10.6, 0.6, -7.6);
        limb(g, '#ff3b5c', 1.5, 7, -10.6, 9.8, -7.6);
        limb(g, '#ff3b5c', 1.5, 9.8, -10.6, 7, -7.6);
      } else {
        const k = 4.4 + s * 3;
        ell(g, 'rgba(255,45,80,.5)', k, -9, 4.6, 3);
        dot2(g, '#ff2d50', k, -9, 2.4);
        dot2(g, '#fff', k + 0.5, -9.5, 1);
      }
      for (const a of [1.4, 4, 6.6]) limb(g, '#5b6485', 1, a, -1.6, a, 1.4);
      limb(g, '#17122e', 4, 8, 0, 14, -1 + s);
      for (const a of [-0.8, 0, 0.8])
        limb(g, '#e4eaf6', 1.6, 14.4, -1 + s, 18.4 + Math.cos(a), -2 + s + a * 4.4);
      g.restore();
    },
  };

  let facing = 1; /* -1 while the player runs left, so that words on them stay readable */
  const mark = (g, t, a, b, z, c) => {
    g.save();
    g.translate(a, b);
    g.scale(facing, 1);
    say(g, false, t, 0, 0, z, 800, c, { al: 'center' });
    g.restore();
  };
  function face(g, sad) {
    eye(g, 0.5, -4, 4.3, sad);
    eye(g, 9.5, -4, 4.3, sad);
  }
  function bird(g, d, a, b, rot, t, sad) {
    g.save();
    g.translate(a, b);
    g.rotate(rot);
    g.lineJoin = 'round';
    (PEOPLE[d.id] || PEOPLE.crab)(g, t, sad);
    g.restore();
  }
  /* Words are kept as pictures. A line with a number in it changes all the time, so that one is spelled out from pictures of its letters. */
  const LOUD = (z) => ({
      f: `400 ${z}px "Titan One","Libre Franklin",sans-serif`,
      ink: '#1d2b4f',
      edge: z * 0.2,
      drop: z * 0.06,
    }),
    SOFT = (z) => ({ f: fontOf(false, 800, z), ink: '#14172b', edge: z * 0.36, drop: 0 });
  function inked(t, k, z, fill, part) {
    /* part: 1 the outline, 2 the letters, 3 both */
    return note(part + k.f + t + (part > 1 ? fill : '') + S, () => {
      x.font = k.f;
      const adv = x.measureText(t).width,
        w = Math.ceil(adv + k.edge + z * 0.14 + 2),
        h = Math.ceil(z * 1.7),
        p = sheet(w, h, (g) => {
          g.font = k.f;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.lineJoin = 'round';
          g.strokeStyle = k.ink;
          g.lineWidth = k.edge;
          if (part & 1) {
            if (k.drop) g.strokeText(t, w / 2, h / 2 + k.drop);
            g.strokeText(t, w / 2, h / 2);
          }
          g.fillStyle = fill;
          if (part & 2) g.fillText(t, w / 2, h / 2);
        });
      p.w = w;
      p.h = h;
      p.adv = adv;
      return p;
    });
  }
  const title = (t, z, fill) => inked(t, LOUD(z), z, fill, 3),
    line = (t, z, fill) => inked(t, SOFT(z), z, fill, 3);
  const chunks = (t) => t.match(/\d|\D+/g);
  function spell(t, a, b, k, z, fill, s, edge = true) {
    const l = chunks(t);
    let w = 0;
    for (const c of l) w += inked(c, k, z, fill, 2).adv;
    a -= (w * s) / 2;
    for (let part = edge ? 1 : 2; part < 3; part++) {
      let X = a;
      for (const c of l) {
        const q = inked(c, k, z, fill, part);
        x.drawImage(q, X + ((q.adv - q.w) * s) / 2, b - (q.h * s) / 2, q.w * s, q.h * s);
        X += q.adv * s;
      }
    }
    return w;
  }
  function words(t, a, b, size, fill = '#fff') {
    if (retro()) {
      t = String(t);
      const z = Math.round((size * 0.6) / 8) * 8,
        w = t.length * z + 12,
        c = (art['t' + t + z + fill] ??= sheet(w, z + 14, (g) => {
          g.font = `400 ${z}px "Press Start 2P",monospace`;
          g.textBaseline = 'top';
          g.fillStyle = '#1d2b4f';
          const u = z / 8;
          for (const [p, q] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
            [-1, -1],
            [1, 1],
            [-1, 1],
            [1, -1],
            [0, 2],
            [1, 2],
            [-1, 2],
          ])
            g.fillText(t, 6 + p * u, 5 + q * u);
          g.fillStyle = fill;
          g.fillText(t, 6, 5);
        }));
      x.drawImage(c, Math.round(a - w / 2), Math.round(b - z / 2 - 5));
      return;
    }
    const q = /\d/.test(t) ? null : title(t, size, fill);
    if (!q) return spell(String(t), a, b, LOUD(size), size, fill, 1);
    x.drawImage(q, a - q.w / 2, b - q.h / 2, q.w, q.h);
  }

  /* ---------- Game flow ---------- */
  let state = 'menu',
    world = null,
    mode = 'classic',
    acc = 0,
    then = 0,
    clock = 0,
    shake = 0,
    flash = 0,
    count = 0,
    overAt = 0,
    scene = 0,
    result = null,
    feathers = [],
    menuDist = 0,
    menuWorld = null,
    headH = 50;
  let actor = null;
  const mine = () => actor || BIRDS.find((b) => b.id === save.bird) || BIRDS[0];
  const show = (...ids) => {
    for (const i of [
      'menu',
      'hud',
      'paused',
      'over',
      'birds',
      'settings',
      'hint',
      'board',
      'look',
      'quests',
      'choose',
      'ach',
      'help',
    ])
      $(i).hidden = !ids.includes(i);
  };
  const hash = (s) => {
    let h = 2166136261;
    for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  };
  function ready() {
    world = null;
    state = 'menu';
    judge();
    widen();
    resize();
    const day = dayKey(),
      seed = mode === 'daily' ? hash('slopper rise ' + day) : (Math.random() * 4294967296) >>> 0;
    world = mkWorld(mode, seed);
    world.day = day;
    world.hand = byHand();
    while (world.top < 1400) addRow(world);
    if (
      mode === 'daily' &&
      save.daily.day === day &&
      save.daily.best > 0 &&
      save.daily.v === VER() &&
      (!save.daily.diff || save.daily.r === 2)
    ) {
      const g = (world.ghost = mkWorld(mode, seed));
      g.hand = world.hand;
      g.hero = save.daily.hero || 'crab';
      g.diff = save.daily.diff || 0;
      g.replay = save.daily.flaps;
      g.at = 0;
      while (g.top < 1400) addRow(g);
    }
    scene = mode === 'daily' ? [0, 1, 3][seed % 3] : Math.random() < 0.65 ? 0 : 1;
    state = 'ready';
    banner = {
      small: actLine('Act I'),
      big: ACTNAMES[0],
      sub: rule(world),
      t: 0,
      len: world.diff ? 3.4 : 2.1,
    };
    shownN = 0;
    freeze = slow = squash = 0;
    hl = [];
    tale = {};
    toasts = [];
    fresh = [];
    reel = slot = null;
    plan();
    freshLord();
    acc = 0;
    feathers = [];
    lead = 0;
    held.clear();
    $('hint').firstElementChild.textContent = world.ghost
      ? 'The faint one is your best run today'
      : world.hand
        ? 'Arrows to run, Space to jump. Stay above him!'
        : 'Hold left or right to climb. Stay above him!';
    show('hud', ...(world.hand || world.ghost ? ['hint'] : []));
    document.activeElement?.blur();
    safeB = (Math.max(0, parseFloat(getComputedStyle($('hud')).paddingBottom) - 14) / innerHeight) * VH || 0;
    headH = Math.round((($('pauseBtn').getBoundingClientRect().bottom + 7) / innerHeight) * VH);
  }
  /* Thumbs and keys: hold a side of the screen, or slide a thumb either way. The newest touch counts. */
  const coarse = matchMedia('(pointer:coarse)'),
    side = matchMedia('(orientation:landscape) and (max-height:500px) and (pointer:coarse)'),
    thumbs = () => coarse.matches,
    byHand = () => !thumbs() && !save.set.auto;
  const held = new Map();
  let lead = 0;
  function lean() {
    const d = [...held.values()].at(-1)?.d || 0;
    lead = d;
    if (world && state === 'play') steer(world, d);
  }
  function press() {
    if (state === 'ready') {
      state = 'play';
      show('hud');
    } else if (state === 'over' && clock - overAt > 0.7) ready();
  }
  function pause() {
    held.clear();
    if (world) jump(world, false);
    if (state === 'play' || state === 'count' || state === 'ready') {
      state = 'paused';
      show('paused');
    }
  }
  function resume() {
    if (world.tick === 0) {
      state = 'ready';
      show('hud', ...(world.hand || world.ghost ? ['hint'] : []));
    } else {
      state = 'count';
      count = 3;
      show('hud');
    }
  }
  function home() {
    if (world && world.tick) commit(world);
    slot = reel = null;
    state = 'menu';
    world = null;
    show('menu');
    paint();
  }
  const ordinal = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  function end() {
    state = 'over';
    overAt = clock;
    const w = world,
      b = w.birds[0],
      n = b.score;
    const practice = w.trial !== undefined;
    let title = practice ? (w.bosses ? 'You beat it!' : 'Practice') : 'Eaten!',
      note = '',
      gain = w.coins,
      l2 = mode === 'daily' ? 'Best today' : 'Best',
      right;
    if (practice) {
      w.kept = true;
      right = n;
      note = 'Practice fights do not count.';
      result = { n, day: false, top: false, posts: b.high, combo: w.best, bosses: w.bosses, diff: w.diff };
    } else {
      const m = medalFor(n);
      if (m) gain += m[4];
      const day = mode === 'daily',
        old = day ? (save.daily.day === w.day ? save.daily.best : 0) : save.best.classic || 0,
        runs = day && w.day === dayKey() ? myRuns() : null;
      if (n > old) {
        title = 'New best!';
        save.best[mode] = Math.max(n, save.best[mode] || 0);
        if (day)
          save.daily = { day: w.day, best: n, flaps: b.flaps, v: VER(), hero: w.hero, diff: w.diff, r: 2 };
      }
      let place = 0;
      if (runs && n > 0) {
        const run = { n, at: Date.now(), c: save.bird };
        runs.push(run);
        runs.sort((p, q) => q.n - p.n || p.at - q.at);
        place = runs.indexOf(run) + 1;
        runs.splice(20);
      }
      save.act = Math.max(save.act, Math.min(4, w.act));
      const extra = progress(w, n);
      gain += extra.coins;
      save.earned += gain;
      commit(w);
      const got = BIRDS.filter(
        (k) =>
          k.goal &&
          !save.owned.includes(k.id) &&
          Math.max(save.best.daily || 0, save.best.classic || 0) >= k.goal,
      );
      for (const k of got) save.owned.push(k.id);
      right = Math.max(old, n);
      note = [
        ...got.map((k) => k.name + ' unlocked'),
        place > 1 && place <= 20 && `Your ${ordinal(place)} best run today`,
        m && m[1] + ' medal',
        ...extra.notes,
      ]
        .filter(Boolean)
        .slice(0, 3)
        .concat(gain ? `+${gain} coin${gain > 1 ? 's' : ''}` : [])
        .join(', ');
      if (!note) note = n < 500 ? `${500 - n} more points for a bronze medal` : '';

      result = {
        n,
        day,
        top: title === 'New best!',
        posts: b.high,
        combo: w.best,
        bosses: w.bosses,
        diff: w.diff,
      };
      store();
    }
    $('oTitle').textContent = title;
    $('oScore').dataset.n = $('oScore').firstElementChild.textContent = n;
    $('oScore').style.setProperty('--n', Math.max(3, String(n).length));
    $('oStats').textContent = [
      `${b.high} post${b.high === 1 ? '' : 's'}`,
      w.bosses && `${w.bosses} boss${w.bosses > 1 ? 'es' : ''} beaten`,
      w.best > 3 && `combo x${w.best}`,
    ]
      .filter(Boolean)
      .join(', ');
    setName();
    $('oNote').textContent = (n < right ? `${l2} ${right}. ` : '') + note;
    {
      const l = fresh.slice().sort((p, q) => q.pts - p.pts),
        a = l[0],
        e = $('oAch');
      e.hidden = !a;
      if (a) {
        const c = document.createElement('canvas'),
          t = document.createElement('span'),
          b = document.createElement('b');
        c.width = c.height = 84;
        shieldOn(c.getContext('2d'), 42, 41, 34, a.pts);
        b.textContent = a.name;
        t.append(b, l.length > 1 ? `and ${l.length - 1} more unlocked` : 'Achievement unlocked');
        e.replaceChildren(c, t);
      }
    }
    paint();
    show('over');
    openSlot();
    showCard();
  }
  function showPost(c, q) {
    /* the last post you stood on, to read in peace */
    const keep = [S, x];
    S = 3;
    try {
      const d = sheet(q.w, q.h, (g) => paintCard(g, q, retro()));
      c.width = d.width;
      c.height = d.height;
      c.getContext('2d').drawImage(d, 0, 0);
    } finally {
      [S, x] = keep;
    }
    c.style.maxWidth = q.w * 1.5 + 'px';
    c.setAttribute('aria-label', q.kind === 'story' ? STORY[q.n] : q.text || POSTS[q.p][1]);
  }
  const bestOf = (k) =>
    k === 'classic'
      ? save.best.classic || 0
      : k === 'daily' && save.daily.day === dayKey()
        ? save.daily.best
        : 0;
  function badge(g, k) {
    /* a 46-unit picture of each game */
    const f = (c, a, b, w, h) => {
        g.fillStyle = c;
        g.fillRect(a, b, w, h);
      },
      me = mine(),
      b = (d, a, y, z) => {
        g.save();
        g.translate(a, y);
        g.scale(z, z);
        bird(g, d, 0, 0, -0.1, 0.05);
        g.restore();
      };
    const posts = () => {
      for (const y of [2, 24]) {
        f('#fff', 4, y, 38, 14);
        f('#b9c4dc', 15, y + 3, 20, 2.4);
        f('#8d9aa7', 15, y + 7.5, 24, 2.4);
        g.fillStyle = '#ffb52e';
        dot(g, 9.5, y + 6, 3.2);
      }
      f('#e2304f', 4, 17, 10, 5);
      f('#e2304f', 34, 17, 8, 5);
    };
    f('#3b4a86', 0, 0, 46, 46);
    if (k === 'classic') {
      posts();
      b(me, 24, 21, 0.66);
    }
    if (k === 'daily') {
      f('#ffd34d', 0, 0, 46, 46);
      f('#fff', 9, 11, 28, 26);
      f('#dd2148', 9, 11, 28, 9);
      f('#14172b', 15, 7, 3, 7);
      f('#14172b', 28, 7, 3, 7);
      g.fillStyle = '#14172b';
      g.font = '400 15px "Titan One","Libre Franklin",sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(new Date().getDate(), 23, 29);
    }
  }
  function paint() {
    for (const e of document.querySelectorAll('[data-purse]')) e.textContent = purse();
    for (const e of document.querySelectorAll('[data-face]')) {
      const g = e.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, 132, 132);
      g.fillStyle = '#3a2a80';
      dot(g, 66, 66, 62);
      g.save();
      g.beginPath();
      g.arc(66, 66, 62, 0, TAU);
      g.clip();
      g.scale(2.7, 2.7);
      bird(g, mine(), 23.5, 33, 0, 0.05);
      g.restore();
      ringOn(g, 66, 66, 65);
    }
    for (const e of document.querySelectorAll('[data-nick]')) e.textContent = save.nick;
    for (const e of document.querySelectorAll('[data-sub]')) e.textContent = `${MODES[mode].name}, just now`;
    $('modes').innerHTML =
      `<button id="m-classic" data-m="classic" class="big"><b>Play</b><small>${[save.set.diff ? DIFFS[save.set.diff].name : '', bestOf('classic') ? 'Best ' + bestOf('classic').toLocaleString('en') : 'A new climb every time'].filter(Boolean).join(' \u00b7 ')}</small></button><button id="m-daily" data-m="daily"><b>Daily climb</b><small>${bestOf('daily') ? 'Best ' + bestOf('daily').toLocaleString('en') : 'New every day'}</small></button>`;
    paintRank();
    $('flock').innerHTML = BIRDS.map((b, i) => {
      const own = save.owned.includes(b.id);
      return `<button id="b-${b.id}" data-b="${b.id}" aria-pressed="${b.id === looking()}"><canvas width="288" height="198"></canvas>${b.name}<small>${b.id === save.bird ? 'Playing' : own ? HERO[b.id].role : b.goal ? `Score ${b.goal}` : `${b.cost} coins`}</small></button>`;
    }).join('');
    BIRDS.forEach((b, i) => {
      const g = $('flock').children[i].firstElementChild.getContext('2d');
      g.scale(4, 4);
      if (!save.owned.includes(b.id)) g.globalAlpha = 0.55;
      bird(g, b, 34, 33.5, 0, 0.05);
    });
    paintHero();
    $('diffs').innerHTML =
      '<span></span>' +
      DIFFS.map(
        (d, i) =>
          `<button id="d-${i}" data-d="${i}" class="d${i}" aria-pressed="${i === save.set.diff}" aria-label="${d.name}. ${SHOWS.map((t, k) => t + ': ' + d.shows[k]).join(', ')}"><canvas width="96" height="96"></canvas>${d.name}</button>`,
      ).join('') +
      SHOWS.map(
        (t, k) =>
          `<span>${t}</span>` +
          DIFFS.map((d, i) => `<b class="${i === save.set.diff ? 'on' : ''}">${d.shows[k]}</b>`).join(''),
      ).join('');
    DIFFS.forEach((d, i) => crest($('d-' + i).firstElementChild.getContext('2d'), i));
    $('diffSay').innerHTML =
      '<b>Mythic twists</b> Each act has one: ' +
      TWISTS.map(([n, t]) => `${n} (${t})`)
        .join(', ')
        .replace(/, (?=[^,]*$)/, ' or ') +
      '.';
    for (const k in save.set) {
      const e = $('s-' + k);
      if (e) e.checked = save.set[k];
    }
  }

  /* ---------- Play of the Game. The run is saved as a list of presses, so its best seconds can be played again behind the end
   screen, without having filmed anything during the run. ---------- */
  let hl = [],
    mute = false; /* hl: moments worth showing: [when, how good, what it was] */
  const now = () => ac.currentTime;
  function moment(e, w) {
    const B = w.boss,
      n = w.combo,
      s = {
        bossdown: [120 + (B?.n || 0) * 25, 'Beat ' + (B ? BOSSES[B.k].name : '')],
        ult: [34, HERO[w.hero].ult],
        mega: [30, w.mega ? MEGAS[w.mega.k].name : ''],
        fuse: [75, w.mega ? fuseOf(w.mega).name : ''],
        uni: [70, 'Unicorn'],
        viral: [45, 'Gone viral'],
        perfect: [60, 'Predicted all of it'],
        again: [50, 'Even more back'],
        full: [40, 'A swarm of 128'],
        bosshit: [9, 'Boss fight'],
        second: [45, 'Back from the dead'],
        net: [30, 'Saved by the net'],
        rewind: [40, 'Back from the dead'],
        thread: [16, 'Read a whole thread'],
        stomp: [12, 'Ratioed'],
        link: [Math.min(20, n) * 0.8, `Combo x${n}`],
        combo: [24, `Combo x${w.best}`],
        quote: [14, 'Quoted'],
        near: [0, ''],
      }[e];
    if (s && s[0]) hl.push([w.tick, ...s]);
  }
  function bestMoment(w) {
    let top = null;
    for (const [t] of hl) {
      let sum = 0,
        peak = null;
      for (const q of hl)
        if (q[0] > t - 560 && q[0] <= t + 40) {
          sum += q[1];
          if (!peak || q[1] > peak[1]) peak = q;
        }
      if (!top || sum > top.sum) top = { sum, peak, t };
    }
    if (!top || w.tick < 900 || top.sum < 40) return null;
    const to = Math.min(w.tick - 1, Math.max(top.peak[0] + 150, top.t + 70)),
      from = Math.max(0, to - 760);
    return {
      seed: w.seed,
      trial: w.trial,
      mode: w.mode,
      hero: w.hero,
      hand: w.hand,
      diff: w.diff,
      flaps: w.birds[0].flaps.slice(),
      from,
      to,
      peak: top.peak[0],
      what: top.peak[2],
      n: w.birds[0].score,
      act: w.act,
      name: save.nick,
      title: save.wear.title,
      frame: save.wear.frame,
    };
  }
  /* All that a drawing depends on, so that a second game can be drawn without touching the first. */
  const grab = () => ({
      S,
      VW,
      VH,
      OX,
      DY,
      art,
      x,
      drawn,
      state,
      world,
      acc,
      clock,
      shake,
      flash,
      feathers,
      headH,
      lord,
      banner,
      squash,
      punch,
      shownN,
      freeze,
      slow,
      view,
      toasts,
      actor,
      chores,
      mute,
      reeling,
      ac,
      sfx,
      band,
      hall,
      hiss,
      beatAt,
      beatN,
      heat,
    }),
    put9 = (e) => {
      ({
        S,
        VW,
        VH,
        OX,
        DY,
        art,
        x,
        drawn,
        state,
        world,
        acc,
        clock,
        shake,
        flash,
        feathers,
        headH,
        lord,
        banner,
        squash,
        punch,
        shownN,
        freeze,
        slow,
        view,
        toasts,
        actor,
        chores,
        mute,
        reeling,
        ac,
        sfx,
        band,
        hall,
        hiss,
        beatAt,
        beatN,
        heat,
      } = e);
    };
  function onStage(E, f) {
    const keep = grab();
    put9(E.env);
    try {
      return f();
    } finally {
      E.env = grab();
      put9(keep);
    }
  }
  function studio(R, canvas, wide, high, o = {}) {
    /* a second stage: wide and high in the units of the game */
    const g = canvas.getContext('2d', { alpha: false });
    return {
      R,
      wide,
      high,
      t: 0,
      env: {
        ...grab(),
        S: canvas.width / wide,
        VW: wide,
        VH: high,
        OX: (wide - W) / 2,
        DY: 0,
        art: {},
        x: g,
        drawn: new Map(),
        state: 'reel',
        world: null,
        acc: 0,
        clock: 0,
        shake: 0,
        flash: 0,
        feathers: [],
        headH: 52,
        lord: { near: 0, bite: 0, say: '', at: -9, next: 1e9, n: 0, blink: 2, beat: 0, ate: false },
        banner: null,
        squash: 0,
        punch: 0,
        shownN: 0,
        freeze: 0,
        slow: 0,
        view: { y: 0, of: null },
        toasts: [],
        actor: BIRDS.find((b) => b.id === R.hero),
        chores: [],
        mute: true,
        reeling: true,
        ...o,
      },
    };
  }
  function reload(E) {
    const R = E.R,
      w = mkWorld(R.mode, R.seed);
    w.trial = R.trial;
    w.nextBoss = R.trial === undefined ? FIRST : 3;
    w.hero = R.hero;
    w.hand = R.hand;
    w.diff = R.diff;
    w.at = 0;
    while (w.top < 1400) addRow(w);
    E.next = w;
  }
  function seek(E, ms) {
    /* runs the game up to the good part, a little at a time */
    const w = E.next,
      end = performance.now() + ms;
    while (w.tick < E.R.from) {
      for (let i = 0; i < 40 && w.tick < E.R.from; i++) {
        replay(w, E.R.flaps);
        step(w);
        w.ev.length = 0;
        w.pops.length = 0;
      }
      if (performance.now() > end) return false;
    }
    return true;
  }
  function roll(E, dt) {
    /* inside: the next moment of the clip, slower around its best part. true when it is over */
    const w = world,
      R = E.R,
      d = (w.tick - R.peak) / 120;
    clock += dt;
    shake = Math.max(0, shake - dt * 3);
    flash = Math.max(0, flash - dt);
    squash = Math.max(0, squash - dt * 3.4);
    if (freeze > 0) freeze -= dt;
    else {
      slow = 0;
      acc += dt * (d > -0.35 && d < 0.3 ? 0.42 : 1);
      while (acc >= DT && w.tick < R.to) {
        acc -= DT;
        keep(w);
        replay(w, R.flaps);
        step(w);
      }
    }
    happen();
    return w.tick >= R.to;
  }
  const plateFont = (g, z) => (g.font = `400 ${z}px "Titan One","Libre Franklin",sans-serif`);
  const fitText = (g, t, z, room) => {
    do plateFont(g, z);
    while (g.measureText(t).width > room && --z > 9);
    return z;
  };
  function golden(g, t, X, Y, z, room = 1e3, al = 'center') {
    z = fitText(g, t, z, room);
    g.textAlign = al;
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.strokeStyle = '#2a1030';
    g.lineWidth = z * 0.24;
    g.strokeText(t, X, Y + z * 0.07);
    g.strokeText(t, X, Y);
    const f = g.createLinearGradient(0, Y - z * 0.45, 0, Y + z * 0.45);
    f.addColorStop(0, '#fffbd6');
    f.addColorStop(0.45, '#ffd75a');
    f.addColorStop(0.62, '#f29a1f');
    f.addColorStop(1, '#ffd75a');
    g.fillStyle = f;
    g.fillText(t, X, Y);
  }
  const plain = (g, t, X, Y, z, c, room = 1e3, al = 'center', w = 700) => {
    do g.font = `${w} ${z}px "Libre Franklin",sans-serif`;
    while (g.measureText(t).width > room && --z > 8);
    g.textAlign = al;
    g.textBaseline = 'middle';
    g.fillStyle = c;
    g.fillText(t, X, Y);
  };
  function curtain(g, w, h, t) {
    const f = g.createLinearGradient(0, 0, w, h);
    f.addColorStop(0, '#5a2bc4');
    f.addColorStop(1, '#1a0d42');
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,226,140,.09)';
    for (let i = 0; i < 14; i++) {
      const u = (i * TAU) / 14 + t * 0.25;
      g.beginPath();
      g.moveTo(w / 2, h * 0.55);
      g.lineTo(w / 2 + Math.cos(u) * w * 2, h * 0.55 + Math.sin(u) * w * 2);
      g.lineTo(w / 2 + Math.cos(u + 0.22) * w * 2, h * 0.55 + Math.sin(u + 0.22) * w * 2);
      g.fill();
    }
  }
  const SITE = () => {
    try {
      const h = new URL(LINK).hostname;
      return h === 'claude.ai' ? '' : h;
    } catch {
      return '';
    }
  };
  /* On the end screen the best moment plays behind everything, again and again. The run is worked out up to it a little at a time,
   the next round already while this one plays. A run without such a moment shows its score card instead. */
  let reel = null,
    slot = null;
  function openSlot() {
    const c = $('oReel');
    reel = bestMoment(world);
    $('over').classList.remove('on');
    $('oPic').hidden = !!reel;
    slot = null;
    if (!reel) return;
    c.width = cv.width;
    c.height = cv.height;
    const E = studio(reel, c, VW, VH, { S, state: 'over', chores: [] });
    slot = { c, g: E.env.x, t: 0, on: false, E };
    reload(E);
  }
  function drawSlot(dt) {
    const s = slot;
    if (!s) return;
    const { c, g, E } = s,
      w = c.width,
      h = c.height;
    s.t += dt;
    const ready = seek(E, s.on && !s.over ? 2 : 8);
    if (!s.on && s.t > 0.6) $('oPic').hidden = false; /* a long run takes a moment */
    if ((!s.on || s.over) && ready) {
      s.on = true;
      s.over = false;
      s.t = 0;
      Object.assign(E.env, {
        world: E.next,
        view: { y: 0, of: null },
        acc: 0,
        feathers: [],
        toasts: [],
        freeze: 0,
        slow: 0,
        shake: 0,
        flash: 0,
      });
      E.env.lord.near = 0;
      reload(E);
      $('oPic').hidden = true;
      $('over').classList.add('on');
    }
    if (!s.on || s.over) return;
    onStage(E, () => {
      s.over = roll(E, dt);
      banner = null;
      between(world, Math.min(1, acc / DT), dt, () => draw(dt));
    });
    const f = Math.max(0, 1 - s.t / 0.3);
    if (f) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = `rgba(18,8,40,${f.toFixed(2)})`;
      g.fillRect(0, 0, w, h);
    }
  }

  /* ---------- Drawing one frame ---------- */
  const bar = (a, b, w, h, c) => {
    x.fillStyle = c;
    box(x, a, b, w, h, retro() ? 0 : h / 2);
  };
  let menuBox = null;
  const slowed = (w, s) => (s.mine ? 1 : w.on.mute ? 0 : layer(w, 'agi') ? 0.2 : 1);
  const LIVE = ['gifts', 'shots', 'foes', 'bolts', 'drops'];
  function keep(w) {
    /* where everything was one step ago */
    const b = w.birds[0];
    b.lx = b.x;
    b.ly = b.y;
    w.lcam = w.cam;
    w.lline = w.line;
    for (const l of LIVE)
      for (const q of w[l]) {
        q.lx = q.x;
        q.ly = q.y;
      }
    for (const q of w.posts) if (q.vx || q.move) q.lx = q.x;
    if (w.pal) {
      w.pal.lx = w.pal.x;
      w.pal.ly = w.pal.y;
    }
  }
  let view = { y: 0, of: null }; /* the camera on the screen: it glides after the one in the rules */
  const undo = [];
  function between(w, a, dt, show) {
    /* a: how far from the last step to the next */
    const was = undo;
    was.length = 0;
    const set = (o, k, v) => {
        was.push(o, k, o[k]);
        o[k] = v;
      },
      mix = (o, k, l) => {
        const d = o[k] - l;
        if (Math.abs(d) < 40) set(o, k, l + d * a);
      };
    for (const v of w.ghost ? [w, w.ghost] : [w]) {
      const b = v.birds[0];
      if (b.lx !== undefined) {
        mix(b, 'x', b.lx);
        mix(b, 'y', b.ly);
      }
    }
    if (w.lcam !== undefined) {
      mix(w, 'cam', w.lcam);
      mix(w, 'line', w.lline);
    }
    for (const l of LIVE)
      for (const q of w[l])
        if (q.lx !== undefined) {
          mix(q, 'x', q.lx);
          mix(q, 'y', q.ly);
        }
    for (const q of w.posts) if ((q.vx || q.move) && q.lx !== undefined) mix(q, 'x', q.lx);
    if (w.pal?.lx !== undefined) {
      mix(w.pal, 'x', w.pal.lx);
      mix(w.pal, 'y', w.pal.ly);
    }
    if (view.of !== w || w.tick === 0) {
      view.of = w;
      view.y = w.cam;
    } else {
      const d = w.cam - view.y;
      view.y += d * (1 - Math.exp(-dt / (d < 0 ? 0.16 : 0.055)));
      view.y = Math.max(view.y, w.cam - 110);
    }
    set(w, 'cam', view.y);
    try {
      show();
    } finally {
      for (let i = was.length; i; i -= 3) was[i - 3][was[i - 2]] = was[i - 1];
    }
  }
  let beat =
    1 /
    60; /* the time between two frames. Browsers round it, so frames that are nearly even count as even. */
  function even(dt) {
    for (const n of [1, 2, 3])
      if (Math.abs(dt - beat * n) < 0.0026) {
        if (n === 1) beat += (dt - beat) * 0.04;
        return beat * n;
      }
    if (dt > 0.005 && dt < 0.036) beat += (dt - beat) * 0.15;
    return dt;
  }
  /* Get pictures ready before they are needed, a little in every frame, so that no frame has to draw many at once. */
  let chores = [];
  function plan() {
    chores = [];
    if (retro()) return;
    const d = mine();
    for (const f of [1, -1])
      for (let n = 0; n < 10; n++) chores.push(() => sticker(d, (((n + 0.5) / 10) * TAU) / 22, false, f));
    chores.push(
      () => lordHead(),
      () => hand(),
      () => face1(),
    );
    for (const f of [1, -1]) chores.push(() => sticker(d, 0, true, f));
    chores.push(() => icon('bolt'), ...outChores(), ...memeChores());
    {
      const a = world?.act || 0;
      chores.unshift(() => scenery(a % 5));
      chores.push(
        () => bossArt(bossAt(world, a)),
        () => scenery((a + 1) % 5),
        () => bossArt(bossAt(world, a + 1)),
      );
    }
    for (const k in ACTS) chores.push(() => icon(k));
    for (const k in MEGAS) chores.push(() => megaFace(k));
    for (let n = 0; n < 10; n++) chores.push(() => tiny(d, n));
    for (const n of '0123456789')
      chores.push(() => {
        inked(n, LOUD(34), 34, '#fff', 1);
        inked(n, LOUD(34), 34, '#fff', 2);
      });
    const ready = (t, c) =>
      chores.push(() => {
        inked(t, SOFT(25), 25, c, 1);
        inked(t, SOFT(25), 25, c, 2);
      });
    for (const n of '0123456789') {
      ready(n, '#ffd34d');
      ready(n, INK);
      ready(n, '#7cc4ff');
    }
    for (const t of ['x', '+', ...TIERS.map((q) => q[1] + ' +'), 'COMBO +']) ready(t, '#ffd34d');
    ready('Combo x', INK);
    ready('Show more! +', '#7cc4ff');
    for (const k in ACTS) chores.push(() => line(ACTS[k].say, 18, '#fff'));
    for (const k in MEGAS) {
      const m = MEGAS[k];
      chores.push(
        () => title(m.name, nameSize(m), m.c),
        () => line(m.name, 12, m.c),
        () => line(m.say, 17, '#fff'),
      );
    }
    for (const t of BRAG) chores.push(() => line(t, 14, '#ff9af0'));
    for (const k in USES) for (const on of [true, false]) chores.push(() => keyPic(184, ...USES[k], on));
    for (const f of [1, -1])
      for (let n = 0; n < 10; n++)
        chores.push(() => sticker(BIRDS[1], (((n + 0.5) / 10) * TAU) / 22, false, f));
  }
  function warm(w, from) {
    if (retro()) return;
    const till = from + 5;
    if (w) {
      const a = w.cam + VH - 40,
        z = a + (w.birds[0].vy > 800 ? 900 : 560);
      for (const q of w.posts)
        if (q.top - q.h < z && q.top > a && !q.gone && !q.toy && !drawn.has(cardKey(q))) {
          if (performance.now() < till) card(q);
          return;
        }
    }
    do {
      if (!chores.length || performance.now() > till) return;
      chores.shift()();
    } while (state !== 'play');
  }
  /* Sharpness: full, unless the last run could not keep up. If less detail does not help, it goes back for good. */
  const pace1 = { cap: 2.5, times: [], was: 0, done: false };
  function judge() {
    const t = pace1.times;
    if (t.length < 240) {
      t.length = 0;
      return;
    }
    t.sort((a, b) => a - b);
    const m = t[t.length >> 1];
    t.length = 0;
    if (pace1.done) return;
    if (pace1.was && m > pace1.was * 0.85) {
      pace1.cap = pace1.old;
      pace1.done = true;
      return;
    }
    if (m > 0.0205 && pace1.cap > 1.5) {
      pace1.old = pace1.cap;
      pace1.was = m;
      pace1.cap = pace1.cap > 2 ? 2 : 1.5;
    } else pace1.was = 0;
  }
  /* The title picture: your hero on a post, and the Overlord coming up behind the buttons. */
  const stage = { cam: 0, line: 0 },
    star0 = { alive: true, x: 0, y: 0 };
  let hopAt = 0;
  function keyArt(dt) {
    if ($('menu').hidden) return;
    if (!menuBox || clock > menuBox.at + 0.4)
      menuBox = { at: clock, box: $('modes').getBoundingClientRect(), h1: $('sub').getBoundingClientRect() };
    const { box: B, h1 } = menuBox,
      k = VH / innerHeight,
      top = h1.bottom * k,
      low = (B.top + 4) * k,
      room = low - top,
      calm = save.set.calm,
      X = W / 2;
    const headTop = low - Math.max(92, Math.min(150, room * 0.42)),
      z = Math.max(1, Math.min(3.4, (headTop - top) / 62)),
      y = headTop - 10,
      hop = calm ? 0 : Math.abs(Math.sin(clock * 2.6));
    rays(X, y - 40 * z * 0.5, 16, Math.max(W, VH) * 0.7, 'rgba(255,226,140,.07)', calm ? 0 : clock * 0.12);
    stage.line = VH - headTop;
    star0.x = X + Math.sin(clock * 0.8) * 90;
    star0.y = stage.line + 90;
    lord.near = 0;
    lordBody(stage, star0, dt);
    const w = Math.min(250, W * 0.62),
      m = (menuCard ??= (() => {
        const p = POSTS.findIndex((q) => q[0].name === 'Funnel Lord');
        return { kind: 'post', p, w: PLAINW, h: tall(p) };
      })()),
      s = w / m.w;
    x.save();
    x.translate(X, y + 6 + (calm ? 0 : (1 - hop) * 3));
    x.rotate(-0.03);
    x.fillStyle = 'rgba(0,0,0,.4)';
    box(x, -w / 2 + 2, 5, w - 4, m.h * s, 12);
    x.drawImage(card(m), -w / 2, 0, w, m.h * s);
    x.restore();
    const c = (art['hero' + save.bird] ??= sheet(84 * 3.4, 84 * 3.4, (g) => {
      g.scale(3.4, 3.4);
      const keep = S;
      S *= 3.4;
      const id = 'kH' + save.bird;
      try {
        const d = { ...mine(), id: mine().id };
        delete art['k' + d.id + '0' + false + 1];
        const q = sticker(d, 0.01, false, 1);
        g.drawImage(q, 0, 0, 84, 84);
        delete art['k' + d.id + '0' + false + 1];
      } finally {
        S = keep;
      }
    }));
    const q = 84 * z;
    x.save();
    x.translate(X, y + 2 - hop * 9 * z * 0.5);
    const sq = calm ? 0 : 0.05 * (1 - hop);
    x.scale(1 + sq, 1 - sq);
    x.drawImage(c, -q / 2, -q * 0.68, q, q);
    x.restore();
  }
  let menuCard = null;
  function draw(dt) {
    x.setTransform(S, 0, 0, S, 0, DY);
    x.globalAlpha = 1;
    let w = world;
    if (shake > 0 && !save.set.calm)
      x.translate(Math.round(Math.sin(clock * 90) * shake * 7), Math.round(Math.cos(clock * 70) * shake * 4));
    const cam = w ? w.cam : menuDist,
      px = retro();
    {
      const to = inFight(w) ? 1 : 0;
      if (w?.tick < 2) calmK = to;
      calmK = to > calmK ? Math.min(to, calmK + dt * 1.6) : Math.max(to, calmK - dt * 1.6);
    }
    if (calmK < 1 || !w) backdrop(w ? w.act : Math.min(4, save.act), cam);
    if (calmK > 0 && w) {
      x.globalAlpha = calmK;
      x.fillStyle = '#17113d';
      x.fillRect(-8, -8, VW + 16, VH + 16);
      x.globalAlpha = 1;
    }
    x.save();
    x.translate(OX, 0);
    if (VW > W + 1) {
      x.fillStyle = '#2b3040';
      x.fillRect(-1, 0, 1, VH);
      x.fillRect(W, 0, 1, VH);
      x.beginPath();
      x.rect(0, -9, W, VH + 18);
      x.clip();
    }
    if (!w) {
      const m = (menuWorld ??= mkWorld('classic', 12));
      while (m.top < menuDist + 1300) addRow(m);
      while (m.posts[0].top < menuDist - 60) m.posts.shift();
      keyArt(dt);
    } else {
      const b = w.birds[0],
        gh = w.ghost,
        out = w.mega?.k === 'grass',
        at = out ? (y) => outY(w.mega, y - w.mega.y) : (y) => VH - (y - cam);
      if (!out) {
        const F = inFight(w);
        timeline(w, cam);
        if (!F) ribbon(w, at);
        memeUnder(w, b, at);
        drawFlying(w, at);
        drawBoss(w, at);
        lordBody(w, b, dt);
        if (F) {
          x.fillStyle = `rgba(23,17,61,${(b.alive ? 0.62 * calmK * (1 - lord.near) : 0).toFixed(2)})`;
          x.fillRect(0, lordPose(w, b).L + 14, W, VH);
        }
        if (!F || !b.alive) lordHands(w, b);
      }
      if (gh?.birds[0].alive && state !== 'ready' && !out) {
        const y = at(gh.birds[0].y);
        if (y > -20 && y < VH + 20) {
          x.globalAlpha = 0.4;
          crab(gh, gh.birds[0], y);
          x.globalAlpha = 1;
        }
      }
      if (!out && !drawTrail(b, at) && b.vy > 640 && !save.set.calm)
        for (let i = 5; i--;) {
          x.globalAlpha = 0.1 + 0.05 * (5 - i);
          x.fillStyle = ['#ffd34d', '#ff5a70', '#7cc4ff'][i % 3];
          dot(x, b.x - b.vx * DT * i * 3.2, at(b.y + 13 - b.vy * DT * i * 3.2), 11 - i * 1.6);
          x.globalAlpha = 1;
        }
      if (w.pal && !out) {
        x.save();
        x.translate(w.pal.x, at(w.pal.y + 10));
        x.scale(0.55 * b.face, 0.55);
        const c = px ? null : sticker(BIRDS[1], clock, false, b.face);
        c ? x.drawImage(c, -42, -44, 84, 84) : flyer(BIRDS[1], 0, 0, 0, clock, false);
        x.restore();
      }
      if (state === 'ready' && !w.hand) coach(b);
      if (out) meadow(w, b, dt);
      else if (b.alive) {
        crab(w, b, at(b.y), state === 'ready');
        if (lord.near > 0.5 && state === 'play') tag('!', b.x, at(b.y) - 46, 24, '#ff3b5c');
      } else {
        const q = lordPose(w, b);
        if (!q.gone) {
          x.save();
          x.translate(q.px, q.py - 13);
          x.scale(q.size, q.size);
          x.translate(-q.px, 13 - q.py);
          crab(w, { ...b, x: q.px }, q.py);
          x.restore();
        }
      }
      if (!out) memeOver(w, b, at);
      megaFront(w, b, at);
      if (!inFight(w)) drawShout(w);
      const loud = w.mega && !w.mega.spent && !w.mega.over && w.tick - w.mega.from < 180;
      for (const p of w.pops) {
        if (p.big && (loud || banner) && !inFight(w)) {
          if (p.y) p.age = 9;
          continue;
        }
        if (p.big && p.y && w.pops.some((q) => q.big && !q.y && q.age < 1.5)) continue;
        p.age += dt;
        const k = p.age < 0.12 ? 0.6 + p.age * 3.4 : 1,
          y = p.big
            ? headH + (p.y ? 178 : 146) + (w.boss ? 96 : 0) - p.age * 10
            : Math.max(headH + 64, at(p.y + p.age * 34));
        x.globalAlpha = Math.min(1, (1.5 - p.age) * 3);
        if (p.age < 1.5 && !inFight(w)) tag(p.t, p.x, y, p.z, p.c, k);
        x.globalAlpha = 1;
      }
      if (inFight(w)) {
        keyRow(w, b);
        if (banner && (banner.t += dt) > banner.len) banner = null;
        if (b.alive) drawSays(w);
      } else {
        if (lord) lordSays(b);
        keyRow(w, b);
        drawBanner(dt);
      }
      drawToast(w, dt);
      w.pops = w.pops.filter(
        (p, i) => p.age < 1.5 && !(p.big && w.pops.some((q, j) => j > i && q.big && !q.y === !p.y)),
      );
    }
    for (const f of feathers) {
      f.t += dt;
      f.a += f.u * dt;
      f.b += f.v * dt;
      f.v += 260 * dt;
      if (px) {
        x.fillStyle = f.c;
        x.fillRect(Math.round(f.a), Math.round(f.b), 3, 3);
        continue;
      }
      x.save();
      x.globalAlpha = Math.max(0, 1 - f.t);
      x.translate(f.a, f.b);
      if (f.dust) {
        x.globalAlpha *= 0.55;
        x.fillStyle = f.c;
        x.beginPath();
        x.arc(0, 0, 3 + f.t * 9, 0, TAU);
        x.fill();
        x.restore();
        f.v -= 250 * dt;
        continue;
      }
      x.rotate(f.t * f.s);
      x.fillStyle = f.c;
      x.beginPath();
      x.ellipse(0, 0, 5, 2.4, 0, 0, TAU);
      x.fill();
      x.restore();
    }
    feathers = feathers.filter((f) => f.t < 1);
    if (w && state !== 'over') hud(w, px, dt);
    x.restore();
    if (w && state === 'count') words(Math.ceil(count), VW / 2, VH * 0.45, 90, '#ffd34d');
    if (flash > 0 && !save.set.calm) {
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalAlpha = Math.min(0.7, flash * 4);
      x.fillStyle = '#fff';
      x.fillRect(0, 0, x.canvas.width, x.canvas.height);
      x.globalAlpha = 1;
    }
    if (px) {
      mx.setTransform(1, 0, 0, 1, 0, 0);
      mx.imageSmoothingEnabled = false;
      mx.drawImage(low, 0, 0, cv.width, cv.height);
    }
  }
  const notes = () => (art.notes ??= new Map()); /* words already drawn; the oldest go first */
  function note(key, make) {
    const m = notes();
    let c = m.get(key);
    if (!c) {
      if (m.size > 240) m.delete(m.keys().next().value);
      m.set(key, (c = make()));
    }
    return c;
  }
  function tag(t, a, b, z, c, k = 1) {
    /* a short note that floats up */
    if (!retro()) {
      if (/\d/.test(t)) {
        const p = SOFT(25);
        let w = 12;
        k *= z / 25;
        for (const q of chunks(t)) w += inked(q, p, 25, c, 2).adv;
        w *= k;
        spell(t, Math.max(w / 2 + 5, Math.min(W - w / 2 - 5, a)), b, p, 25, c, k);
        return;
      }
      const q = line(t, z, c),
        w = q.w * k,
        h = q.h * k;
      a = Math.max(w / 2 + 5, Math.min(W - w / 2 - 5, a));
      x.drawImage(q, a - w / 2, b - h / 2, w, h);
      return;
    }
    x.font = fontOf(true, 800, z);
    const w = x.measureText(t).width / 2;
    a = Math.max(w + 8, Math.min(W - w - 8, a));
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.strokeStyle = '#14172b';
    x.lineWidth = z * 0.36;
    x.strokeText(t, a, b);
    x.fillStyle = c;
    x.fillText(t, a, b);
  }
  /* ---------- How the meme power-ups look ---------- */
  function megaIcon(g, k) {
    /* 0,0 is the middle; about 30 wide */
    g.lineCap = g.lineJoin = 'round';
    ({
      zerg() {
        for (const [a, b, q] of [
          [-8, 3, 0.42],
          [8, 4, 0.42],
          [0, -5, 0.5],
        ]) {
          g.save();
          g.translate(a, b + 3);
          g.scale(q, q);
          bird(g, mine(), 0, 0, 0, 0.05);
          g.restore();
        }
      },
      agi() {
        g.fillStyle = '#ffe27a';
        star(g, 0, 0, 14);
        dot2(g, '#fff', 0, 0, 6);
        dot2(g, '#7a5cf0', 0, 0, 3);
      },
      back() {
        g.fillStyle = '#3ee08f';
        for (const [a, h] of [
          [-10, 8],
          [-2, 14],
          [6, 22],
        ]) {
          box(g, a, 10 - h, 6, h, 1.5);
          g.fillRect(a + 2.2, 6 - h, 1.6, 6);
        }
        limb(g, '#fff', 2.2, -12, 0, 0, -9, 11, -14);
      },
      seed() {
        limb(g, '#2f9e62', 2.6, 0, 9, 0, -2);
        ell(g, '#3ee08f', -6, -6, 7, 4, 0.5);
        ell(g, '#8be04e', 6, -8, 7, 4, -0.5);
        dot2(g, '#c98a12', 0, 10, 6);
        dot2(g, '#ffd34d', 0, 9, 6);
        say(g, false, '$', 0, 9.5, 8, 800, '#8a5a0c', { al: 'center' });
      },
      vibe() {
        g.fillStyle = '#ff7ae3';
        dot(g, 0, 1, 12);
        g.save();
        g.translate(-1, 9);
        shades(g);
        g.restore();
        g.strokeStyle = '#5b1450';
        g.lineWidth = 1.8;
        g.beginPath();
        g.arc(1, 4, 4.5, 0.2, Math.PI - 0.2);
        g.stroke();
      },
      fuse() {
        run('square', [262, 330, 392, 523, 659, 784, 1047], 0.045, 0.2, 0.08);
        tone('sawtooth', 90, 1400, 0.7, 0.1);
        tone('sine', 70, 40, 0.6, 0.25, 0.3);
        run('triangle', [784, 1047, 1319], 0.1, 0.4, 0.12);
      },
      node() {
        const n = Math.min(16, world?.mega?.run || 1);
        run('sine', [587 * 2 ** (n / 12), 880 * 2 ** (n / 12)], 0.045, 0.14, 0.1);
      },
      perfect() {
        run('triangle', [784, 988, 1175, 1568, 1976], 0.08, 0.4, 0.12);
      },
      again() {
        tone('sawtooth', 140, 2400, 1, 0.1);
        run('square', [523, 659, 784, 1047], 0.08, 0.2, 0.06);
      },
      full() {
        run('sawtooth', [196, 247, 294, 392], 0.07, 0.3, 0.09);
        tone('sine', 90, 45, 0.5, 0.25);
      },
      toy() {
        const f = [330, 440, 262, 880, 523, 659, 392, 300][((world?.mega?.made || 0) * 3) % 8];
        tone('square', f, f * 2, 0.1, 0.07);
        tone('triangle', f * 2, f * 1.5, 0.16, 0.12, 0.08);
      },
      smash() {
        tone('square', 1800, 600, 0.07, 0.07);
        run('sine', [2637, 2093, 3136], 0.03, 0.1, 0.08);
      },
      viral() {
        run('square', [392, 523, 659, 784, 1047], 0.06, 0.2, 0.08);
        tone('sawtooth', 80, 900, 0.6, 0.12);
      },
      blow() {
        tone('sawtooth', 220, 40, 0.28, 0.12);
        tone('sine', 90, 36, 0.3, 0.2);
      },
      uni() {
        run('triangle', [523, 659, 784, 1047, 1319, 1568, 2093], 0.06, 0.4, 0.12);
      },
      gallop() {
        tone('triangle', 420, 840, 0.09, 0.12);
        tone('sine', 1047, 1568, 0.14, 0.08, 0.05);
      },
      boing() {
        const n = Math.min(12, (world?.mega?.hops || 0) * 2);
        tone('sine', 180 * 2 ** (n / 12), 520 * 2 ** (n / 12), 0.22, 0.17);
        tone('triangle', 360 * 2 ** (n / 12), 700 * 2 ** (n / 12), 0.12, 0.07, 0.03);
      },
      woof() {
        tone('sawtooth', 420, 170, 0.09, 0.13);
        tone('sawtooth', 460, 180, 0.1, 0.13, 0.14);
        run('sine', [784, 988, 1319], 0.07, 0.14, 0.09);
      },
      snack() {
        tone('square', 240, 120, 0.05, 0.1);
        tone('square', 260, 130, 0.05, 0.1, 0.08);
        tone('sine', 880, 1320, 0.14, 0.1, 0.14);
      },
      flutter() {
        run('sine', [1568, 2093], 0.05, 0.1, 0.07);
      },
      basket() {
        run('triangle', [523, 659, 784, 1047, 1319], 0.06, 0.2, 0.12);
      },
      sneeze() {
        tone('sawtooth', 500, 900, 0.16, 0.06);
        tone('sawtooth', 700, 90, 0.38, 0.17, 0.16);
        tone('square', 300, 50, 0.3, 0.1, 0.17);
      },
      buzz() {
        for (const d of [0, 0.12, 0.24, 0.36]) tone('square', 150, 150, 0.08, 0.12, d);
      },
      grass() {
        for (const [a, b, c] of [
          [-9, -6, '#4fae2f'],
          [-4, -13, '#8be04e'],
          [1, -9, '#4fae2f'],
          [6, -14, '#8be04e'],
          [11, -5, '#4fae2f'],
        ])
          poly(g, c, a - 3.5, 11, a + 1, b, a + 3.5, 11);
        dot2(g, '#ff7ab8', -1, -3, 3);
        dot2(g, '#ffd34d', -1, -3, 1.3);
      },
    })[k]();
  }
  const megaFace = (k) =>
    (art['m' + k + save.bird] ??= sheet(56, 56, (g) => {
      g.translate(28, 28);
      dot2(g, '#fff', 0, 0, 25);
      dot2(g, '#1a1430', 0, 0, 22.5);
      megaIcon(g, k);
    }));
  const tiny = (d, n) =>
    (art['z' + d.id + n] ??= sheet(42, 42, (g) =>
      g.drawImage(sticker(d, (((n + 0.5) / 10) * TAU) / 22, false, 1), 0, 0, 42, 42),
    )); /* for the swarm */
  function megaGift(k, a, b) {
    const m = MEGAS[k],
      calm = save.set.calm,
      r = calm ? 0 : clock * 1.5,
      z = calm ? 1 : 1 + 0.07 * Math.sin(clock * 6);
    x.save();
    x.translate(a, b);
    x.scale(z, z);
    x.save();
    x.rotate(r);
    x.fillStyle = m.c;
    x.beginPath();
    for (let i = 0; i < 24; i++) {
      const u = (i * TAU) / 24,
        q = i % 2 ? 25 : 36;
      x.lineTo(Math.cos(u) * q, Math.sin(u) * q);
    }
    x.fill();
    x.restore();
    const c = megaFace(k);
    put2(c, -28, -28, 56, 56);
    x.restore();
    tag(m.name, a, b + 44, 12, m.c);
  }
  const rays = (X, Y, n, q, c, rot) => {
    x.fillStyle = c;
    for (let i = 0; i < n; i++) {
      const u = rot + (i * TAU) / n;
      x.beginPath();
      x.moveTo(X, Y);
      x.lineTo(X + Math.cos(u) * q, Y + Math.sin(u) * q);
      x.lineTo(X + Math.cos(u + (TAU / n) * 0.5) * q, Y + Math.sin(u + (TAU / n) * 0.5) * q);
      x.fill();
    }
  };
  /* What the meme power-ups look like. Pictures are painted once; every layer adds its own part, so that a fusion shows both. */
  const MEMEART = {
    glow: () =>
      (art.glow ??= sheet(160, 160, (g) => {
        const f = g.createRadialGradient(80, 80, 4, 80, 80, 80);
        f.addColorStop(0, '#fff');
        f.addColorStop(0.5, 'rgba(255,226,122,.7)');
        f.addColorStop(1, 'rgba(255,226,122,0)');
        g.fillStyle = f;
        g.fillRect(0, 0, 160, 160);
      })),
    node: (on) =>
      (art['mnode' + on] ??= sheet(56, 56, (g) => {
        const f = g.createRadialGradient(28, 28, 4, 28, 28, 28);
        f.addColorStop(0, on ? 'rgba(255,255,255,1)' : 'rgba(255,226,122,.75)');
        f.addColorStop(1, 'rgba(255,226,122,0)');
        g.fillStyle = f;
        g.fillRect(0, 0, 56, 56);
        g.lineWidth = 5;
        g.strokeStyle = '#8a5a0c';
        g.beginPath();
        g.arc(28, 29, 14, 0, TAU);
        g.stroke();
        g.strokeStyle = '#ffd34d';
        g.beginPath();
        g.arc(28, 28, 14, 0, TAU);
        g.stroke();
        g.strokeStyle = '#fff6c8';
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(28, 27, 14.5, Math.PI * 1.1, Math.PI * 1.8);
        g.stroke();
        g.fillStyle = '#fff6c8';
        star(g, 28, 28, 7);
      })),
    storm: (k) =>
      (art['mstorm' + k] ??= sheet(140, 96, (g) => {
        g.translate(4, 4);
        g.fillStyle = 'rgba(20,0,16,.45)';
        for (const [a, b, r] of [
          [30, 46, 20],
          [60, 32, 28],
          [92, 36, 24],
          [112, 50, 17],
        ])
          dot(g, a, b + 6, r + 2);
        g.fillStyle = vert(g, 4, 66, '#8d3350', '#4a1230');
        for (const [a, b, r] of [
          [30, 44, 20],
          [60, 30, 28],
          [92, 34, 24],
          [112, 48, 17],
        ])
          dot(g, a, b, r);
        box(g, 16, 42, 108, 24, 12);
        g.fillStyle = 'rgba(255,255,255,.13)';
        g.beginPath();
        g.ellipse(52, 14, 17, 6, -0.2, 0, TAU);
        g.fill();
        g.strokeStyle = '#ffd9e2';
        g.fillStyle = '#ffd9e2';
        g.lineWidth = 2.6;
        g.lineCap = 'round';
        if (k === 1) {
          for (const a of [52, 80]) {
            g.beginPath();
            g.moveTo(a - 4, 30);
            g.lineTo(a + 4, 37);
            g.moveTo(a + 4, 30);
            g.lineTo(a - 4, 37);
            g.stroke();
          }
        } else {
          dot(g, 53, 34, 3.4);
          dot(g, 79, 34, 3.4);
          g.beginPath();
          g.moveTo(46, 26);
          g.lineTo(57, k ? 28 : 23);
          g.moveTo(86, 26);
          g.lineTo(75, k ? 28 : 23);
          g.stroke();
        }
        g.beginPath();
        g.arc(66, 51, 6, Math.PI * 1.15, Math.PI * 1.85);
        g.stroke();
        poly(g, '#ffd34d', 58, 66, 70, 66, 65, 76, 74, 76, 56, 92, 61, 79, 53, 79);
        g.fillStyle = '#fff';
        g.font = '800 9px "Libre Franklin",sans-serif';
        g.textAlign = 'center';
        g.fillText(['so over', 'down 94%', 'pack it up'][k], 98, 60);
      })),
    rocket: () =>
      (art.mrocket ??= sheet(64, 92, (g) => {
        g.translate(32, 4);
        poly(g, '#c21f45', -13, 46, -27, 74, -11, 66);
        poly(g, '#c21f45', 13, 46, 27, 74, 11, 66);
        g.fillStyle = vert(g, 0, 80, '#fff', '#c4cfe0');
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(22, 16, 20, 52, 12, 72);
        g.lineTo(-12, 72);
        g.bezierCurveTo(-20, 52, -22, 16, 0, 0);
        g.fill();
        g.fillStyle = '#3ee08f';
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(9, 7, 13, 15, 15, 24);
        g.lineTo(-15, 24);
        g.bezierCurveTo(-13, 15, -9, 7, 0, 0);
        g.fill();
        g.fillStyle = '#56647a';
        box(g, -9, 72, 18, 8, 3);
        say(g, false, 'UP', 0, 58, 11, 800, '#1b7a4c', { al: 'center' });
      })),
    flame: () =>
      (art.mflame ??= sheet(52, 110, (g) => {
        for (const [w, h, c] of [
          [24, 104, '#ff5a2e'],
          [17, 78, '#ffb52e'],
          [9, 48, '#fff3b8'],
        ]) {
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(26 - w, 2);
          g.quadraticCurveTo(26 - w * 0.7, h * 0.6, 26, h);
          g.quadraticCurveTo(26 + w * 0.7, h * 0.6, 26 + w, 2);
          g.fill();
        }
      })),
    bill: () =>
      (art.mbill ??= sheet(30, 20, (g) => {
        g.fillStyle = '#1b6e42';
        box(g, 1, 2, 28, 16, 3);
        g.fillStyle = '#3fae70';
        box(g, 1, 1, 28, 15, 3);
        g.fillStyle = '#d3f7df';
        dot(g, 15, 8.5, 5);
        say(g, false, '$', 15, 9, 8, 800, '#1b6e42', { al: 'center' });
      })),
    fire: () =>
      (art.mfire ??= sheet(44, 52, (g) => {
        for (const [r, b, c] of [
          [19, 30, 'rgba(255,90,30,.92)'],
          [13, 34, '#ffb52e'],
          [7, 38, '#fff3b8'],
        ]) {
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(22, b - r * 1.6);
          g.bezierCurveTo(22 + r * 1.5, b - r * 0.2, 22 + r, b + r * 0.75, 22, b + r * 0.75);
          g.bezierCurveTo(22 - r, b + r * 0.75, 22 - r * 1.5, b - r * 0.2, 22, b - r * 1.6);
          g.fill();
        }
      })),
    blast: () =>
      (art.mblast ??= sheet(180, 180, (g) => {
        g.translate(90, 90);
        for (const [q, c] of [
          [88, '#ff3b6b'],
          [70, '#ff9a2e'],
          [50, '#ffe27a'],
          [28, '#fff'],
        ]) {
          g.fillStyle = c;
          g.beginPath();
          for (let i = 0; i < 22; i++) {
            const u = (i * TAU) / 22,
              l = i % 2 ? q * 0.66 : q;
            g.lineTo(Math.cos(u) * l, Math.sin(u) * l);
          }
          g.fill();
        }
        g.fillStyle = '#ff3b6b';
        g.translate(-13, -12);
        g.scale(1.1, 1.1);
        g.beginPath();
        g.moveTo(12, 22);
        g.bezierCurveTo(-8, 8, 2, -4, 12, 5);
        g.bezierCurveTo(22, -4, 32, 8, 12, 22);
        g.fill();
      })),
    ice: () =>
      (art.mice ??= sheet(52, 52, (g) => {
        g.fillStyle = 'rgba(170,230,255,.55)';
        box(g, 4, 4, 44, 44, 9);
        g.strokeStyle = '#eafaff';
        g.lineWidth = 2.4;
        g.beginPath();
        g.roundRect(4, 4, 44, 44, 9);
        g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.9)';
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(11, 20);
        g.lineTo(20, 11);
        g.moveTo(12, 29);
        g.lineTo(17, 24);
        g.stroke();
      })),
    pointer: () =>
      (art.mpointer ??= sheet(54, 74, (g) => {
        g.scale(1.7, 1.7);
        const p = [3, 2, 3, 34, 11, 27, 16, 39, 22, 36.5, 17, 25, 28, 25];
        g.lineJoin = 'round';
        poly(g, '#fff', ...p);
        g.strokeStyle = '#14172b';
        g.lineWidth = 2.4;
        g.stroke();
      })),
    bin: () =>
      (art.mbin ??= sheet(76, 84, (g) => {
        g.translate(38, 6);
        g.fillStyle = '#5e6d86';
        box(g, -30, 4, 60, 10, 5);
        box(g, -10, -3, 20, 10, 4);
        g.fillStyle = vert(g, 14, 76, '#93a4bf', '#5b6a84');
        g.beginPath();
        g.moveTo(-26, 16);
        g.lineTo(26, 16);
        g.lineTo(20, 76);
        g.lineTo(-20, 76);
        g.fill();
        g.fillStyle = 'rgba(20,23,43,.35)';
        for (const a of [-13, -2, 9]) box(g, a, 24, 5, 42, 2.5);
      })),
    horn: () =>
      (art.mhorn ??= sheet(18, 34, (g) => {
        g.fillStyle = vert(g, 0, 32, '#fff', '#ffd34d', '#ff9adf');
        g.beginPath();
        g.moveTo(9, 0);
        g.lineTo(15, 32);
        g.lineTo(3, 32);
        g.fill();
        g.strokeStyle = 'rgba(180,80,150,.7)';
        g.lineWidth = 1.6;
        for (const y of [10, 17, 24]) {
          g.beginPath();
          g.moveTo(9 - y * 0.17, y + 2);
          g.lineTo(9 + y * 0.17, y - 2);
          g.stroke();
        }
      })),
    toy: (k) =>
      (art['mtoy' + k] ??= sheet(108, 84, (g) => {
        g.translate(54, 8);
        g.lineCap = g.lineJoin = 'round';
        ({
          tramp() {
            g.strokeStyle = '#5b6b86';
            g.lineWidth = 5;
            for (const a of [-34, 0, 34]) {
              g.beginPath();
              g.moveTo(a * 0.9, 8);
              g.lineTo(a, 52);
              g.stroke();
            }
            g.fillStyle = '#1d2a55';
            g.beginPath();
            g.ellipse(0, 9, 50, 9, 0, 0, TAU);
            g.fill();
            g.strokeStyle = '#4fc3f0';
            g.lineWidth = 5;
            g.beginPath();
            g.ellipse(0, 8, 48, 8, 0, 0, TAU);
            g.stroke();
          },
          rocket() {
            g.save();
            g.scale(0.86, 0.86);
            g.drawImage(MEMEART.rocket(), -32, -6, 64, 92);
            g.restore();
          },
          cow() {
            g.fillStyle = '#fff';
            box(g, -34, 8, 62, 34, 15);
            for (const a of [-28, -14, 8, 20]) box(g, a - 4, 34, 9, 26, 3);
            g.fillStyle = '#2b2b3a';
            for (const [a, b, p, q] of [
              [-20, 17, 10, 8],
              [6, 24, 12, 9],
              [-4, 12, 6, 4],
            ]) {
              g.beginPath();
              g.ellipse(a, b, p, q, 0.3, 0, TAU);
              g.fill();
            }
            for (const a of [-28, -14, 8, 20]) g.fillRect(a - 4, 55, 9, 5);
            g.fillStyle = '#ffb3c8';
            box(g, -6, 40, 13, 7, 3);
            g.fillStyle = '#fff';
            box(g, 20, 0, 28, 27, 10);
            g.fillStyle = '#ffb3c8';
            box(g, 20, 16, 30, 14, 7);
            g.fillStyle = '#2b2b3a';
            dot(g, 29, 9, 2.4);
            dot(g, 41, 9, 2.4);
            dot(g, 30, 23, 1.7);
            dot(g, 40, 23, 1.7);
            poly(g, '#e8d3a0', 22, 2, 18, -7, 28, 0);
            poly(g, '#e8d3a0', 46, 2, 50, -7, 40, 0);
            g.strokeStyle = '#2b2b3a';
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(-34, 16);
            g.quadraticCurveTo(-46, 22, -43, 38);
            g.stroke();
          },
          duck() {
            g.fillStyle = vert(g, 0, 60, '#ffe45c', '#f0a81c');
            g.beginPath();
            g.ellipse(-4, 40, 38, 21, 0, 0, TAU);
            g.fill();
            dot(g, 18, 16, 18);
            poly(g, '#ffd034', -40, 34, -50, 18, -24, 28);
            poly(g, '#ff7a2e', 33, 14, 51, 19, 33, 25);
            g.fillStyle = '#2b1a14';
            dot(g, 24, 11, 3);
            g.fillStyle = '#fff';
            dot(g, 25, 10, 1);
            g.fillStyle = 'rgba(200,120,10,.45)';
            g.beginPath();
            g.ellipse(-10, 39, 17, 10, -0.2, 0, TAU);
            g.fill();
          },
          toaster() {
            g.fillStyle = '#e2a75a';
            box(g, -23, -4, 18, 26, 6);
            box(g, 5, -4, 18, 26, 6);
            g.fillStyle = '#ffe2ae';
            box(g, -20, 0, 12, 20, 4);
            box(g, 8, 0, 12, 20, 4);
            g.fillStyle = vert(g, 12, 62, '#ff8a8a', '#c93450');
            box(g, -38, 14, 76, 46, 13);
            g.fillStyle = 'rgba(255,255,255,.45)';
            box(g, -30, 20, 8, 28, 4);
            g.fillStyle = '#2b1a24';
            box(g, -26, 15, 23, 4, 2);
            box(g, 3, 15, 23, 4, 2);
            dot(g, 28, 40, 5);
            g.fillStyle = '#8a2038';
            box(g, -28, 59, 12, 6, 2);
            box(g, 16, 59, 12, 6, 2);
          },
          disco() {
            g.strokeStyle = '#cfd9ea';
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(0, -7);
            g.lineTo(0, 4);
            g.stroke();
            g.save();
            g.beginPath();
            g.arc(0, 33, 29, 0, TAU);
            g.clip();
            const c = ['#ff7ae3', '#7cc4ff', '#ffe27a', '#fff', '#b48bff', '#8df5c0'];
            for (let i = -4; i < 4; i++)
              for (let j = 0; j < 8; j++) {
                g.fillStyle = c[(i * 5 + j * 3 + 40) % 6];
                g.fillRect(i * 8 + 0.5, 3 + j * 8, 7, 7);
              }
            const f = g.createRadialGradient(-9, 22, 4, 0, 33, 31);
            f.addColorStop(0, 'rgba(255,255,255,.65)');
            f.addColorStop(0.6, 'rgba(255,255,255,0)');
            f.addColorStop(1, 'rgba(30,10,70,.55)');
            g.fillStyle = f;
            g.fillRect(-30, 3, 60, 60);
            g.restore();
          },
          pizza() {
            g.fillStyle = '#b8722c';
            box(g, -42, 10, 84, 10, 5);
            g.fillStyle = '#ffd35c';
            g.beginPath();
            g.moveTo(-40, 17);
            g.lineTo(40, 17);
            g.lineTo(0, 70);
            g.fill();
            g.fillStyle = '#d8402f';
            for (const [a, b, r] of [
              [-19, 26, 6],
              [12, 28, 7],
              [0, 46, 5.5],
            ])
              dot(g, a, b, r);
            g.fillStyle = '#3f9e3a';
            dot(g, -3, 30, 2.6);
            dot(g, 22, 23, 2.4);
            g.fillStyle = '#ffd35c';
            box(g, -14, 45, 6, 17, 3);
            box(g, 8, 46, 5, 12, 2.5);
          },
          merge() {
            g.strokeStyle = '#ff6fa0';
            g.lineWidth = 8;
            g.beginPath();
            g.moveTo(-30, 8);
            g.bezierCurveTo(-30, 36, 0, 28, 0, 62);
            g.stroke();
            g.strokeStyle = '#4fc3f0';
            g.beginPath();
            g.moveTo(30, 8);
            g.bezierCurveTo(30, 36, 0, 28, 0, 62);
            g.stroke();
            for (const [a, b, c] of [
              [-30, 8, '#ff6fa0'],
              [30, 8, '#4fc3f0'],
              [0, 62, '#ffd34d'],
            ]) {
              g.fillStyle = '#fff';
              dot(g, a, b, 9);
              g.fillStyle = c;
              dot(g, a, b, 5.5);
            }
            g.fillStyle = '#ff3b5c';
            dot(g, 0, 34, 11);
            say(g, false, '!', 0, 34.5, 15, 800, '#fff', { al: 'center' });
          },
        })[k]();
      })),
  };
  const memeChores = () => [
    () => MEMEART.glow(),
    () => MEMEART.node(0),
    () => MEMEART.node(1),
    ...[0, 1, 2].map((k) => () => MEMEART.storm(k)),
    ...['rocket', 'flame', 'bill', 'fire', 'blast', 'ice', 'pointer', 'bin', 'horn'].map(
      (k) => () => MEMEART[k](),
    ),
    ...JUNK.map((k) => () => MEMEART.toy(k)),
    ...FUSED.map((k) => () => title(FUSE[k].name, nameSize(FUSE[k]), FUSE[k].c)),
    () => title(RETREAT.name, nameSize(RETREAT), RETREAT.c),
  ];
  const RAINBOW = ['#ff5a6e', '#ffa53d', '#ffe45c', '#5fe08a', '#4fc3f0', '#a583ff'];
  let ribbonAt = [];
  function drawToy(q, y, w) {
    /* a post that is something else now */
    const age = (w.tick - q.toyAt) / 120,
      calm = save.set.calm,
      z = calm ? 1 : age < 0.3 ? 1 + Math.sin((age / 0.3) * Math.PI) * 0.5 : 1,
      u = (w.tick - q.hit) / 120,
      s = u < 0.4 && !calm ? Math.sin(u * 28) * Math.exp(-u * 7) * 0.25 : 0;
    x.fillStyle = 'rgba(255,122,227,.85)';
    box(x, q.x, y, q.w, 8, 4);
    x.save();
    x.translate(q.x + q.w / 2, y);
    x.scale(z * (1 + s * 0.5), z * (1 - s));
    x.drawImage(MEMEART.toy(q.toy), -54, -8, 108, 84);
    x.restore();
  }
  function drawTrash(w, q, at) {
    /* Delete: a big pointer drags it away */
    const u = (w.tick - q.trash) / 62;
    if (u < 0 || u >= 1) return u < 0;
    const k = ease(u),
      X = q.x + q.w / 2,
      Y = at(q.top) + q.h / 2,
      a = X + (W - 50 - X) * k,
      b = Y + (VH - 120 - Y) * k - Math.sin(k * Math.PI) * 40,
      z = 1 - k * 0.8;
    x.save();
    x.translate(a, b);
    x.rotate(k * 0.5);
    x.scale(z, z);
    x.drawImage(card(q), -q.w / 2, -q.h / 2, q.w, q.h);
    x.restore();
    x.drawImage(MEMEART.pointer(), a - 4, b - 4, 54, 74);
    return true;
  }
  function memeUnder(w, b, at) {
    /* on the posts, under the player */
    const m = w.mega,
      calm = save.set.calm,
      t = calm ? 0 : clock;
    for (const f of w.fire) {
      const y = at(f.y),
        u = (w.tick - f.at) / 130,
        z = (1 - u * 0.6) * (1 + (calm ? 0 : Math.sin(clock * 22 + f.x) * 0.1));
      if (y < -40 || y > VH + 40) continue;
      x.globalAlpha = 1 - u * u;
      x.drawImage(MEMEART.fire(), f.x - 22 * z, y - 34 * z, 44 * z, 52 * z);
      x.globalAlpha = 1;
    }
    if (!w.fx.uni) ribbonAt = [];
    else {
      const p = ribbonAt.at(-1);
      if (!p || Math.abs(p.y - b.y) + Math.abs(p.x - b.x) > 5) ribbonAt.push({ x: b.x, y: b.y });
      if (ribbonAt.length > 30) ribbonAt.shift();
      x.lineCap = 'round';
      x.lineJoin = 'round';
      x.lineWidth = 5;
      if (ribbonAt.length > 2)
        for (const [i, c] of RAINBOW.entries()) {
          x.strokeStyle = c;
          x.beginPath();
          for (const q of ribbonAt) x.lineTo(q.x + (i - 2.5) * 4.5, at(q.y + 10) + (i - 2.5) * 1.5);
          x.stroke();
        }
    }
    if (!m || m.k === 'grass') return;
    const X = b.x,
      Y = at(b.y) - 13,
      Z = layer(w, 'zerg'),
      A = layer(w, 'agi'),
      R = layer(w, 'back'),
      S = layer(w, 'seed'),
      V = layer(w, 'vibe'),
      fly = flying(w),
      d = fuseOf(m);
    const F = inFight(w);
    if (!F) {
      x.globalAlpha = 0.15;
      x.fillStyle = d.c;
      x.fillRect(0, 0, W, VH);
      x.globalAlpha = 1;
    }
    if (A) {
      if (m.plus || F) 0;
      else rays(X, Y, 10, VH, 'rgba(255,226,122,.17)', t * 0.4);
      x.lineCap = 'round';
      x.lineJoin = 'round';
      for (const [lw, c] of [
        [13, 'rgba(255,211,77,.3)'],
        [3.5, '#fff3b8'],
      ]) {
        x.strokeStyle = c;
        x.lineWidth = lw;
        x.beginPath();
        let on = false;
        for (const q of m.path) {
          const y = at(q.y);
          if (y > Y + 60 || y < -90) continue;
          x.lineTo(q.x, y);
          on = true;
        }
        if (on) x.stroke();
      }
      for (const q of m.path) {
        const y = at(q.y);
        if (y < -30 || y > VH + 30) continue;
        if (q.hit > 0) {
          const u = (w.tick - q.hit) / 40;
          if (u < 1) {
            x.globalAlpha = 1 - u;
            const z = 1 + u * 1.3;
            x.drawImage(MEMEART.node(1), q.x - 28 * z, y - 28 * z, 56 * z, 56 * z);
            x.globalAlpha = 1;
          }
        } else {
          x.globalAlpha = q.hit < 0 ? 0.25 : 1;
          x.drawImage(MEMEART.node(0), q.x - 28, y - 28, 56, 56);
          x.globalAlpha = 1;
        }
      }
      x.drawImage(MEMEART.glow(), X - 70, Y - 70, 140, 140);
    }
    if (R) {
      for (const c of m.clouds) {
        const y = at(c.y),
          u = c.hit ? (w.tick - c.hit) / 40 : 0;
        if (y < -60 || y > VH + 60 || u >= 1) continue;
        const z = 1 + u * 0.7;
        x.globalAlpha = 1 - u;
        x.drawImage(
          MEMEART.storm(c.k),
          c.x - 70 * z,
          y - 42 * z + Math.sin(t * 3 + c.x) * 3,
          140 * z,
          96 * z,
        );
        x.globalAlpha = 1;
      }
      const f = m.stall > 0 ? 0.35 : 1,
        z = (1 + (calm ? 0 : Math.sin(clock * 40) * 0.12)) * f;
      x.save();
      x.translate(X, Y + 6);
      x.rotate(Math.max(-0.35, Math.min(0.35, b.vx / 900)));
      x.drawImage(MEMEART.flame(), -26, 58, 52, 110 * z);
      x.drawImage(MEMEART.rocket(), -32, -26, 64, 92);
      x.restore();
    }
    if (S) {
      for (let i = 0; i < 14; i++) {
        const a = (i * 97 + 20) % W,
          y = ((i * 131 + t * (90 + i * 9)) % (VH + 40)) - 20;
        x.save();
        x.translate(a + Math.sin(t * 2 + i) * 9, y);
        x.rotate(Math.sin(t * 3 + i) * 0.7);
        x.drawImage(MEMEART.bill(), -15, -10, 30, 20);
        x.restore();
      }
    }
    for (const o of w.toys) {
      const u = (w.tick - o.at) / 110;
      if (u >= 1) continue;
      const y = at(o.y) - (o.big ? 380 : 90) * Math.sin(u * Math.PI) + u * u * 240,
        k = o.big ? 0.95 : 0.62;
      x.save();
      x.translate(o.x + o.d * u, y);
      x.rotate(u * o.d * 0.05);
      x.scale(k, k);
      x.drawImage(MEMEART.toy(o.k), -54, -40, 108, 84);
      x.restore();
    }
    if (w.toys.length > 16) w.toys.splice(0, w.toys.length - 16);
    if (V && !fly && !calm && !F) {
      x.strokeStyle = '#ff7ae3';
      x.lineWidth = 2;
      x.setLineDash([6, 5]);
      x.lineDashOffset = -t * 40;
      for (const q of w.posts) {
        if (q.gone || q.toy) continue;
        const y = at(q.top);
        if (y > -60 && y < VH) x.strokeRect(q.x - 2, y - 2, q.w + 4, q.h + 4);
      }
      x.setLineDash([]);
    }
    if (Z) {
      const c = retro() ? null : tiny(mine(), Math.floor(t * 35) % 10),
        n = Math.min(m.swarm, calm ? 24 : 90),
        spread = 0.7 + (m.swarm / 128) * 0.75;
      for (let i = 0; i < n; i++) {
        const u = i * 2.4 + t * (i % 2 ? 2.6 : -2.1),
          q = 16 + ((i * 37) % 62) * spread,
          a = X + Math.cos(u) * q * 1.25 - b.vx * 0.04 * (i % 5),
          y = Y + 14 + Math.sin(u * 1.3) * q * 0.72 + (i % 7) * 7 * spread,
          z = 26 + (i % 4) * 5;
        if (c) x.drawImage(c, a - z / 2, y - z / 2, z, z);
        else flyer(mine(), a, y, 0, clock, false, 0.35);
      }
    }
  }
  function memeOver(w, b, at) {
    /* over the player */
    const calm = save.set.calm;
    for (const q of w.blasts) {
      const u = (w.tick - q.at) / 52,
        y = at(q.y);
      if (u >= 1) continue;
      const z = 0.35 + ease(Math.min(1, u * 2.4)) * 1.25;
      x.save();
      x.globalAlpha = Math.min(1, (1 - u) * 2);
      x.translate(q.x, y);
      x.rotate(calm ? 0 : q.x + u * 0.5);
      x.scale(z, z);
      x.drawImage(MEMEART.blast(), -90, -90, 180, 180);
      x.restore();
    }
    if (w.fx.uni && b.alive) {
      const y = at(b.y) - 13;
      x.save();
      x.translate(b.x, y);
      x.rotate(0.35 * b.face);
      x.drawImage(MEMEART.horn(), -9, -48, 18, 34);
      x.restore();
      const n = w.fx.uni / 600,
        c = 140,
        X = (W - c) / 2,
        Y = headH + 15 + (w.boss ? 40 : 0) + (w.mega ? 36 : 0);
      bar(X, Y, c, 28, '#1a1430');
      say(x, retro(), 'Unicorn', W / 2, Y + 13, 15, 800, '#ffb3f4', { al: 'center' });
      x.fillStyle = '#ffb3f4';
      x.fillRect(X + 14, Y + 22.5, (c - 28) * n, 3);
    }
    if (w.on.mute) {
      const M = MEMEART.ice();
      for (const f of w.foes) {
        const y = at(f.y);
        if (y > -30 && y < VH + 30) x.drawImage(M, f.x - 24, y - 24, 48, 48);
      }
      for (const s of w.shots)
        if (!s.mine) {
          const y = at(s.y);
          if (y > -30 && y < VH + 30) x.drawImage(M, s.x - 20, y - 18, 40, 34);
        }
      const L = at(w.line);
      x.fillStyle = 'rgba(175,232,255,.42)';
      x.fillRect(0, L, W, VH - L);
      x.fillStyle = '#eafaff';
      for (let a = 0; a < W; a += 26)
        poly(x, '#eafaff', a, L - 2, a + 26, L - 2, a + 13, L + 14 + ((a * 7) % 13));
    }
    if (w.del !== undefined && w.tick - w.del < 170) {
      const u = (w.tick - w.del) / 170,
        r = Math.min(1, u * 7, (1 - u) * 7);
      x.drawImage(MEMEART.bin(), W - 88, VH - 90 * r, 76, 84);
    }
    for (const q of w.posts) if (q.trash && w.tick - q.trash < 62) drawTrash(w, q, at);
    for (const g of w.gifts)
      if (g.fuse) {
        const y = at(g.y);
        if (y < headH + 40 && w.mega) {
          const X = Math.max(30, Math.min(W - 30, g.x)),
            z = calm ? 1 : 1 + 0.12 * Math.sin(clock * 12);
          x.fillStyle = '#fff';
          poly(x, '#fff', X - 9, headH + 50, X + 9, headH + 50, X, headH + 38);
          x.save();
          x.translate(X, headH + 74);
          x.scale(z, z);
          x.drawImage(megaFace(g.kind), -22, -22, 44, 44);
          x.restore();
          tag('Fuse!', X, headH + 108, 15, '#fff');
        } else if (w.mega) tag('Fuse!', g.x, y - 46, 17, '#fff');
      }
  }
  /* ---------- Outside, drawn: everything is painted once and then only moved. ---------- */
  let outCam = 0,
    outOf = null;
  const outY = (m, y) => VH - 150 - (y - outCam);
  const OUTLOOK = {
    sky: () =>
      (art['osky' + VH] ??= sheet(W, VH, (g) => {
        g.fillStyle = vert(g, 0, VH, '#3fa9f0', '#9bdcff', '#fff3cf');
        g.fillRect(0, 0, W, VH);
        const f = g.createRadialGradient(W * 0.8, 150, 10, W * 0.8, 150, 190);
        f.addColorStop(0, 'rgba(255,246,190,1)');
        f.addColorStop(0.22, 'rgba(255,232,130,.95)');
        f.addColorStop(0.26, 'rgba(255,240,170,.4)');
        f.addColorStop(1, 'rgba(255,240,170,0)');
        g.fillStyle = f;
        g.fillRect(0, 0, W, VH);
      })),
    hills: () =>
      (art.ohills ??= sheet(W + 40, 330, (g) => {
        for (const [c, d, h, k, o] of [
          ['#8fd6a0', '#6cc081', 60, 62, 0],
          ['#6cc965', '#4aa94c', 130, 46, 2],
          ['#4fb548', '#358f38', 205, 36, 4],
        ]) {
          g.fillStyle = vert(g, h - 30, 330, c, d);
          g.beginPath();
          g.moveTo(0, 330);
          for (let a = 0; a <= W + 40; a += 10) g.lineTo(a, h + Math.sin(a / k + o) * 26);
          g.lineTo(W + 40, 330);
          g.fill();
        }
        for (let i = 0; i < W / 34; i++) {
          const a = (i * 83 + 20) % (W + 30),
            y = 175 + ((i * 37) % 46),
            q = 0.7 + (i % 3) * 0.2;
          g.fillStyle = '#6b4a2a';
          g.fillRect(a - 2, y, 4, 20);
          g.fillStyle = ['#2f8f4a', '#3da355', '#e8923a'][i % 3];
          dot(g, a, y - 6 * q, 15 * q);
          dot(g, a - 9 * q, y + 3, 10 * q);
          dot(g, a + 9 * q, y + 3, 10 * q);
        }
      })),
    ground: () =>
      (art.oground ??= sheet(W, 260, (g) => {
        g.fillStyle = vert(g, 20, 260, '#7ed64a', '#3f9e2c', '#2c7a24');
        g.fillRect(0, 22, W, 240);
        const r = rng(5);
        for (let a = -4; a < W + 6; a += 6) {
          const h = 9 + r() * 14,
            q = (r() - 0.5) * 8;
          poly(g, ['#8fe657', '#6cc93f', '#a6f06a'][(r() * 3) | 0], a, 28, a + 3 + q, 24 - h, a + 7, 28);
        }
        for (let i = 0; i < W / 11; i++) {
          const a = r() * W,
            y = 44 + r() * 190,
            q = 0.7 + y / 300;
          g.fillStyle = ['#ff7ab8', '#fff', '#ffd34d', '#b48bff', '#ff8a5a'][i % 5];
          for (let k = 0; k < 5; k++)
            dot(g, a + Math.cos((k * TAU) / 5) * 4 * q, y + Math.sin((k * TAU) / 5) * 4 * q, 2.9 * q);
          g.fillStyle = '#ffb52e';
          dot(g, a, y, 2.4 * q);
        }
      })),
    cloud: () =>
      (art.ocloud ??= sheet(130, 66, (g) => {
        for (const [c, d] of [
          ['rgba(120,170,215,.55)', 5],
          ['#fff', 0],
        ]) {
          g.fillStyle = c;
          for (const [a, b, r] of [
            [28, 38, 18],
            [52, 28, 24],
            [80, 30, 22],
            [102, 40, 17],
          ])
            dot(g, a, b + d, r);
          box(g, 12, 36 + d, 106, 20, 10);
        }
        g.fillStyle = '#ffb3c8';
        dot(g, 48, 42, 3.6);
        dot(g, 82, 42, 3.6);
        g.fillStyle = '#4a5a78';
        dot(g, 56, 36, 2.4);
        dot(g, 74, 36, 2.4);
        g.strokeStyle = '#4a5a78';
        g.lineWidth = 1.8;
        g.beginPath();
        g.arc(65, 38, 4, 0.2, Math.PI - 0.2);
        g.stroke();
      })),
    shroom: (c) =>
      (art['oshroom' + c] ??= sheet(124, 84, (g) => {
        const p = [
          ['#ff6a6a', '#c9243f'],
          ['#ffa53d', '#d8621a'],
          ['#a583ff', '#6236cf'],
          ['#4fc3f0', '#1d79c0'],
        ][c];
        g.translate(62, 8);
        g.fillStyle = vert(g, 34, 76, '#fff3dc', '#e2c79d');
        g.beginPath();
        g.moveTo(-13, 30);
        g.quadraticCurveTo(-10, 56, -19, 76);
        g.lineTo(19, 76);
        g.quadraticCurveTo(10, 56, 13, 30);
        g.fill();
        g.fillStyle = '#f6dcb4';
        g.beginPath();
        g.ellipse(0, 36, 48, 9, 0, 0, TAU);
        g.fill();
        g.fillStyle = vert(g, 0, 40, p[0], p[1]);
        g.beginPath();
        g.moveTo(-58, 34);
        g.bezierCurveTo(-54, -12, 54, -12, 58, 34);
        g.quadraticCurveTo(0, 46, -58, 34);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.92)';
        for (const [a, b, r] of [
          [-32, 18, 7],
          [-6, 9, 9],
          [24, 15, 8],
          [44, 28, 5],
          [-48, 30, 4.5],
          [8, 29, 5],
        ]) {
          g.beginPath();
          g.ellipse(a, b, r, r * 0.72, 0, 0, TAU);
          g.fill();
        }
        g.fillStyle = 'rgba(255,255,255,.35)';
        g.beginPath();
        g.ellipse(-22, 5, 20, 4, -0.22, 0, TAU);
        g.fill();
        g.fillStyle = '#3a2a20';
        dot(g, -5.5, 50, 2);
        dot(g, 5.5, 50, 2);
        g.strokeStyle = '#3a2a20';
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(0, 52, 3.6, 0.2, Math.PI - 0.2);
        g.stroke();
      })),
    bloom: (c) =>
      (art['obloom' + c] ??= sheet(124, 92, (g) => {
        const p = [
          ['#ff9ccf', '#e0468f'],
          ['#ffe36b', '#f0a21c'],
          ['#fff', '#cfd9ff'],
          ['#c7a6ff', '#8450e0'],
        ][c];
        g.translate(62, 46);
        for (const [s, q] of [
          [1.0, 1],
          [0.72, 0],
        ]) {
          g.fillStyle = p[q];
          for (let k = 0; k < 11; k++) {
            const u = (k * TAU) / 11 + q * 0.28;
            g.save();
            g.translate(Math.cos(u) * 34 * s, Math.sin(u) * 15 * s);
            g.rotate(Math.atan2(Math.sin(u) * 15, Math.cos(u) * 34));
            g.beginPath();
            g.ellipse(6, 0, 20 * s, 9.5 * s, 0, 0, TAU);
            g.fill();
            g.restore();
          }
        }
        g.fillStyle = '#b8651b';
        g.beginPath();
        g.ellipse(0, 1, 23, 11, 0, 0, TAU);
        g.fill();
        g.fillStyle = '#ffc93d';
        g.beginPath();
        g.ellipse(0, -2, 23, 10.5, 0, 0, TAU);
        g.fill();
        g.fillStyle = '#6b3d12';
        dot(g, -7, -2, 2.3);
        dot(g, 7, -2, 2.3);
        g.strokeStyle = '#6b3d12';
        g.lineWidth = 1.8;
        g.beginPath();
        g.arc(0, -1, 4.5, 0.2, Math.PI - 0.2);
        g.stroke();
      })),
    sign: (t) =>
      (art['osign' + t] ??= sheet(156, 64, (g) => {
        g.translate(4, 3);
        g.fillStyle = '#8a5a2e';
        box(g, 0, 3, 148, 56, 9);
        g.fillStyle = vert(g, 0, 54, '#c98d50', '#a86d36');
        box(g, 0, 0, 148, 56, 9);
        g.fillStyle = '#fffdf3';
        box(g, 6, 6, 136, 44, 6);
        g.fillStyle = '#ffd34d';
        dot(g, 20, 18, 8);
        g.fillStyle = '#5a3a12';
        dot(g, 17, 17, 1.3);
        dot(g, 23, 17, 1.3);
        g.strokeStyle = '#5a3a12';
        g.lineWidth = 1.3;
        g.beginPath();
        g.arc(20, 18.5, 3.6, 0.3, Math.PI - 0.3);
        g.stroke();
        say(g, false, ['Actual Person', 'Somebody Nice', 'Your Neighbour'][t % 3], 32, 13, 9, 800, '#1d2430');
        g.font = fontOf(false, 600, 9.6);
        let l = [''];
        for (const q of HOME[t].split(' ')) {
          const j = (l.at(-1) + ' ' + q).trim();
          if (l.at(-1) && g.measureText(j).width > 104) l.push(q);
          else l[l.length - 1] = j;
        }
        l.forEach((q, i) => say(g, false, q, 32, 25.5 + i * 11.5, 9.6, 600, '#38445a', { room: 106 }));
      })),
    balloon: (c) =>
      (art['oball' + c] ??= sheet(44, 96, (g) => {
        g.strokeStyle = '#5b6b86';
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(22, 48);
        g.quadraticCurveTo(17, 70, 22, 96);
        g.stroke();
        const p = [
          ['#ff8a8a', '#d62f4c'],
          ['#ffd36a', '#e8891e'],
          ['#9be27a', '#3f9e3a'],
          ['#8ac8ff', '#2f74d6'],
        ][c];
        g.fillStyle = vert(g, 2, 48, p[0], p[1]);
        g.beginPath();
        g.ellipse(22, 24, 18, 22, 0, 0, TAU);
        g.fill();
        poly(g, p[1], 18, 50, 26, 50, 22, 44);
        g.fillStyle = 'rgba(255,255,255,.5)';
        g.beginPath();
        g.ellipse(15, 15, 4, 8, 0.4, 0, TAU);
        g.fill();
      })),
    fly: (c) =>
      (art['ofly' + c] ??= sheet(24, 34, (g) => {
        g.translate(1, 17);
        const p = [
          ['#ff9d2e', '#7a2c0a'],
          ['#8f6bff', '#2b1670'],
          ['#ff6fa8', '#8a1546'],
          ['#46c8f5', '#0f4f86'],
        ][c];
        g.fillStyle = p[1];
        g.beginPath();
        g.ellipse(10, -6, 11, 9, -0.5, 0, TAU);
        g.fill();
        g.beginPath();
        g.ellipse(8, 7, 8, 7, 0.5, 0, TAU);
        g.fill();
        g.fillStyle = p[0];
        g.beginPath();
        g.ellipse(9.5, -6, 8.5, 6.5, -0.5, 0, TAU);
        g.fill();
        g.beginPath();
        g.ellipse(7.5, 7, 5.5, 4.5, 0.5, 0, TAU);
        g.fill();
        g.fillStyle = '#fff';
        dot(g, 15, -9, 1.5);
        dot(g, 11, 9, 1.2);
      })),
    snack: (c) =>
      (art['osnack' + c] ??= sheet(46, 46, (g) => {
        g.fillStyle = 'rgba(255,255,255,.75)';
        dot(g, 23, 23, 22);
        g.translate(23, 23);
        [
          () => {
            g.rotate(-0.25);
            g.fillStyle = '#2f9440';
            g.beginPath();
            g.arc(0, -7, 19, 0.12, Math.PI - 0.12);
            g.fill();
            g.fillStyle = '#d8f5c0';
            g.beginPath();
            g.arc(0, -7, 16, 0.1, Math.PI - 0.1);
            g.fill();
            g.fillStyle = '#ff4d5e';
            g.beginPath();
            g.arc(0, -7, 14, 0.05, Math.PI - 0.05);
            g.fill();
            g.fillStyle = '#3a1420';
            for (const [a, b] of [
              [-7, -2],
              [0, -1],
              [7, -2],
              [-3, 3],
              [4, 3],
            ]) {
              g.beginPath();
              g.ellipse(a, b, 1.1, 1.9, 0, 0, TAU);
              g.fill();
            }
          },
          () => {
            g.rotate(-0.1);
            g.fillStyle = '#d99a4e';
            box(g, -16, 3, 32, 9, 4);
            g.fillStyle = '#ff5a4d';
            g.fillRect(-15, 0, 30, 4);
            g.fillStyle = '#ffd34d';
            poly(g, '#ffd34d', -16, -2, 16, -2, 8, 5, 2, -1, -6, 4);
            g.fillStyle = '#6cc93f';
            for (let i = -14; i < 15; i += 5) dot(g, i, -2, 3.2);
            g.fillStyle = '#eab36a';
            g.beginPath();
            g.moveTo(-16, -4);
            g.bezierCurveTo(-15, -17, 15, -17, 16, -4);
            g.fill();
            g.fillStyle = '#fff1cf';
            for (const [a, b] of [
              [-7, -9],
              [0, -11],
              [7, -9],
            ]) {
              g.beginPath();
              g.ellipse(a, b, 1.9, 1.1, 0, 0, TAU);
              g.fill();
            }
          },
          () => {
            g.fillStyle = '#ffe66b';
            g.beginPath();
            g.moveTo(-9, -8);
            g.lineTo(9, -8);
            g.lineTo(7, 15);
            g.lineTo(-7, 15);
            g.fill();
            g.strokeStyle = '#dff4ff';
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(-11, -13);
            g.lineTo(-8, 16);
            g.lineTo(8, 16);
            g.lineTo(11, -13);
            g.stroke();
            g.strokeStyle = '#ff5a70';
            g.lineWidth = 2.6;
            g.beginPath();
            g.moveTo(2, 10);
            g.lineTo(8, -18);
            g.stroke();
            g.fillStyle = '#ffc21a';
            dot(g, -9, -10, 6.5);
            g.fillStyle = '#fff3a8';
            dot(g, -9, -10, 4.5);
          },
        ][c]();
      })),
    basket: (k) =>
      (art['obasket' + k] ??= sheet(64, 64, (g) => {
        const f = g.createRadialGradient(32, 32, 8, 32, 32, 32);
        f.addColorStop(0, 'rgba(255,240,150,.95)');
        f.addColorStop(1, 'rgba(255,240,150,0)');
        g.fillStyle = f;
        g.fillRect(0, 0, 64, 64);
        g.drawImage(icon(k), 16, 2, 32, 32);
        g.strokeStyle = '#8a5526';
        g.lineWidth = 3.6;
        g.beginPath();
        g.arc(32, 36, 17, Math.PI, TAU);
        g.stroke();
        g.fillStyle = vert(g, 34, 58, '#d99a55', '#9a6029');
        g.beginPath();
        g.moveTo(11, 34);
        g.lineTo(53, 34);
        g.lineTo(47, 57);
        g.lineTo(17, 57);
        g.fill();
        g.strokeStyle = 'rgba(90,50,15,.5)';
        g.lineWidth = 1.5;
        for (let i = 17; i < 50; i += 7) {
          g.beginPath();
          g.moveTo(i, 36);
          g.lineTo(i + 1, 56);
          g.stroke();
        }
        g.beginPath();
        g.moveTo(14, 45);
        g.lineTo(50, 45);
        g.stroke();
        for (let i = 0; i < 6; i++) {
          g.fillStyle = i % 2 ? '#fff' : '#ff4d5e';
          g.fillRect(11 + i * 7, 32, 7, 6);
        }
      })),
    dog: (n) =>
      (art['odog' + n] ??= sheet(84, 64, (g) => {
        g.translate(38, 34);
        const u = (n / 6) * TAU,
          leg = (a, p, c) => {
            const q = Math.sin(u + p) * 8;
            g.strokeStyle = c;
            g.lineWidth = 6.5;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(a, 8);
            g.lineTo(a + q, 21);
            g.stroke();
          };
        leg(-14, 0, '#c9762a');
        leg(14, 2.5, '#c9762a');
        g.strokeStyle = '#fff3e0';
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(-23, 0);
        g.quadraticCurveTo(-34, -6, -31 + Math.sin(u * 2) * 4, -16);
        g.stroke();
        g.fillStyle = vert(g, -14, 16, '#f5a94e', '#d97f2c');
        g.beginPath();
        g.ellipse(-2, 2, 25, 13, -0.06, 0, TAU);
        g.fill();
        g.fillStyle = '#fff3e0';
        g.beginPath();
        g.ellipse(6, 8, 16, 7, 0, 0, TAU);
        g.fill();
        leg(-9, Math.PI, '#f0993c');
        leg(18, 5.3, '#f0993c');
        g.fillStyle = '#d62f4c';
        g.save();
        g.translate(17, -5);
        g.rotate(0.5);
        box(g, -9, -3, 19, 6, 3);
        g.restore();
        g.fillStyle = '#ffd34d';
        dot(g, 17, 2, 3);
        g.fillStyle = '#f5a94e';
        dot(g, 25, -14, 13);
        g.fillStyle = '#fff3e0';
        g.beginPath();
        g.ellipse(34, -10, 9, 6.5, 0.1, 0, TAU);
        g.fill();
        g.fillStyle = '#b8621f';
        for (const [a, r] of [
          [17, -0.5],
          [27, 0.1],
        ]) {
          g.save();
          g.translate(a, -24);
          g.rotate(r + Math.sin(u) * 0.12);
          g.beginPath();
          g.ellipse(0, 0, 5, 9, 0, 0, TAU);
          g.fill();
          g.restore();
        }
        g.fillStyle = '#ff7a9a';
        g.beginPath();
        g.ellipse(34, -2, 3.4, 6, 0.1, 0, TAU);
        g.fill();
        g.fillStyle = '#2b1a14';
        g.beginPath();
        g.ellipse(41, -12.5, 3.2, 2.6, 0, 0, TAU);
        g.fill();
        dot(g, 28, -16, 2.3);
        g.fillStyle = '#fff';
        dot(g, 28.8, -16.8, 0.8);
        g.strokeStyle = '#2b1a14';
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(35, -9, 4.5, 0.2, Math.PI - 0.5);
        g.stroke();
      })),
    lord: (q) =>
      (art['olord' + q + ooze()[0]] ??= sheet(170, 190, (g) => {
        const o = ooze();
        g.translate(85, 14);
        g.fillStyle = vert(g, 0, 170, o[1], o[2]);
        g.beginPath();
        g.moveTo(-72, 180);
        g.bezierCurveTo(-84, 40, -52, 6, 0, 6);
        g.bezierCurveTo(52, 6, 84, 40, 72, 180);
        g.fill();
        g.fillStyle = o[0];
        g.beginPath();
        g.moveTo(-60, 42);
        g.bezierCurveTo(-44, -6, 44, -6, 60, 42);
        for (const [a, b] of [
          [46, 30],
          [36, 54],
          [22, 28],
          [8, 40],
          [-8, 26],
          [-24, 50],
          [-38, 28],
          [-50, 46],
        ])
          g.quadraticCurveTo(a + 7, b, a, b);
        g.fill();
        for (const [a, b, r] of [
          [-31, 64, 17],
          [27, 60, 20],
          [-2, 44, 10],
        ]) {
          g.fillStyle = '#fff';
          dot(g, a, b, r);
          if (q === 1) {
            g.fillStyle = o[2];
            g.beginPath();
            g.arc(a, b, r + 1, 0, TAU);
            g.fill();
            g.strokeStyle = '#1a0a2c';
            g.lineWidth = 3.5;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(a - r * 0.6, b - r * 0.35);
            g.lineTo(a + r * 0.4, b);
            g.lineTo(a - r * 0.6, b + r * 0.35);
            g.stroke();
          } else {
            g.strokeStyle = '#ff5a6e';
            g.lineWidth = 1.2;
            for (let k = 0; k < 5; k++) {
              g.beginPath();
              g.moveTo(a + Math.cos(k * 1.3) * r * 0.95, b + Math.sin(k * 1.3) * r * 0.95);
              g.lineTo(a + Math.cos(k * 1.3 + 0.2) * r * 0.6, b + Math.sin(k * 1.3 + 0.2) * r * 0.6);
              g.stroke();
            }
            g.fillStyle = '#1a0a2c';
            dot(g, a - r * 0.28, b + r * 0.1, r * 0.42);
            g.fillStyle = '#fff';
            dot(g, a - r * 0.4, b - r * 0.05, r * 0.14);
          }
        }
        g.fillStyle = '#ff4d5e';
        g.beginPath();
        g.ellipse(-4, 84, 13, 10, 0, 0, TAU);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.6)';
        dot(g, -8, 80, 3);
        g.fillStyle = '#b6ff8a';
        g.beginPath();
        g.ellipse(-8, 97, 3.5, q ? 4 : 8, 0, 0, TAU);
        g.fill();
        g.fillStyle = '#1a0520';
        g.beginPath();
        if (q === 1) g.ellipse(-4, 122, 27, 21, 0, 0, TAU);
        else g.ellipse(-4, 118, 20, 6, 0, 0, TAU);
        g.fill();
        g.fillStyle = '#fff';
        if (q === 1)
          for (let i = -22; i < 16; i += 9)
            poly(g, '#fff', i, 104 + Math.abs(i + 4) * 0.25, i + 8, 104 + Math.abs(i + 8) * 0.25, i + 4, 113);
        else {
          g.save();
          g.translate(38, 108);
          g.rotate(0.2);
          g.fillStyle = '#fff';
          box(g, -14, -12, 30, 26, 4);
          g.fillStyle = '#dfe8f2';
          box(g, -8, -6, 18, 3, 1.5);
          box(g, -8, 1, 14, 3, 1.5);
          g.restore();
        }
      })),
    tear: (q) =>
      (art['otear' + q + VH] ??= sheet(W / 2 + 34, VH, (g) => {
        const w = W / 2 + 34;
        g.save();
        g.beginPath();
        const r = rng(3);
        g.moveTo(q ? w : 0, 0);
        const e = [];
        for (let y = 0; y <= VH + 16; y += 16) e.push([W / 2 - 6 + r() * 22, y]);
        const px = (v) => (q ? w - v : v);
        for (const [a, y] of e) g.lineTo(px(a + 9), y);
        g.lineTo(q ? w : 0, VH);
        g.closePath();
        g.fillStyle = '#f4f1e6';
        g.fill();
        g.beginPath();
        g.moveTo(q ? w : 0, 0);
        for (const [a, y] of e) g.lineTo(px(a), y);
        g.lineTo(q ? w : 0, VH);
        g.closePath();
        g.clip();
        g.fillStyle = '#0b0c12';
        g.fillRect(0, 0, w, VH);
        for (let y = 30, i = q; y < VH; y += 92, i++) {
          const a = q ? 26 : 12;
          g.fillStyle = '#fff';
          box(g, a + (i % 2) * 14, y, W / 2 - 36, 64, 10);
          g.fillStyle = ['#7cc4ff', '#ff5a70', '#ffd34d'][i % 3];
          dot(g, a + (i % 2) * 14 + 18, y + 18, 9);
          g.fillStyle = '#cfd9de';
          box(g, a + (i % 2) * 14 + 34, y + 12, 70, 8, 4);
          box(g, a + (i % 2) * 14 + 34, y + 28, W / 2 - 90, 7, 3);
          box(g, a + (i % 2) * 14 + 34, y + 42, W / 2 - 120, 7, 3);
        }
        g.restore();
      })),
    phone: () =>
      (art.ophone ??= sheet(74, 120, (g) => {
        g.fillStyle = '#0a0b12';
        box(g, 4, 2, 66, 116, 14);
        g.fillStyle = vert(g, 8, 112, '#2a1d5c', '#120c2c');
        box(g, 8, 7, 58, 106, 10);
        for (let i = 0; i < 3; i++) {
          g.fillStyle = 'rgba(255,255,255,.92)';
          box(g, 12, 40 + i * 22, 50, 17, 5);
          g.fillStyle = ['#ff5a70', '#1d9bf0', '#3ee08f'][i];
          dot(g, 21, 48.5 + i * 22, 5);
          g.fillStyle = '#9aa7b5';
          box(g, 30, 45 + i * 22, 26, 3, 1.5);
          box(g, 30, 51 + i * 22, 18, 3, 1.5);
        }
        g.fillStyle = '#ff3b5c';
        box(g, 18, 14, 38, 20, 10);
        say(g, false, '99+', 37, 24.5, 12, 800, '#fff', { al: 'center' });
      })),
  };
  const outChores = () => [
    () => OUTLOOK.sky(),
    () => OUTLOOK.hills(),
    () => OUTLOOK.ground(),
    () => OUTLOOK.cloud(),
    () => OUTLOOK.lord(0),
    () => OUTLOOK.lord(1),
    () => OUTLOOK.tear(0),
    () => OUTLOOK.tear(1),
    () => OUTLOOK.phone(),
    ...[0, 1, 2, 3].flatMap((c) => [
      () => OUTLOOK.shroom(c),
      () => OUTLOOK.bloom(c),
      () => OUTLOOK.balloon(c),
      () => OUTLOOK.fly(c),
    ]),
    ...[0, 1, 2].map((c) => () => OUTLOOK.snack(c)),
    ...BAG.map((k) => () => OUTLOOK.basket(k)),
    ...[0, 1, 2, 3, 4, 5].map((n) => () => OUTLOOK.dog(n)),
    ...HOME.map((_, i) => () => OUTLOOK.sign(i)),
  ];
  function meadow(w, b, dt) {
    const m = w.mega,
      calm = save.set.calm,
      t = calm ? 0 : clock,
      age = (w.tick - m.from) / 120,
      left = (m.end - w.tick) / 120,
      me = b.y - m.y,
      O = OUTLOOK;
    if (outOf !== m) {
      outOf = m;
      outCam = 0;
    }
    outCam += (Math.max(0, me - VH * 0.36) - outCam) * (1 - Math.exp(-dt * (b.vy < 0 ? 9 : 6)));
    const Y = (y) => outY(m, y);
    x.drawImage(O.sky(), 0, 0, W, VH);
    for (let i = 0; i < 5; i++) {
      const y = ((i * 211 + outCam * 0.22) % (VH + 160)) - 80,
        X = ((i * 137 + t * (6 + i * 2)) % (W + 220)) - 140,
        q = 0.6 + (i % 3) * 0.25;
      x.globalAlpha = 0.55;
      x.drawImage(O.cloud(), X, y, 130 * q, 66 * q);
      x.globalAlpha = 1;
    }
    {
      const y = VH - 150 - 215 + outCam * 0.4;
      if (y < VH) x.drawImage(O.hills(), -20, y, W + 40, 330);
    }
    /* stems behind, then what grows on them */
    const seen = m.pads.filter((p) => {
      const y = Y(p.y);
      return y > -90 && y < VH + 110;
    });
    const g0 = Y(0);
    x.lineCap = 'round';
    for (const p of seen)
      if (!p.fly || p.k === 'bloom') {
        const y = Y(p.y),
          e = Math.min(VH + 20, g0 + 30);
        x.strokeStyle = p.k === 'shroom' ? '#e2c79d' : p.k === 'sign' ? '#8a5a2e' : '#3f9e3a';
        x.lineWidth = p.k === 'shroom' ? 20 : p.k === 'sign' ? 9 : 8;
        x.beginPath();
        x.moveTo(p.x, y + (p.k === 'shroom' ? 66 : 28));
        x.lineTo(p.x, Math.max(y + 30, e));
        x.stroke();
      }
    if (g0 < VH + 30) x.drawImage(O.ground(), 0, g0 - 24, W, 260);
    for (const p of seen) {
      const y = Y(p.y),
        u = (w.tick - p.at) / 120,
        k = u < 0.6 && !calm ? Math.sin(u * 26) * Math.exp(-u * 6) * 0.32 : 0,
        bob = p.fly && p.k !== 'bloom' ? Math.sin(t * 1.6 + p.x) * 3 : 0;
      x.save();
      x.translate(p.x, y + bob);
      x.scale(1 + k * 0.5, 1 - k);
      if (p.k === 'sign') {
        if (p.fly) {
          x.drawImage(O.balloon(p.c), -66, -92, 44, 96);
          x.drawImage(O.balloon((p.c + 1) % 4), 22, -92, 44, 96);
        }
        x.drawImage(O.sign(p.t), -78, -3, 156, 64);
      } else if (p.k === 'cloud') x.drawImage(O.cloud(), -65, -12, 130, 66);
      else if (p.k === 'bloom') x.drawImage(O.bloom(p.c), -62, -38, 124, 92);
      else x.drawImage(O.shroom(p.c), -62, -8, 124, 84);
      x.restore();
    }
    /* the dog */
    const D = m.dog;
    if (g0 < VH + 60) {
      const pet = (w.tick - D.pet) / 120,
        j = pet < 0.8 && !calm ? Math.abs(Math.sin(pet * 12)) * 16 : 0,
        run = Math.abs(D.vx) > 30 && !calm ? ((clock * 14) | 0) % 6 : 0;
      x.save();
      x.translate(D.x, g0 - 20 - j);
      x.scale(D.face, 1);
      x.drawImage(O.dog(run), -38, -34, 84, 64);
      x.restore();
      if (pet < 1.2) {
        x.globalAlpha = 1 - pet / 1.2;
        for (let i = 0; i < 3; i++) gift('like', D.x - 22 + i * 22, g0 - 54 - pet * 50 - (i % 2) * 12);
        x.globalAlpha = 1;
      } else if (age < 4 && age > 1.2) tag('Land by the dog!', D.x, g0 - 66, 14, '#ffd34d');
    }
    for (const q of m.things) {
      const y = Y(q.y);
      if (y < -40 || y > VH + 40) continue;
      if (q.basket) x.drawImage(O.basket(q.k), q.x - 32, y - 34 + Math.sin(t * 4 + q.x) * 3, 64, 64);
      else if (q.k === 'coin') coin(x, q.x, y, t + q.x * 0.01);
      else if (q.k === 'snack')
        x.drawImage(O.snack(q.c), q.x - 23, y - 23 + Math.sin(t * 3 + q.x) * 3, 46, 46);
      else {
        const k = calm ? 0.8 : 0.25 + 0.75 * Math.abs(Math.sin(t * 9 + q.x)),
          a = O.fly(q.c),
          X = q.x + Math.sin(t * 1.7 + q.y) * 7,
          u = y + Math.sin(t * 2.6 + q.x) * 5;
        x.save();
        x.translate(X, u);
        x.scale(k, 1);
        x.drawImage(a, -1, -17, 24, 34);
        x.scale(-1, 1);
        x.drawImage(a, -1, -17, 24, 34);
        x.restore();
        x.fillStyle = '#2b1d16';
        box(x, X - 1.4, u - 8, 2.8, 16, 1.4);
      }
    }
    /* him, at the edge, less of him with every sneeze */
    {
      const u = m.sneeze ? (w.tick - m.sneeze) / 120 : 9,
        next = [250, 560, 870][m.snot],
        pre = next ? Math.max(0, 1 - (next / 120 - age) / 0.7) : 0,
        q = [1, 0.8, 0.62, 0.46][m.snot] * (u < 0.35 ? 1 + (0.35 - u) * 0.5 : 1),
        h = 190 * q,
        rise = Math.min(1, age * 1.6),
        sh = pre > 0 && !calm ? Math.sin(clock * 60) * pre * 2.5 : 0;
      x.save();
      x.translate(W - 44 * q + sh, VH - 14 * q + h * (1 - rise) - pre * 8);
      x.rotate(u < 0.35 ? -0.22 : pre * 0.14);
      x.drawImage(O.lord(u < 0.45 ? 1 : 0), -85 * q, -h + 26 * q, 170 * q, h);
      x.restore();
      if (u < 0.9) tag('ACHOO!', W - 92, VH - 190 * q - 16, u < 0.12 ? 20 + u * 60 : 27, '#b6ff8a');
      else if (pre > 0.1) tag('Ah... ah...', W - 84, VH - 190 * q - 10, 16, '#fff');
      else if (age > 0.9 && age < 1.9) tag('Is that... pollen?', W - 96, VH - 200, 15, '#fff');
    }
    crab(w, b, Y(me));
    /* what goes back with you */
    m.bag.forEach((k, i) => {
      const X = W / 2 - (m.bag.length - 1) * 17 + i * 34;
      x.fillStyle = 'rgba(20,12,44,.55)';
      dot(x, X, headH + 66, 16);
      x.drawImage(icon(k), X - 13, headH + 53, 26, 26);
    });
    if (left < 1.45) {
      const u = 1.45 - left,
        s = calm ? 0 : Math.sin(clock * 70) * 4 * (u % 0.7 < 0.45 ? 1 : 0),
        z = 1 + u * 0.35;
      x.save();
      x.translate(W / 2 + s, VH * 0.5);
      x.rotate(s * 0.02);
      x.scale(z, z);
      x.drawImage(O.phone(), -37, -60, 74, 120);
      x.restore();
      tag('Bzzz. You are needed online.', W / 2, VH * 0.5 + 100 + u * 20, 18, '#fff');
    }
    /* the feed tears open, and closes again */
    const open = calm ? 1 : Math.min(ease(Math.min(1, age / 0.55)), left < 0.22 ? left / 0.22 : 1);
    if (open < 1) {
      const d = (W / 2 + 40) * open;
      x.drawImage(O.tear(0), -d, 0, W / 2 + 34, VH);
      x.drawImage(O.tear(1), W / 2 - 34 + d, 0, W / 2 + 34, VH);
    }
  }
  const BRAG = ['trust me', 'I got this', 'refactoring...', 'almost done', 'tests? lol', 'shipping it'];
  let keyBoxes = [];
  const USES = {
    Q: ['Q', 'Super', '', '#ffd34d', '#8a4a0c'],
    S: ['S', 'Spend', '1 month = 1 launch', '#3ee08f', '#14572f'],
    B: ['B', 'Bookmark', 'Save this post', '#7cc4ff', '#1b4a7d'],
  };
  function keyFace(g, X, Y, wd, k, name, sub, c, dark, on) {
    const px = retro(),
      keys = !thumbs(),
      h = 46,
      l = keys ? 46 : 0,
      m = X + l + (wd - l) / 2 - (keys ? 4 : 0);
    g.fillStyle = dark;
    box(g, X, Y + (on ? 5 : 2), wd, h, px ? 0 : 23);
    g.globalAlpha = on ? 1 : 0.75;
    g.fillStyle = c;
    box(g, X, Y, wd, h, px ? 0 : 23);
    g.globalAlpha = 1;
    if (keys) {
      g.fillStyle = 'rgba(0,0,0,.35)';
      box(g, X + 11, Y + 9, 30, 31, px ? 0 : 7);
      g.fillStyle = '#fff';
      box(g, X + 11, Y + 7, 30, 29, px ? 0 : 7);
      say(g, px, k, X + 26, Y + 22, 18, 800, INK, { al: 'center' });
    }
    say(g, px, name, m, Y + 17, 16.5, 800, '#0a1a2a', { al: 'center', room: wd - l - 14 });
    say(g, px, sub, m, Y + 33.5, 11, 700, '#12304a', { al: 'center', room: wd - l - 14 });
  }
  const keyPic = (wd, k, ...a) =>
    note('k' + k + wd + !!a[4] + thumbs() + S, () => sheet(wd, 52, (g) => keyFace(g, 0, 0, wd, k, ...a)));
  /* The super is a round dial in the middle: it fills up as you climb, and one tap uses it. What is left and right of it is always
   free for the thumbs that steer. A bookmark or a Seed Round gets a smaller button beside it. */
  const dialPic = (d, on) =>
    (art['dial' + d.id + on] ??= sheet(80, 80, (g) => {
      g.fillStyle = '#120a28';
      dot(g, 40, 42, 37);
      g.fillStyle = vert(g, 4, 76, '#ffe9a0', '#d99a1f', '#8a4a0c');
      dot(g, 40, 40, 36);
      g.fillStyle = '#1a1040';
      dot(g, 40, 40, 32.5);
      g.save();
      g.beginPath();
      g.arc(40, 40, 25, 0, TAU);
      g.clip();
      g.fillStyle = on ? vert(g, 15, 65, '#ff9a4d', '#c21f45') : '#33277a';
      g.fillRect(0, 0, 80, 80);
      g.globalAlpha = on ? 1 : 0.6;
      g.translate(40, 48);
      g.scale(1.02, 1.02);
      bird(g, d, 0, 0, 0, 0.05);
      g.restore();
    }));
  const keyCap = (k) =>
    note('cap' + k + S, () =>
      sheet(26, 28, (g) => {
        g.fillStyle = 'rgba(0,0,0,.45)';
        box(g, 1, 3, 24, 24, 6);
        g.fillStyle = '#fff';
        box(g, 1, 1, 24, 23, 6);
        say(g, false, k, 13, 13, 14, 800, INK, { al: 'center' });
      }),
    );
  const sidePic = (k, on) =>
    (art['side' + k + on] ??= sheet(60, 60, (g) => {
      g.globalAlpha = on ? 1 : 0.5;
      g.fillStyle = '#120a28';
      dot(g, 30, 32, 27);
      g.fillStyle = '#fff';
      dot(g, 30, 30, 27);
      g.fillStyle = k === 'S' ? '#2f9e62' : '#1d8fe0';
      dot(g, 30, 30, 23.5);
      g.translate(30, 30);
      if (k === 'S') {
        g.scale(1.6, 1.6);
        coin(g, 0, 0, 0);
      } else {
        g.scale(1.5, 1.5);
        g.fillStyle = '#fff';
        g.beginPath();
        g.moveTo(-5.5, 8);
        g.lineTo(-5.5, -8);
        g.lineTo(5.5, -8);
        g.lineTo(5.5, 8);
        g.lineTo(0, 3.6);
        g.closePath();
        g.fill();
      }
    }));
  function lordSays(b) {
    /* over his hands */
    const age = clock - lord.at;
    if (b.alive && lord.say && age < 2.8) {
      const k = Math.min(1, age * 7, (2.8 - age) * 7);
      const px = false;
      x.font = fontOf(px, 800, 12);
      let l = [''];
      for (const t of lord.say.split(' ')) {
        const j = (l.at(-1) + ' ' + t).trim();
        if (l.at(-1) && x.measureText(j).width > 108) l.push(t);
        else l[l.length - 1] = j;
      } /* left of the dial, so that it covers neither */
      const q = Math.max(...l.map((t) => x.measureText(t).width)) + 20,
        h = 11 + l.length * 14.5;
      x.save();
      x.translate(W / 2 - 46 - q / 2, VH - 46 - safeB);
      x.scale(k, k);
      x.fillStyle = '#b6ff3c';
      box(x, -q / 2 - 2, -h / 2 - 2, q + 4, h + 4, 14);
      x.fillStyle = '#1d0a45';
      box(x, -q / 2, -h / 2, q, h, 12);
      l.forEach((t, i) =>
        say(x, px, t, 0, (i - (l.length - 1) / 2) * 14.5 + 0.5, 12, 800, '#d9ff94', { al: 'center' }),
      );
      x.restore();
    }
  }
  function keyRow(w, b) {
    if (!b.alive || (state !== 'play' && state !== 'count' && state !== 'paused' && state !== 'ready')) {
      keyBoxes = [];
      return;
    }
    const X = W / 2,
      Y = VH - 50 - safeB,
      on = canUlt(w),
      u = w.ult / 100,
      calm = save.set.calm,
      keys = !thumbs(),
      z = on && !calm ? 1 + 0.05 * Math.sin(clock * 7) : 1;
    keyBoxes = [];
    if (on) {
      keyBoxes.push({
        x: X,
        y: Y,
        r: 46,
        f: (v) => {
          save.hints++;
          ultimate(v);
        },
      });
      x.fillStyle = `rgba(255,226,122,${calm ? 0.4 : (0.3 + 0.2 * Math.sin(clock * 7)).toFixed(2)})`;
      dot(x, X, Y, 46);
    }
    x.save();
    x.translate(X, Y);
    x.scale(z, z);
    x.drawImage(dialPic(mine(), on), -40, -40, 80, 80);
    x.lineCap = 'butt';
    x.lineWidth = 6;
    x.strokeStyle = '#0d0722';
    x.beginPath();
    x.arc(0, 0, 29, 0, TAU);
    x.stroke();
    if (u > 0) {
      x.strokeStyle = on ? '#ffd34d' : '#4fc4ff';
      x.beginPath();
      x.arc(0, 0, 29, -Math.PI / 2, -Math.PI / 2 + TAU * u);
      x.stroke();
    }
    x.restore();
    if (on) {
      if (keys) x.drawImage(keyCap('Q'), X + 18, Y - 42, 26, 28);
      if (save.hints < 4 && !inFight(w))
        tag(keys ? 'Press Q for your super' : 'Tap for your super', X, Y - 60, 15, '#ffe27a');
    }
    const more = [];
    if (layer(w, 'seed') && !flying(w) && w.mega.k !== 'grass')
      more.push(['S', 'Launch', canSpend(w), spend]);
    more.forEach(([k, name, ok, f], i) => {
      const a = X + (i ? -76 : 76),
        y = Y + 3;
      keyBoxes.push({ x: a, y, r: 34, f });
      x.drawImage(sidePic(k, ok), a - 30, y - 30, 60, 60);
      if (keys) x.drawImage(keyCap(k), a + 10, y - 34, 22, 24);
      tag(name, a, y + 34, 11.5, '#fff');
    });
  }
  function coach(b) {
    /* before a run: where the thumbs go */
    const y = VH - 286 - safeB,
      h = 128,
      w = Math.min(150, W / 2 - 20),
      t = save.set.calm ? 0 : Math.sin(clock * 5) * 5;
    for (const k of [-1, 1]) {
      const X = W / 2 + k * (w / 2 + 8);
      x.fillStyle = 'rgba(18,10,40,.86)';
      box(x, X - w / 2, y, w, h, 20);
      x.strokeStyle = '#f0b03a';
      x.lineWidth = 2.5;
      x.beginPath();
      x.roundRect(X - w / 2, y, w, h, 20);
      x.stroke();
      const a = X + k * t;
      poly(x, '#ffd34d', a + k * 24, y + 46, a - k * 10, y + 20, a - k * 10, y + 72);
      poly(x, '#ffd34d', a - k * 8, y + 37, a - k * 24, y + 37, a - k * 24, y + 55, a - k * 8, y + 55);
      tag(k < 0 ? 'Hold left' : 'Hold right', X, y + 100, 17, '#fff');
    }
  }
  function crest(g, i) {
    g.save();
    g.scale(4, 4);
    g.translate(12, 12.5);
    const C = [
      ['#7fdcf5', '#2a6fc4'],
      ['#d9b3ff', '#7a35e0'],
      ['#ffc44d', '#d5204f'],
    ][i];
    for (let k = 0; k <= i; k++) {
      const X = (k - i / 2) * 7.4,
        s = i === 0 ? 1.25 : i === 1 ? 0.95 : 0.8;
      g.save();
      g.translate(X, i === 2 && k !== 1 ? 2 : 0);
      g.scale(s, s);
      g.beginPath();
      g.moveTo(0, -8);
      g.lineTo(6, 0);
      g.lineTo(0, 8);
      g.lineTo(-6, 0);
      g.closePath();
      g.fillStyle = vert(g, -8, 8, C[0], C[1]);
      g.fill();
      g.strokeStyle = '#120a28';
      g.lineWidth = 1.4;
      g.stroke();
      g.beginPath();
      g.moveTo(0, -8);
      g.lineTo(0, 8);
      g.lineTo(-6, 0);
      g.closePath();
      g.fillStyle = 'rgba(255,255,255,.25)';
      g.fill();
      g.restore();
    }
    g.restore();
  }
  function ribbon(w, at) {
    /* the post you go back to */
    const q = w.mark;
    if (!q || q.gone) return;
    const y = at(q.top),
      a = q.x + q.w - 24;
    x.strokeStyle = '#4a99e9';
    x.lineWidth = 3;
    x.beginPath();
    x.roundRect(q.x, y, q.w, q.h, retro() ? 0 : 10);
    x.stroke();
    poly(x, '#1b4a7d', a, y - 7, a + 16, y - 7, a + 16, y + 24, a + 8, y + 17, a, y + 24);
    poly(
      x,
      '#4a99e9',
      a + 1.5,
      y - 5.5,
      a + 14.5,
      y - 5.5,
      a + 14.5,
      y + 20.5,
      a + 8,
      y + 14.5,
      a + 1.5,
      y + 20.5,
    );
  }
  const nameSize = (d) => Math.min(64, (W - 24) / (d.name.length * 0.66));
  function megaFront(w, b, at) {
    /* the loud part: its name, then how much is left */
    const m = w.mega;
    if (!m || inFight(w)) return;
    const d = fuseOf(m),
      s = (w.tick - m.from) / 120,
      px = retro(),
      left = Math.max(0, (m.end - w.tick) / 120),
      calm = save.set.calm,
      fly = flying(w),
      len = m.plus ? 1.9 : 1.5;
    if (m.k !== 'grass') {
      if (layer(w, 'zerg'))
        tag(
          String(m.swarm),
          b.x,
          at(b.y) - 60 - m.swarm * 0.25,
          m.swarm === 128 ? 26 : 19,
          m.swarm === 128 ? '#ffd34d' : '#fff',
        );
      else if (layer(w, 'agi') && m.run > 1) tag(`x${m.run}`, b.x, at(b.y) - 54, 19, '#ffd34d');
      else if (layer(w, 'vibe') && !fly && s > 1.6)
        tag(BRAG[((s * 0.7) | 0) % BRAG.length], b.x, at(b.y) - 52, 14, '#ff9af0');
    }
    if (s < len && !m.over && !m.spent) {
      let u = s;
      const y = VH * 0.33,
        z = nameSize(d);
      if (m.plus && !calm) {
        const h = ease(s / 0.3),
          f = s < 0.3 ? 1 : Math.max(0, 1 - (s - 0.3) * 5);
        if (f > 0) {
          for (const [i, k] of [m.k, m.plus].entries()) {
            const X = W / 2 + (i ? 1 : -1) * (W * 0.5 * (1 - h) + 16);
            x.globalAlpha = f;
            x.drawImage(megaFace(k), X - 44, y - 44, 88, 88);
          }
          x.globalAlpha = 1;
        }
        u = Math.max(0, s - 0.3);
      }
      if (u > 0) {
        const k = u < 0.14 ? (u / 0.14) * 1.25 : u < 0.24 ? 1.25 - (u - 0.14) * 2.5 : 1;
        x.save();
        x.globalAlpha = Math.min(1, (len - s) * 4);
        if (!calm && u < 0.5)
          rays(W / 2, y, 16, VH, `rgba(255,255,255,${(0.32 * (1 - u * 2)).toFixed(3)})`, u);
        x.translate(W / 2, y);
        x.rotate(calm ? 0 : -0.05 + Math.sin(u * 30) * 0.02 * Math.max(0, 1 - u));
        x.scale(k, k);
        words(d.name, 0, 0, z, d.c);
        x.restore();
        x.globalAlpha = Math.min(1, (len - s) * 4);
        tag(d.say, W / 2, y + z * 0.5 + 20, 17, '#fff');
        if (m.plus) tag('FUSION', W / 2, y - z * 0.5 - 20, 17, '#fff');
        x.globalAlpha = 1;
      }
    }
    {
      const S = layer(w, 'seed') && !fly && m.k !== 'grass',
        t = S
          ? `$${8 - m.spent}M left to burn`
          : m.plus
            ? d.name
            : (d.name[0] + d.name.slice(1).toLowerCase()).replace('agi', 'AGI');
      x.font = fontOf(px, 800, 15);
      const c = Math.ceil(x.measureText(t).width) + 30,
        X = (W - c) / 2,
        Y = headH + 15 + (w.boss ? 40 : 0);
      bar(X, Y, c, 28, '#1a1430');
      say(x, px, t, W / 2, Y + 13, 15, 800, d.c, { al: 'center' });
      x.fillStyle = d.c;
      x.fillRect(X + 14, Y + 22.5, (c - 28) * Math.min(1, left / (m.plus ? 9.5 : d.t)), 3);
    }
  }
  function hud(w, px, dt) {
    const b = w.birds[0];
    x.fillStyle = art.head ??= (() => {
      const f = x.createLinearGradient(0, 0, 0, headH);
      f.addColorStop(0, '#120c2c');
      f.addColorStop(1, '#2a1d5c');
      return f;
    })();
    x.fillRect(0, 0, W, headH);
    gauges(w);
    if (b.score !== shownN) {
      if (b.score - shownN >= 50) punch = 1;
      shownN = b.score;
    }
    punch = Math.max(0, punch - dt * 5);
    {
      const z = 1 + punch * 0.28;
      x.save();
      x.translate(W / 2, headH - 25);
      x.scale(z, z);
      words(b.score, 0, 0, 34, w.on.trending ? '#ffb04d' : '#fff');
      x.restore();
    }
    let a = 14;
    const y = headH - 25,
      on = [
        ...Object.keys(w.on)
          .filter((k) => w.on[k])
          .map((k) => [k, w.on[k] / ((ACTS[k].t || 4) * 120)]),
        ...(w.shield ? [['block', 1]] : []),
        ...(w.saved || w.mark ? [['bookmark', 1]] : []),
      ];
    if (inFight(w) && w.mega)
      on.unshift([
        w.mega.k,
        Math.max(0, (w.mega.end - w.tick) / 120) / (w.mega.plus ? 9.5 : fuseOf(w.mega).t),
      ]);
    for (const [k, v] of on.slice(0, inFight(w) ? 3 : 4)) {
      if (k in MEGAS) x.drawImage(megaFace(k), a - 1, y - 13, 26, 26);
      else if (px) {
        x.save();
        x.translate(a + 12, y);
        x.scale(0.62, 0.62);
        sign(x, k);
        x.restore();
      } else x.drawImage(icon(k), a - 0.4, y - 12.4, 24.8, 24.8);
      if (v < 1) {
        x.strokeStyle = '#0b0c12';
        x.lineWidth = 2.6;
        x.beginPath();
        x.arc(a + 12, y, 10, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - v));
        x.stroke();
      }
      a += 28;
    }
    if (w.combo >= 4 && !w.boss && !banner && !toasts[0]?.t) {
      const v = Math.max(0, (w.comboEnd - w.tick) / 270),
        t = `Combo x${w.combo}`;
      let c = 26;
      if (px) {
        x.font = fontOf(px, 800, 15);
        c += Math.ceil(x.measureText(t).width);
      } else for (const q of chunks(t)) c += inked(q, SOFT(25), 25, INK, 2).adv * 0.6;
      const X = w.boss ? 8 : (W - c) / 2,
        Y = headH + 15 + (w.mega ? 36 : 0) + (w.boss ? 40 : 0);
      bar(X, Y, c, 26, '#ffd34d');
      if (px) say(x, px, t, W / 2, Y + 13.5, 15, 800, INK, { al: 'center' });
      else spell(t, X + c / 2, Y + 13.5, SOFT(25), 25, INK, 0.6, false);
      x.fillStyle = '#dd2148';
      x.fillRect(X + 13, Y + 21.5, (c - 26) * v, 2.4);
    }
  }
  let squash = 0,
    punch = 0,
    shownN = 0,
    freeze = 0,
    slow = 0;
  function crab(w, b, y, still) {
    /* it leans the way it runs, and spins in a big launch */
    const X = b.x,
      run = b.on && Math.abs(b.vx) > 25,
      cy =
        y -
        13 +
        (still && !w.hand
          ? -Math.abs(Math.sin(clock * 4)) * 9
          : run && !save.set.calm
            ? -Math.abs(Math.sin(clock * 16)) * 4
            : 0);
    if (w.shield && b.alive) {
      x.fillStyle = 'rgba(47,111,206,.22)';
      dot(x, X, cy, 25);
      x.strokeStyle = '#7cc4ff';
      x.lineWidth = 2;
      x.beginPath();
      x.arc(X, cy, 25, 0, TAU);
      x.stroke();
    }
    if (b.hurt > 0 && b.alive && w.tick % 14 < 6) return;
    const rot = b.alive
        ? b.spin && b.vy > 0 && !save.set.calm
          ? (clock * 15) % TAU
          : Math.max(-0.5, Math.min(0.35, -b.vy / 1600))
        : 1.45,
      t = clock * (b.alive ? (b.vy > 0 || run ? 1 : 0.45) : 0);
    x.save();
    x.translate(retro() ? Math.round(X) : X, retro() ? Math.round(cy) : cy);
    {
      const q = save.set.calm || !b.alive ? 0 : squash * Math.cos((1 - squash) * 9) * 0.26,
        v = save.set.calm || b.on || b.spin || !b.alive ? 0 : Math.min(0.09, Math.abs(b.vy) / 9000);
      if (w.fx.lurk) x.globalAlpha = 0.45;
      x.translate(0, 13);
      x.scale(b.face * (1 + q - v), 1 - q + v);
      x.translate(0, -13);
    }
    if (retro()) flyer(mine(), 0, 0, rot, t, !b.alive);
    else {
      x.rotate(rot);
      x.drawImage(sticker(mine(), t, !b.alive, b.face), -42, -44, 84, 84);
    }
    x.restore();
    x.globalAlpha = 1;
  }
  function sticker(d, t, sad, f = 1) {
    /* the player with a white edge and a soft shadow, so it stands out over any post */
    const n = sad ? 0 : Math.floor((((((t * 22) / TAU) % 1) + 1) % 1) * 10);
    return (art['k' + d.id + n + sad + f] ??= sheet(84, 84, (g) => {
      facing = f;
      const c = sheet(84, 84, (q) => bird(q, d, 42, 46, 0, ((n / 10) * TAU) / 22, sad));
      facing = 1;
      const m = document.createElement('canvas');
      m.width = c.width;
      m.height = c.height;
      const q = m.getContext('2d');
      q.drawImage(c, 0, 0);
      q.globalCompositeOperation = 'source-in';
      q.fillStyle = '#14172b';
      q.fillRect(0, 0, m.width, m.height);
      g.globalAlpha = 0.09;
      for (let i = 0; i < 10; i++)
        g.drawImage(m, Math.cos((i * TAU) / 10) * 3.4, 3 + Math.sin((i * TAU) / 10) * 3.4, 84, 84);
      g.globalAlpha = 1;
      q.fillStyle = '#fff';
      q.fillRect(0, 0, m.width, m.height);
      for (let i = 0; i < 14; i++)
        g.drawImage(m, Math.cos((i * TAU) / 14) * 2, Math.sin((i * TAU) / 14) * 2, 84, 84);
      g.drawImage(c, 0, 0, 84, 84);
    }));
  }
  /* What the player sees and feels when something happens in the rules: a held breath, a slow moment, dust, a title. */
  function show2(e) {
    if (!reeling) {
      moment(e, world);
      tally(e, world);
    }
    const calm = save.set.calm,
      b = world.birds[0],
      Y = VH - (b.y - world.cam),
      fly = (n, c, X = b.x, y = Y - 13, v = 260) => {
        if (inFight(world)) n = Math.ceil(n * 0.25);
        for (let i = 0; i < n; i++)
          feathers.push({
            a: X,
            b: y,
            u: (Math.random() - 0.5) * v * 2,
            v: -Math.random() * v * 0.9,
            t: Math.random() * 0.2,
            s: Math.random() * 8 - 4,
            c: c[i % c.length],
          });
      };
    if (e === 'boing') squash = 1;
    if (e === 'sneeze') shake = 0.7;
    if (e === 'flap' || e === 'big') {
      squash = 1;
      if (!calm)
        for (const s of [-1, 1])
          for (let i = 0; i < (e === 'big' ? 3 : 1); i++)
            feathers.push({
              a: b.x + s * 7,
              b: Y + 1,
              u: s * (40 + i * 34),
              v: -14 - i * 8,
              t: 0.25,
              s: 0,
              c: '#fff',
              dust: true,
            });
    }
    const B = world.boss,
      at = B ? [B.x, VH - B.h] : null;
    if (e === 'stomp' && !calm) freeze = 0.035;
    if (e === 'mega' || e === 'ult' || e === 'fuse') {
      if (!calm) freeze = e === 'fuse' ? 0.16 : 0.09;
      squash = 1;
    }
    if (e === 'ult') {
      shake = 0.8;
      flash = 0.1;
      fly(30, ['#ffd34d', '#fff', ...mine().col]);
    }
    if (e === 'boss') {
      const d = BOSSES[B.k];
      banner = { small: d.small || 'Boss fight', big: d.name, sub: d.tip, t: 0, len: 2.7, c: '#ff8a9d' };
      shake = 1;
      flash = 0.12;
    }
    if (e === 'slam2') shake = 0.7;
    if (e === 'slam') {
      shake = 1;
      fly(26, ['#fff', BOSSES[B.k].c], B.x, VH - B.h + 60, 300);
    }
    if (e === 'rage' && at) {
      if (!calm) {
        freeze = 0.12;
        slow = 0.5;
      }
      shake = 1;
      flash = 0.14;
      fly(40, ['#ff3b5c', '#ff8a3d', '#fff'], ...at, 380);
      banner =
        B.stage === 2
          ? { small: 'Last stand', big: LAST[B.k], t: 0, len: 1.2, c: '#ffd34d' }
          : {
              small: 'Stage 2',
              big: B.k === 5 ? 'Sell everything' : RAGE[B.k],
              t: 0,
              len: 1.2,
              c: '#ff8a9d',
            };
    }
    if ((e === 'split' || e === 'kid') && at) fly(24, ['#8dffb6', '#fff', '#3bb32e'], ...at, 300);
    if (e === 'fakeout' && at) {
      if (!calm) {
        freeze = 0.13;
        slow = 0.6;
      }
      shake = 1;
      fly(50, ['#ffd34d', '#ff8a3d', '#fff'], ...at, 400);
      banner = { small: 'It is official', big: 'Bitcoin is dead', t: 0, len: 1.35, c: '#ff8a9d' };
    }
    if (e === 'rise' && at) {
      shake = 1;
      flash = 0.18;
      fly(50, ['#3ee08f', '#ffd34d', '#fff'], ...at, 420);
      banner = { small: 'Wait', big: "We're so back", t: 0, len: 1.6, c: '#8dffb6' };
    }
    if (e === 'cooked') {
      shake = 0.5;
      banner = { small: 'Assume it is unsafe', big: 'Stay off the red floors', t: 0, len: 1.1, c: '#ff8a9d' };
    }
    if (e === 'boom' && at) {
      shake = 0.7;
      const a = B.dead * 2.4;
      fly(22, ['#ffd34d', '#ff8a3d', '#fff'], at[0] + Math.cos(a) * 46, at[1] + Math.sin(a) * 34, 320);
    }
    if (e === 'blast' && at) {
      shake = 1;
      flash = 0.2;
      fly(70, ['#ffd34d', BOSSES[B.k].c, '#fff', '#ff8a3d'], ...at, 520);
    }
    if (e === 'bosshit' && at) {
      if (!calm) freeze = 0.045;
      shake = 0.45;
      fly(12, ['#ffe27a', BOSSES[B.k].c, '#fff'], ...at);
    }
    if (e === 'bossdown' && at) {
      if (!calm) {
        freeze = 0.13;
        slow = 0.75;
      }
      shake = 1;
      flash = 0.15;
      fly(60, ['#ffd34d', BOSSES[B.k].c, '#fff', '#ff8a3d'], ...at, 420);
      const a = world.act + 1;
      chores.unshift(() => scenery(a % 5));
      chores.push(() => bossArt(bossAt(world, a)));
    }
    if (e === 'act') {
      const a = world.act;
      delete art['sc' + ((a + 4) % 5)];
      flash = 0.2;
      banner = {
        sub: twist(world) < 0 ? '' : rule(world),
        small: actLine('Act ' + (ROMAN[a] || a + 1)),
        big: a < 5 ? ACTNAMES[a] : ACTNAMES[a % 5] + ' again',
        t: world.choice ? -0.1 : 0,
        len: twist(world) < 0 ? 2.1 : 3.2,
      };
    }
    if (e === 'second' || e === 'net') {
      flash = 0.1;
      fly(20, ['#ffd34d', '#fff']);
    }
    if (inFight(world)) {
      flash = 0;
      shake = Math.min(shake, 0.35);
    }
  }
  const cardIcon = (g, k) => {
    const f = (k) => {
      g.scale(1.5, 1.5);
      sign(g, k);
    };
    ({
      spring() {
        f('repost');
      },
      memory() {
        f('bookmark');
      },
      magnet() {
        f('follow');
      },
      wifi() {
        f('mute');
      },
      check() {
        f('block');
      },
      take() {
        f('bolt');
      },
      main() {
        g.scale(1.25, 1.25);
        bird(g, mine(), -1, 9, 0, 0.05);
      },
      facts() {
        f('note');
      },
      farm() {
        f('like');
      },
      paid() {
        g.scale(2.3, 2.3);
        coin(g, 0, 0, 0);
      },
      second() {
        g.scale(0.95, 0.95);
        g.globalAlpha = 0.5;
        bird(g, mine(), -14, 9, 0, 0.05);
        g.globalAlpha = 1;
        bird(g, mine(), 8, 12, 0, 0.05);
      },
      net() {
        f('quote');
      },
    })[k]();
  };
  let askedAt = 0;
  /* ---------- The guide: opens only from the question mark in Settings. Every picture is drawn by the code that draws it in play. ---------- */
  const MEGASAY = {
    zerg: 'You lead a swarm that eats posts and reply guys. It grows to 128. What is left comes back to hit the next boss. Nothing can hurt you.',
    agi: 'The world slows down and you fly. Follow the golden thoughts: more in a row pay more, and all of them pay 300.',
    back: 'You ride a rocket. Dodge all the clouds and it launches you a second time.',
    seed: 'Coins rain and you have $8M. Each launch burns $1M and leaves a trail of fire. Burn it all in time and you are a Unicorn: nothing can touch you, and every post pays coins.',
    vibe: 'Every post you touch turns into something: a trampoline, a rocket, a duck, a cow.',
    grass:
      'You bounce through a sunny meadow, higher each time. Eat the snacks, pet the dog, and fill baskets with pick-ups for later. You come back with a shield and a huge launch.',
  };
  const ACTSAY = {
    like: 'A lift. Three Likes or Reposts and you go viral: explosions everywhere.',
    repost: 'A big jump. Counts for going viral too.',
    quote: 'The biggest jump, and an extra post under you.',
    mute: 'Freezes the Overlord, reply guys and their replies for 6 seconds. Fly into the frozen ones to smash them.',
    block: 'A bubble that takes one hit and sends it back, or saves you from one fake post.',
    reply: 'You fire replies at reply guys and bosses for 8 seconds.',
    bookmark: 'Rare. An extra life: if he catches you, you go on from where you are, once.',
    note: 'Marks every fake post in yellow for 18 seconds.',
    trending: 'All points count double for 9 seconds.',
    del: 'Drags fakes and reply guys into the trash, for points, and pushes the Overlord down.',
    follow: 'A follower collects coins and pick-ups for you for 14 seconds.',
  };
  const cap = (k) =>
    ({ zerg: 'Zerg It', agi: 'Felt the AGI', back: "We're So Back", seed: 'Seed Round', vibe: 'Vibe Mode' })[
      k
    ];
  function guideList() {
    const key = !thumbs(),
      plainPost = POSTS.findIndex((q) => !q[3]),
      of = (k) => POSTS.findIndex((q) => q[3]?.kind === k),
      round = (f) => (g) => {
        g.translate(48, 48);
        f(g);
      };
    const shot = (q, k) =>
      Object.assign(
        (g) => {
          g.scale(k, k);
          g.translate(Math.max(0, (112 / k - q.w) / 2), Math.max(1, (62 / k - q.h) / 2));
          paintCard(g, q, false);
        },
        { big: true },
      ); /* as large as in play, so that the check mark shows */
    const face = (d, z = 1.35) =>
        round((g) => {
          g.scale(z, z);
          bird(g, d, -1, 9, 0, 0.05);
        }),
      boss = (k) =>
        round((g) => {
          g.scale(0.52, 0.52);
          PAINT[k](g);
          for (const [X, Y, r, q] of BOSSES[k].eyes) {
            g.fillStyle = RIM;
            dot(g, X, Y, r + 2.5);
            g.fillStyle = '#fffbe0';
            dot(g, X, Y, r);
            g.fillStyle = '#14051f';
            dot(g, X, Y + r * 0.25, q);
          }
        });
    return [
      [
        'How to play',
        [
          [
            face(mine()),
            'Climb',
            key
              ? 'Run with the arrow keys, jump with Space. Hold Space to keep jumping.'
              : 'You jump by yourself. Hold the left or right side of the screen to steer.',
          ],
          [
            round((g) => {
              g.beginPath();
              g.rect(-48, -34, 96, 70);
              g.clip();
              g.scale(0.62, 0.62);
              g.drawImage(lordHead(), W / 2 - 78, 0, 156, 180, -78, -62, 156, 180);
              eyesNow()
                .slice(0, 3)
                .forEach(([a, q, r, p]) => {
                  g.fillStyle = '#ff2d50';
                  dot(g, a, q - 62, p);
                });
            }),
            'The Slop Overlord',
            'He climbs after you. Touch his slime and he eats you. That ends the run.',
          ],
          [
            round((g) => {
              golden(g, 'x7', 0, 0, 40);
            }),
            'Combo',
            'Skip a post with one jump, again and again. Longer combos pay much more. In a boss fight each skip also throws a bolt.',
          ],
          [
            (g) => {
              g.translate(8, 8);
              bird2dial(g);
            },
            'Your super',
            'The round button fills as you climb. When it glows, ' + (key ? 'press Q.' : 'tap it.'),
          ],
          [
            round((g) => coin(g.scale(2.4, 2.4) || g, 0, 0, 0)),
            'Coins',
            'Buy new heroes with them. Heroes only differ in looks and super.',
          ],
        ],
      ],
      [
        'Posts',
        [
          [
            shot({ kind: 'post', p: plainPost, w: PLAINW, h: tall(plainPost) }, 0.88),
            'A post',
            'Solid. Each new one pays 10 points.',
          ],
          [
            shot({ kind: 'more', text: '', w: 190, h: 24 }, 0.58),
            'Show more',
            'Throws you up high. 20 points.',
          ],
          [
            shot({ kind: 'poll', p: of('poll'), n: 0, w: PAIRW, h: 58 }, 0.65),
            'A poll',
            'Two answers side by side. The one that loses falls after a moment.',
          ],
          [
            shot(
              {
                kind: 'step',
                w: STEPW,
                h: 19 + stepRows(STAIRS[0][1], 1).length * STEPL + 7,
                text: STAIRS[0][1],
                who: STAIRS[0][0],
                n: 1,
              },
              0.8,
            ),
            'A thread',
            'Five steps. Land on all of them for 150 points and 5 coins. He climbs slower while you read.',
          ],
          [
            shot({ kind: 'article', p: of('article'), w: 360, h: 98 }, 0.62),
            'An article',
            'As wide as a phone, and so long that it slows you down.',
          ],
        ],
      ],
      [
        'Trouble',
        [
          [
            round((g) => {
              const f = POSTS[plainPost][0];
              g.scale(2.1, 2.1);
              g.fillStyle = '#ff3b5c';
              dot(g, 0, 0, 17);
              avatar(g, 0, 0, 14.5, f);
              g.strokeStyle = '#14172b';
              g.lineWidth = 2.4;
              g.lineCap = 'round';
              trail(g, -7, -7, -1.5, -4);
              trail(g, 7, -7, 1.5, -4);
            }),
            'Reply guys',
            'They shoot replies at you. Land on one from above for 25 points.',
          ],
          [
            shot({ kind: 'fake', p: plainPost, w: PLAINW, h: tall(plainPost) }, 0.88),
            'A fake post',
            'No blue check after the name. It breaks under you.',
          ],
        ],
      ],
      [
        'Pick-ups',
        Object.keys(ACTS).map((k) => [
          round((g) => {
            g.scale(2.3, 2.3);
            sign(g, k);
          }),
          ACTS[k].name,
          ACTSAY[k],
        ]),
      ],
      [
        'Meme power-ups',
        Object.keys(MEGAS).map((k) => [
          round((g) => {
            g.scale(1.75, 1.75);
            dot2(g, '#fff', 0, 0, 25);
            dot2(g, '#1a1430', 0, 0, 22.5);
            megaIcon(g, k);
          }),
          MEGAS[k].name,
          MEGASAY[k],
        ]),
      ],
      [
        'Fusions',
        [...FUSED, 'grass+x'].map((q) => {
          const [a, c] = q.split('+'),
            f = FUSE[q] || RETREAT;
          return [
            round((g) => {
              for (const [i, k] of [a, c].entries())
                if (k in MEGAS) {
                  g.save();
                  g.translate(c === 'x' ? 0 : i ? 16 : -16, i ? 8 : -8);
                  g.scale(1.15, 1.15);
                  dot2(g, '#fff', 0, 0, 25);
                  dot2(g, '#1a1430', 0, 0, 22.5);
                  megaIcon(g, k);
                  g.restore();
                }
            }),
            f.name,
            c === 'x'
              ? 'Touch Grass on top of any other one. Points count double.'
              : `${cap(a)} and ${cap(c)}. ${f.say}.`.replace('..', '.'),
          ];
        }),
        'Grab a second meme power-up while one is running. Both run at once, and points count double.',
      ],
      [
        'Bosses',
        [
          [
            round((g) => {
              g.scale(2.1, 2.1);
              g.drawImage(shotPic(), -24, -24, 48, 48);
            }),
            'Green circles',
            'Grab one in a boss fight and you shoot the boss. Skip a post in one jump and you shoot too. Dodge a move and he is open: hits count double. He fights in three stages, and in the last he uses two moves at once.',
          ],
          ...BOSSES.map((B, k) => [
            boss(k),
            B.name,
            B.how + '\nHeroic: ' + MOVES[PLUS[k][0]].how + '\nMythic: ' + MOVES[PLUS[k][1]].how,
          ]),
        ],
      ],
      [
        'Power cards',
        Object.keys(CARDS).map((k) => [
          round((g) => {
            g.scale(1.45, 1.45);
            cardIcon(g, k);
          }),
          CARDS[k].name,
          CARDS[k].say,
          RARE[CARDS[k].rar],
        ]),
        'Beat a boss and pick one of three. It lasts for that run.',
      ],
      ['Supers', BIRDS.map((d) => [face(d), HERO[d.id].ult, HERO[d.id].say, d.name]), 'Each hero has one.'],
    ];
  }
  const bird2dial = (g) => {
    g.fillStyle = vert(g, 4, 76, '#ffe9a0', '#d99a1f', '#8a4a0c');
    dot(g, 40, 40, 36);
    g.fillStyle = '#1a1040';
    dot(g, 40, 40, 32);
    g.strokeStyle = '#ffd34d';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(40, 40, 29, -Math.PI / 2, Math.PI * 0.9);
    g.stroke();
    g.save();
    g.beginPath();
    g.arc(40, 40, 25, 0, TAU);
    g.clip();
    g.fillStyle = '#d8402f';
    g.fillRect(0, 0, 80, 80);
    g.translate(40, 48);
    bird(g, mine(), 0, 0, 0, 0.05);
    g.restore();
  };
  function openGuide() {
    const el = (t, c, s) => {
        const e = document.createElement(t);
        if (c) e.className = c;
        if (s) e.textContent = s;
        return e;
      },
      l = guideList();
    $('hpNav').replaceChildren(
      ...l.map(([t], i) => {
        const b = el('button', 'chip', t);
        b.onclick = () =>
          $('hp-' + i).scrollIntoView({ behavior: save.set.calm ? 'auto' : 'smooth', block: 'start' });
        return b;
      }),
    );
    $('hpList').replaceChildren(
      ...l.map(([t, rows, sub], i) => {
        const s = el('div', 'hp');
        s.id = 'hp-' + i;
        s.append(el('h3', '', t));
        if (sub) s.append(el('p', 'sub', sub));
        for (const [draw, name, say, tag] of rows) {
          const r = el('div', 'row'),
            c = el('canvas'),
            d = el('div'),
            h = el('b', '', name);
          c.width = draw.big ? 336 : 192;
          c.height = draw.big ? 186 : 192;
          if (draw.big) r.className = 'row big';
          const g = c.getContext('2d');
          g.scale(draw.big ? 3 : 2, draw.big ? 3 : 2);
          g.save();
          try {
            draw(g);
          } catch (e) {
            console.error(e);
          }
          g.restore();
          if (tag) h.append(el('em', '', tag));
          d.append(h, ...say.split('\n').map((t) => el('p', '', t)));
          r.append(c, d);
          s.append(r);
        }
        return s;
      }),
    );
    show('help');
    $('help').firstElementChild.scrollTop = 0;
    $('hpX').focus({ preventScroll: true });
  }
  const LAST = [
    'Reply to all',
    'Final final offer',
    'Launch everything',
    'It never sleeps',
    'Every trick at once',
    "We're so back",
    'Trust no lock',
    'All hands on deck',
    'Works on my machine',
    'One last lesson',
    'Total outage',
    'One last debate',
    'It is Friday',
    'Context: empty',
  ];
  const RAGE = [
    'He is not mad',
    'Everything must go',
    'It will not stop',
    'It sees you',
    'All of it. Now.',
    'We are so back',
    'Nothing is safe',
    'More agents!',
    'Ship it anyway',
    'Humbled and loud',
    'Colder. Slower.',
    'They stopped listening',
    'It is due today',
    'It knows your prompts',
  ];
  function askCard() {
    /* the world waits while you choose */
    state = 'pick';
    askedAt = clock;
    held.clear();
    lean();
    jump(world, false);
    const l = world.choice;
    $('cHint').textContent = thumbs() ? 'Tap a card' : 'Press 1, 2 or 3, or click a card';
    $('cards').replaceChildren(
      ...l.map((k, i) => {
        const c = CARDS[k],
          b = document.createElement('button'),
          p = document.createElement('canvas'),
          d = document.createElement('div'),
          n = document.createElement('b'),
          r = document.createElement('em'),
          t = document.createElement('span');
        b.className = 'pc r' + c.rar;
        b.id = 'pc-' + i;
        b.style.animationDelay = i * 0.07 + 's';
        p.width = p.height = 192;
        const g = p.getContext('2d');
        g.scale(3, 3);
        g.translate(32, 32);
        cardIcon(g, k);
        const have = world.perk[k] || 0;
        r.textContent = RARE[c.rar] + (have ? `, level ${have + 1}` : '');
        n.textContent = c.name;
        t.textContent = c.say;
        d.append(r, n, t);
        b.append(p, d);
        b.onclick = () => takeCard(i);
        return b;
      }),
    );
    show('hud', 'choose');
  }
  function takeCard(i) {
    if (state !== 'pick' || !world.choice?.[i] || clock - askedAt < 0.35) return;
    pick(world, i);
    state = 'count';
    count = 1;
    if (banner) banner.t = 0;
    document.activeElement?.blur();
    show('hud');
  }
  let still = 0;
  function happen() {
    /* sounds, sparks and shakes for what the rules just did */
    for (const e of world.ev) {
      if (!mute) play(e);
      show2(e);
      const b = world.birds[0],
        Y = VH - (b.y + 13 - world.cam),
        d = mine(),
        burst = (n, c) => {
          for (let i = 0; i < n; i++)
            feathers.push({
              a: b.x,
              b: Y,
              u: Math.random() * 260 - 130,
              v: -Math.random() * 150,
              t: 0,
              s: Math.random() * 8 - 4,
              c: c[i % c.length],
            });
        };
      if (e === 'hit') {
        shake = 1;
        flash = 0.16;
        burst(12, d.col);
      }
      if (e === 'ouch') {
        shake = 0.6;
        burst(8, d.col);
      }
      if (HUE[e]) burst(10, [HUE[e], '#fff']);
      if (e === 'combo' || e === 'thread') burst(18, ['#ffd34d', '#ff5a70', '#7cc4ff']);
      if (e === 'blow' || e === 'smash') shake = Math.max(shake, 0.45);
      if (e === 'smash') burst(14, ['#bff0ff', '#fff', '#7fd4ff']);
      if (e === 'node') burst(3, ['#ffe27a', '#fff']);
      if (e === 'toy') burst(10, ['#ff7ae3', '#7cc4ff', '#ffe27a']);
      if (e === 'mega' || e === 'fuse' || e === 'viral' || e === 'uni' || e === 'again') {
        shake = 1;
        flash = 0.12;
        burst(40, ['#ffd34d', '#ff5a70', '#7cc4ff', '#3ee08f', '#ff7ae3']);
      }
      if (e === 'over' || e === 'oops') {
        shake = 1;
        burst(24, ['#ff3b5c', '#fff']);
      }
      if (e === 'stomp') burst(8, ['#ff3b5c', '#fff']);
    }
    world.ev.length = 0;
  }
  function tick(now) {
    requestAnimationFrame(tick);
    const from = performance.now(),
      raw = Math.max(0, Math.min(0.1, (now - then) / 1000 || 0)),
      dt = even(raw);
    then = now;
    if (state === 'play' && pace1.times.length < 4000) pace1.times.push(raw);
    if (state !== 'paused') clock += dt;
    shake = Math.max(0, shake - dt * 3);
    flash = Math.max(0, flash - dt);
    if (state === 'menu' && !save.set.calm) menuDist += dt * 30;
    if (state === 'count' && (count -= dt * 1.5) <= 0) {
      state = 'play';
      lean();
    }
    if (state === 'play' || state === 'fall' || state === 'over') {
      if (freeze > 0) freeze -= dt;
      else {
        const k = slow > 0 ? 0.35 : 1;
        slow = Math.max(0, slow - dt);
        acc += Math.min(dt, 0.05) * k;
      }
      squash = Math.max(0, squash - dt * 3.4);
      while (acc >= DT) {
        acc -= DT;
        if (state !== 'play') continue;
        keep(world);
        if (world.ghost) keep(world.ghost);
        step(world);
        if (world.choice) {
          askCard();
          acc = 0;
          break;
        }
        if (finished(world)) {
          state = 'fall';
          acc = 0;
          setTimeout(() => {
            if (state === 'fall') end();
          }, 1450);
          break;
        }
      }
      happen();
    }
    music();
    if (state === 'over') {
      drawSlot(dt);
      if (slot?.on) return;
      if (clock - overAt > 0.4 && ++still % 12) return;
    }
    if (world) between(world, state === 'play' ? Math.min(1, acc / DT) : 1, dt, () => draw(dt));
    else draw(dt);
    warm(world, from);
  }

  /* ---------- Your own scores ---------- */
  let tab = 'daily';
  function fill(ol, list) {
    ol.replaceChildren(
      ...list.map((p, i) => {
        const li = document.createElement('li'),
          n = document.createElement('i'),
          c = document.createElement('canvas'),
          b = document.createElement('b'),
          e = document.createElement('span');
        n.textContent = p.rank ?? i + 1;
        b.textContent = p.name;
        e.textContent = p.end;
        if (p.me) li.className = 'me';
        c.width = 132;
        c.height = 90;
        const g = c.getContext('2d');
        g.scale(1.9, 1.9);
        bird(g, p.bird, 34, 33, 0, 0.05);
        li.append(n, c, b, e);
        return li;
      }),
    );
  }
  function openBoard() {
    const day = tab === 'daily',
      top = bestOf(tab),
      runs = day ? myRuns() : [];
    $('tabs').innerHTML = ['daily', 'classic']
      .map((k) => `<button id="t-${k}" data-t="${k}" aria-pressed="${k === tab}">${MODES[k].name}</button>`)
      .join('');
    $('bWhat').textContent = day ? "Your best runs on today's timeline" : 'Your best in Classic';
    $('bNote').textContent = top
      ? ''
      : day
        ? 'No runs yet today. Play Daily to set your first score.'
        : 'No score yet. Play Classic to set one.';
    $('shareBest').hidden = !top;
    $('shareBest').textContent = `Share my high score: ${top}`;
    $('shareBest').onclick = () => openShare({ n: top, day, top: true }, 'shareBest');
    fill(
      $('rows'),
      day
        ? runs.map((q, i) => ({
            me: i === 0,
            bird: BIRDS.find((b) => b.id === q.c) || BIRDS[0],
            name: q.at
              ? new Date(q.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
              : 'Earlier',
            end: q.n,
          }))
        : top
          ? [{ me: true, bird: mine(), name: 'High score', end: top }]
          : [],
    );
    show('board');
  }

  /* ---------- High score card, to share on X ---------- */
  const GAME = document.title,
    LINK = location.origin + location.pathname;
  let files = null,
    shared = null;
  (async () => {
    try {
      files = (await window.claude?.use?.('downloads')) || null;
    } catch {}
    files ??= {
      save: async ({ filename, data }) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(data);
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 9000);
      },
    }; /* any ordinary web page */
    $('shSave').hidden =
      !files && !!window.claude && !touchShare(new File(['a'], 'a.png', { type: 'image/png' }));
    if (files) $('shPicCopy').hidden = true;
  })();
  function label(t, a, b, size, fill, wide = 999) {
    /* plain text from the left, smaller if it must fit */
    let z = size;
    do x.font = `700 ${z}px "Libre Franklin",sans-serif`;
    while (x.measureText(t).width > wide && --z > 8);
    x.textAlign = 'left';
    x.textBaseline = 'middle';
    x.fillStyle = fill;
    x.fillText(t, a, b);
  }
  function scoreCard(q) {
    /* 400 by 225, enlarged three times: the run as one post that fills the picture */
    const out = document.createElement('canvas'),
      small = document.createElement('canvas'),
      keep = [S, VW, VH, art, x];
    out.width = 1200;
    out.height = 675;
    const o = out.getContext('2d'),
      day = new Date().toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      px = retro(),
      grey = '#536471',
      ink = '#0f1419';
    try {
      VW = 400;
      VH = 225;
      art = {};
      if (px) {
        small.width = 400;
        small.height = 225;
        x = small.getContext('2d');
        S = 1;
      } else {
        x = o;
        S = 3;
        x.scale(3, 3);
      }
      x.fillStyle = '#fff';
      x.fillRect(0, 0, 400, 225);
      x.fillStyle = '#ffe7cd';
      x.beginPath();
      x.arc(300, 92, 74, 0, TAU);
      x.fill();
      x.save();
      x.fillStyle = '#ffd9b0';
      x.beginPath();
      x.arc(42, 40, 20, 0, TAU);
      x.fill();
      x.clip();
      flyer(mine(), 41.5, 42.5, -0.06, 0.05, false, 1.06);
      x.restore();
      const when = (q.day ? 'Daily' : 'Classic') + (px ? ' ' : ' \u00b7 ') + day,
        stats = q.posts
          ? `${q.posts} post${q.posts > 1 ? 's' : ''} climbed` +
            (q.bosses ? `, ${q.bosses} boss${q.bosses > 1 ? 'es' : ''} beaten` : '') +
            (q.combo > 3 ? `, combo x${q.combo}` : '')
          : 'points, hopping on AI slop';
      if (px) {
        words(save.nick.slice(0, 14), 72 + Math.min(14, save.nick.length) * 4, 33, 14, '#ffffff');
        words(when, 72 + when.length * 4, 51, 14, '#ffffff');
      } else {
        label(save.nick, 72, 32, 18, ink, 136);
        tick1(x, 72 + x.measureText(save.nick).width + 12, 31.5, 7);
        if (save.wear.title) label(save.wear.title, 72, 51, 13.5, '#8a3bd0', 150);
        else label(when, 72, 52, 13.5, grey);
      }
      const d = String(q.n).length;
      let z = [72, 72, 64, 48, 38, 32][d] || 28,
        mid = 22 + z * 0.31 * Math.max(1.4, d);
      if (!px) {
        x.font = LOUD(100).f;
        const wide = x.measureText(String(q.n)).width / 100;
        z = Math.min(66, 196 / (wide + 0.2));
        mid = 20 + z * (wide / 2 + 0.1);
      }
      words(q.n, mid, px ? 114 : 103.5 - z * 0.065, z);
      if (px) words(stats.split(',')[0], 22 + stats.split(',')[0].length * 4, 163, 14, '#ffffff');
      else {
        const [a, ...r] = stats.split(', ');
        label(a, 24, r.length ? 151 : 160, 14.5, ink, 194);
        if (r.length) label(r.join(', '), 24, 169, 13.5, grey, 194);
      }
      x.fillStyle = '#e3e9ed';
      x.fillRect(24, 184, 352, 1);
      x.save();
      x.translate(25, 204);
      x.scale(2, 2);
      x.strokeStyle = grey;
      x.lineWidth = 0.9;
      x.lineCap = x.lineJoin = 'round';
      MARKS.reply(x, 0, 0);
      MARKS.repost(x, 19, 0);
      x.strokeStyle = '#e2304f';
      MARKS.like(x, 40, 0);
      x.restore();
      if (px) words(q.top ? 'Best' : 'Nice', 144, 204, 14, '#ff6b86');
      else
        label(
          [q.top ? 'High score' : 'Nice run', q.diff ? DIFFS[q.diff].name : '', save.wear.title ? when : '']
            .filter(Boolean)
            .join(', '),
          123,
          204.5,
          13.5,
          '#d3214a',
          150,
        );
      if (!px) ringOn(x, 42, 40, 21.5);
      flyer(mine(), px ? 300 : 298, 96, -0.12, 0.05, false, px ? 3 : 3.3);
      words('Slopper', px ? 330 : 328, 204, px ? 14 : 22, '#ffd34d');
      if (px) {
        o.imageSmoothingEnabled = false;
        o.drawImage(small, 0, 0, 1200, 675);
      }
    } finally {
      [S, VW, VH, art, x] = keep;
      drawn.clear();
    }
    return out;
  }
  /* Sharing. An X link takes only words and a link. So one tap
   copies the picture and opens X with the words ready, and the picture is pasted into the post. */
  const canCopy = () => !!(window.ClipboardItem && navigator.clipboard?.write);
  const HINT = () =>
    canCopy()
      ? 'X opens with your text. Just paste the picture in.'
      : 'Hold the picture to save it, then add it to your post.';
  function pack(q) {
    /* the picture, the words and the X link of one result */
    const c = scoreCard(q),
      me = {
        ...q,
        png: null,
        text:
          (q.top ? 'New high score! ' : '') +
          `I scored ${q.n} hopping up a timeline of AI slop${q.day ? " on today's Daily" : ''} in ${GAME}. Can you beat it?`,
      };
    me.soon = new Promise((f) =>
      c.toBlob((b) => {
        me.png = b;
        f(b);
      }, 'image/png'),
    );
    me.src = c.toDataURL('image/png');
    me.href =
      'https://x.com/intent/tweet?text=' + encodeURIComponent(me.text) + '&url=' + encodeURIComponent(LINK);
    return me;
  }
  function copyPic(me, note, ok) {
    /* starts inside the tap, before X opens */
    if (!canCopy()) {
      note.textContent = 'Hold the picture to save it, then add it to your post.';
      return;
    }
    try {
      navigator.clipboard.write([new ClipboardItem({ 'image/png': me.png || me.soon })]).then(
        () => {
          note.textContent = ok;
        },
        () => {
          note.textContent =
            'The picture could not be copied here. Hold it to save it, then add it to your post.';
        },
      );
    } catch {
      note.textContent = 'Hold the picture to save it, then add it to your post.';
    }
  }
  /* whether this browser has a share menu that takes pictures: a phone, outside Claude */
  const byMenu = () => touchShare(new File(['a'], 'a.png', { type: 'image/png' }));
  let endCard = null;
  function showCard() {
    endCard = pack(result);
    $('oPic').src = endCard.src;
    $('oPic').alt = `${GAME} card for ${save.nick}: ${result.n} points`;
    $('oX').href = endCard.href;
    $('oX').lastElementChild.textContent = byMenu() ? 'Share' : 'Share to X';
  }
  function setName() {
    const e = $('oName');
    e.value = save.nick;
    e.style.setProperty('--w', save.nick.length + 1);
  }
  $('oName').oninput = () => {
    $('oName').style.setProperty('--w', $('oName').value.length + 1);
  };
  $('oName').onkeydown = (e) => {
    if (e.key === 'Enter') $('oName').blur();
  };
  $('oName').onchange = () => {
    const was = save.nick;
    save.nick = cleanNick($('oName').value);
    setName();
    if (save.nick === was) return;
    store();
    if (reel) reel.name = save.nick;
    showCard();
  };
  const HUSH = {
    set textContent(t) {
      hush(t);
    },
  };
  $('oX').onclick = (e) => {
    if (!byMenu()) {
      copyPic(endCard, HUSH, 'Picture copied. Paste it into your post.');
      return;
    }
    e.preventDefault();
    if (endCard.png)
      navigator
        .share({
          files: [new File([endCard.png], `slopper-${endCard.n}.png`, { type: 'image/png' })],
          text: endCard.text + ' ' + LINK,
        })
        .catch(() => {});
  };
  function openShare(q, from) {
    shared = { ...q, from };
    $('nick').value = save.nick;
    drawShare();
    $('shT').textContent = q.top ? 'Share high score' : 'Share score';
    $('shPicCopy').textContent = 'Copy picture';
    $('shPicCopy').hidden = !!files || !canCopy();
    $('shNote').textContent = HINT();
    $('sharing').hidden = false;
    $('sharing').firstElementChild.scrollTop = 0;
    $('shX').focus({ preventScroll: true });
  }
  function drawShare() {
    shared = pack(shared);
    $('shPic').src = shared.src;
    $('shPic').alt = `${GAME} card for ${save.nick}: ${shared.n}`;
    $('shPost').href = shared.href;
  }
  function closeShare() {
    $('sharing').hidden = true;
    $(shared.from).focus({ preventScroll: true });
  }
  $('shX').onclick = closeShare;
  $('shPost').onclick = () => copyPic(shared, $('shNote'), 'Picture copied. Paste it into your post.');
  $('shPicCopy').onclick = () => copyPic(shared, $('shNote'), 'Picture copied.');
  $('shSave').onclick = () => {
    const m = shared;
    (m.png ? Promise.resolve(m.png) : m.soon).then((b) =>
      keepPic(b, `slopper-${m.n}.png`, (t) => {
        $('shNote').textContent = t || 'Hold the picture to save it.';
      }),
    );
  };

  /* ---------- Install as a desktop app, where the Claude desktop app offers it ---------- */
  (async () => {
    try {
      const d = await window.claude?.use?.('desktop');
      if (!d) return;
      if (d.app?.dock) {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#6cc9ec';
        g.beginPath();
        g.roundRect(8, 8, 240, 240, 54);
        g.fill();
        g.save();
        g.clip();
        g.fillStyle = '#7ccf5b';
        g.fillRect(0, 196, 256, 60);
        g.restore();
        g.translate(122, 122);
        g.scale(4.7, 4.7);
        bird(g, BIRDS[2], 0, 3, -0.1, 0.05);
        d.app.dock.setIcon(c.toDataURL('image/png')).catch(() => {});
      }
      const b = $('install'),
        offer = async (st) => {
          st ??= await d.install.state();
          if (st === 'cancelled' || st === 'opened') return;
          const open = st === 'installed' && d.install.open && !d.app;
          b.hidden = !(open || st === 'available');
          $('getApp').hidden = !b.hidden || !!d.app;
          b.textContent = open ? 'Open the desktop app' : 'Install as a desktop app';
          b.onclick = () =>
            d.install[open ? 'open' : 'request']()
              .then(offer)
              .catch(() => {});
        };
      await offer();
    } catch {}
  })();

  /* ---------- Controls ---------- */
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    wake();
    if (state === 'play') {
      const Y = (e.clientY / innerHeight) * VH,
        X = (e.clientX / innerWidth) * VW - OX,
        q = keyBoxes.find((q) => Math.hypot(X - q.x, Y - q.y) < q.r);
      if (q) {
        q.f(world);
        return;
      }
    }
    const was = state;
    press();
    if (was === 'over' || state !== 'play') return;
    held.set(e.pointerId, { d: e.clientX < innerWidth / 2 ? -1 : 1, a: e.clientX });
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {}
    lean();
    if (world?.hand && state === 'play') jump(world, true);
  });
  cv.addEventListener('pointermove', (e) => {
    const q = held.get(e.pointerId);
    if (!q) return;
    const m = e.clientX - q.a;
    if (Math.abs(m) > 11) {
      const d = Math.sign(m);
      q.a = e.clientX - d * 11;
      if (d !== q.d) {
        q.d = d;
        lean();
      }
    }
  });
  for (const n of ['pointerup', 'pointercancel'])
    addEventListener(n, (e) => {
      if (held.delete(e.pointerId)) {
        lean();
        if (world && !held.size) jump(world, false);
      }
    });
  const KEYS = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
  const UP = ['Space', 'ArrowUp', 'KeyW'];
  addEventListener('keyup', (e) => {
    if (held.delete(e.code)) lean();
    if (UP.includes(e.code) && world) jump(world, false);
  });
  for (const n of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(n, wake, { passive: true });
  cv.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('contextmenu', (e) => {
    if (!['shPic', 'oPic', 'pcPic'].includes(e.target.id)) e.preventDefault();
  });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (!$('sharing').hidden) {
      if (e.code === 'Escape') closeShare();
      return;
    }
    if (!$('pic').hidden) {
      if (e.code === 'Escape') $('pcX').click();
      return;
    }
    if (state === 'pick') {
      const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
      if (n >= 0) takeCard(n);
      if (n >= 0 || (UP.includes(e.code) && !e.target.closest?.('button'))) e.preventDefault();
      return;
    }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (buying) endBuy(false);
      else if (state === 'paused') resume();
      else if (!$('look').hidden) closeLook();
      else if (!$('help').hidden) $('hpX').click();
      else if (['birds', 'settings', 'board', 'quests', 'ach'].some((i) => !$(i).hidden)) home();
      else pause();
      return;
    }
    if (state === 'play' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const f = { KeyQ: ultimate, KeyS: spend, KeyB: pin, ArrowDown: spend }[e.code];
      if (f) {
        e.preventDefault();
        f(world);
        return;
      }
      if (world.hand && UP.includes(e.code)) {
        e.preventDefault();
        jump(world, true);
        return;
      }
    }
    if (KEYS[e.code] && !e.target.closest?.('input') && (state === 'ready' || state === 'play')) {
      e.preventDefault();
      press();
      held.set(e.code, { d: KEYS[e.code] });
      lean();
      return;
    }
    if (e.code === 'Space' && state === 'play') {
      e.preventDefault();
      spend(world);
      return;
    }
    if (!UP.includes(e.code) || e.target.closest?.('button,input')) return;
    e.preventDefault();
    if (state === 'menu' && !$('menu').hidden) {
      trial = undefined;
      mode = 'classic';
      go();
    } else {
      press();
      if (state === 'play') jump(world, true);
    }
  });
  $('modes').onclick = (e) => {
    const k = e.target.closest('[data-m]')?.dataset.m;
    if (k) {
      trial = undefined;
      mode = k;
      go();
    }
  };
  /* Your own character: tap parts, or use a picture as the head. The picture is cut to 160 by 160 and kept in this browser. */
  const PARTS = [
    ['skin', 'Skin'],
    ['hair', 'Hair or hat'],
    ['hc', 'Hair color'],
    ['top', 'Shirt'],
    ['ex', 'Extra'],
  ];
  function usePic() {
    myPic = null;
    const again = () => {
      art = {};
      drawn.clear();
      paint();
      if (!$('look').hidden) paintLook();
    };
    if (!save.me.pic) {
      again();
      return;
    }
    const im = new Image();
    im.onload = () => {
      myPic = im;
      again();
    };
    im.src = save.me.pic;
  }
  function paintLook() {
    const g = $('lookPic').getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 480, 420);
    g.scale(8.4, 8.4);
    bird(g, BIRDS[0], 28, 34.5, 0, 0.05);
    $('lookOwn').textContent = save.me.pic ? 'Remove my picture' : 'Use my picture';
    const old = [...$('parts').querySelectorAll('div div')].map((e) => e.scrollLeft);
    $('parts').replaceChildren(
      ...PARTS.filter(([k]) => !save.me.pic || k === 'top' || k === 'ex').map(([k, name]) => {
        const box = document.createElement('div'),
          h = document.createElement('h3'),
          row = document.createElement('div');
        h.textContent = name;
        box.append(h, row);
        LOOKS[k].forEach((v, i) => {
          if (save.me.pic && k === 'ex' && !['none', 'crown', 'halo'].includes(v)) return;
          const b = document.createElement('button');
          b.setAttribute('aria-pressed', save.me[k] === i);
          b.setAttribute('aria-label', v[0] === '#' ? `${name} ${i + 1}` : v);
          b.dataset.k = k;
          b.dataset.i = i;
          if (v[0] === '#') {
            b.className = 'dye';
            b.style.background = v;
          } else {
            const c = document.createElement('canvas');
            c.width = c.height = 168;
            const g = c.getContext('2d'),
              was = save.me;
            g.scale(4, 4);
            save.me = { ...was, [k]: i };
            bird(g, BIRDS[0], 20.5, 34, 0, 0.05);
            save.me = was;
            b.append(c);
          }
          row.append(b);
        });
        return box;
      }),
    );
    [...$('parts').querySelectorAll('div div')].forEach((e, i) => (e.scrollLeft = old[i] || 0));
  }
  function saveLook() {
    save.bird = 'crab';
    art = {};
    drawn.clear();
    store();
    paintLook();
  }
  const closeLook = () => {
    paint();
    show('birds');
    $('toLook').focus({ preventScroll: true });
  };
  $('toLook').onclick = () => {
    save.bird = seen = 'crab';
    store();
    paintLook();
    show('look');
    $('look').firstElementChild.scrollTop = 0;
  };
  $('lookX').onclick = closeLook;
  $('parts').onclick = (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const { k, i } = b.dataset;
    save.me[k] = +i;
    saveLook();
    $('parts').querySelector(`[data-k=${k}][data-i="${i}"]`)?.focus({ preventScroll: true });
  };
  $('lookMix').onclick = () => {
    for (const k in LOOKS) save.me[k] = (Math.random() * LOOKS[k].length) | 0;
    if (save.me.pic && !['none', 'crown', 'halo'].includes(EXTRAS[save.me.ex])) save.me.ex = 0;
    saveLook();
  };
  $('lookOwn').onclick = () => {
    if (save.me.pic) {
      save.me.pic = '';
      store();
      usePic();
    } else $('lookFile').click();
  };
  $('lookFile').onchange = (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const u = URL.createObjectURL(f),
      im = new Image(),
      bad = () => {
        $('lookNote').textContent = 'That picture could not be opened. Try a JPG or PNG.';
      };
    im.onerror = () => {
      URL.revokeObjectURL(u);
      bad();
    };
    im.onload = () => {
      const c = document.createElement('canvas'),
        q = Math.min(im.naturalWidth, im.naturalHeight);
      c.width = c.height = 160;
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 160, 160);
      g.drawImage(im, (im.naturalWidth - q) / 2, (im.naturalHeight - q) / 2, q, q, 0, 0, 160, 160);
      URL.revokeObjectURL(u);
      const d = c.toDataURL('image/jpeg', 0.86);
      if (cleanMe({ pic: d }).pic !== d) return bad();
      save.me.pic = d;
      save.bird = 'crab';
      if (!['none', 'crown', 'halo'].includes(EXTRAS[save.me.ex])) save.me.ex = 0;
      store();
      usePic();
    };
    im.src = u;
  };
  let buying = null;
  function askBuy(b) {
    buying = b;
    $('buyT').textContent = `Buy ${b.name}?`;
    $('buyN').textContent = `It costs ${b.cost} coins. You will have ${purse() - b.cost} left.`;
    const g = $('buyPic').getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 432, 297);
    g.scale(6, 6);
    bird(g, b, 35, 33.5, 0, 0.05);
    $('buy').hidden = false;
    $('buyNo').focus({ preventScroll: true });
  }
  function endBuy(yes) {
    const b = buying;
    buying = null;
    $('buy').hidden = true;
    if (!b) return;
    if (yes && !save.owned.includes(b.id) && b.cost <= purse()) {
      save.owned.push(b.id);
      save.bird = seen = b.id;
      play('coin');
      store();
      paint();
    }
    $('b-' + b.id).focus({ preventScroll: true });
  }
  $('buyYes').onclick = () => endBuy(true);
  $('buyNo').onclick = () => endBuy(false);
  let seen = '';
  function looking() {
    return seen || save.bird;
  }
  function paintHero() {
    const b = BIRDS.find((k) => k.id === looking()) || BIRDS[0],
      h = HERO[b.id],
      own = save.owned.includes(b.id),
      g = $('mePic').getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    const f = g.createRadialGradient(240, 190, 20, 240, 190, 300);
    f.addColorStop(0, '#5a49b8');
    f.addColorStop(1, '#1a1240');
    g.fillStyle = f;
    g.fillRect(0, 0, 480, 400);
    g.save();
    g.translate(240, 200);
    g.globalAlpha = 0.16;
    g.fillStyle = b.col[0];
    for (let i = 0; i < 14; i++) {
      const u = (i * TAU) / 14;
      poly(
        g,
        b.col[0],
        0,
        0,
        Math.cos(u) * 340,
        Math.sin(u) * 340,
        Math.cos(u + 0.22) * 340,
        Math.sin(u + 0.22) * 340,
      );
    }
    g.restore();
    g.fillStyle = '#0f0928';
    g.beginPath();
    g.ellipse(240, 352, 128, 24, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#d99a1f';
    g.beginPath();
    g.ellipse(240, 342, 120, 20, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#3a2a80';
    g.beginPath();
    g.ellipse(240, 339, 108, 15, 0, 0, TAU);
    g.fill();
    g.scale(8, 8);
    bird(g, b, 28.5, 34, 0, 0.05);
    $('hName').textContent = b.name;
    $('hRole').textContent = h.role;
    $('hLine').textContent = h.line;
    $('hUlt').innerHTML = '<b></b> <span></span>';
    $('hUlt').firstElementChild.textContent = h.ult + '.';
    $('hUlt').lastElementChild.textContent = h.say;
    const go = $('hGo'),
      can = own || (!b.goal && b.cost <= purse());
    go.disabled = !can || b.id === save.bird;
    go.textContent =
      b.id === save.bird
        ? 'Playing'
        : own
          ? 'Choose'
          : b.goal
            ? `Score ${b.goal.toLocaleString('en')}`
            : (can ? 'Buy for ' : '') + b.cost + (can ? '' : ' coins');
    $('toLook').hidden = b.id !== 'crab';
  }
  $('flock').onclick = (e) => {
    const t = e.target.closest('[data-b]');
    if (!t) return;
    seen = t.dataset.b;
    paint();
    $('birds').firstElementChild.scrollTo({ top: 0, behavior: 'smooth' });
    $('b-' + seen).focus({ preventScroll: true });
  };
  $('hGo').onclick = () => {
    const b = BIRDS.find((k) => k.id === looking());
    if (!save.owned.includes(b.id)) {
      askBuy(b);
      return;
    }
    save.bird = b.id;
    play('pick');
    store();
    paint();
    $('b-' + b.id).focus({ preventScroll: true });
  };
  const go = () => {
    ready();
  };
  $('again').onclick = go;
  $('toBoard').onclick = openBoard;
  $('tabs').onclick = (e) => {
    const b = e.target.closest('[data-t]');
    if (b) {
      tab = b.dataset.t;
      openBoard();
      $('t-' + tab).focus({ preventScroll: true });
    }
  };
  $('nick').oninput = () => {
    save.nick = cleanNick($('nick').value);
    drawShare();
  };
  $('nick').onchange = () => {
    $('nick').value = save.nick;
    store();
  };
  $('home').onclick = $('quit').onclick = home;
  $('pauseBtn').onclick = pause;
  $('resume').onclick = resume;
  $('toHelp').onclick = openGuide;
  $('hpX').onclick = () => {
    paint();
    show('settings');
    $('toHelp').focus({ preventScroll: true });
  };
  $('toAch').onclick = () => {
    paintAch();
    show('ach');
    $('ach').firstElementChild.scrollTop = 0;
  };
  $('oSave').onclick = () => {
    if (endCard)
      (endCard.png ? Promise.resolve(endCard.png) : endCard.soon).then((b) =>
        keepPic(b, `slopper-${endCard.n}.png`, (t, left) => {
          if (left) showPic({ name: 'Your score card' }, left, $('oSave'));
          else if (t) hush(t);
        }),
      );
  };
  $('toQuests').onclick = () => {
    paintQuests();
    show('quests');
  };
  $('meBtn').onclick = $('toBirds').onclick = () => {
    seen = save.bird;
    paint();
    show('birds');
  };
  $('toSet').onclick = () => {
    paint();
    show('settings');
  };
  for (const b of document.querySelectorAll('.back')) b.onclick = home;
  $('autoRow').hidden = thumbs();
  $('getApp').hidden = !thumbs();
  $('diffs').onclick = (e) => {
    const b = e.target.closest('[data-d]');
    if (!b) return;
    save.set.diff = +b.dataset.d;
    play('pick');
    store();
    paint();
    $('d-' + save.set.diff).focus({ preventScroll: true });
  };
  for (const k of ['sound', 'music', 'calm', 'bold', 'auto'])
    $('s-' + k).onchange = (e) => {
      save.set[k] = e.target.checked;
      store();
      if (k === 'sound') wake();
    };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  addEventListener('blur', () => {
    if (state === 'play') pause();
  });
  addEventListener('resize', () => {
    menuBox = null;
    if (side.matches) {
      if (state === 'play' || state === 'count') pause();
      return;
    }
    resize();
  });
  resize();
  paint();
  usePic();
  requestAnimationFrame(tick);
  Promise.all(
    [
      '16px "Press Start 2P"',
      '500 16px "Libre Franklin"',
      '16px "Titan One"',
      '700 16px "Libre Franklin"',
    ].map((f) => document.fonts?.load(f)),
  )
    .then(() => {
      art = {};
      drawn.clear();
      paint();
    })
    .catch(() => {});
}
