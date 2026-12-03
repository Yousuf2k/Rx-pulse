// Thynk web — rendering, theme switching and demo interactions.

(function () {
  var data = window.THYNK;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };

  var IC = {
    home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
    bowl: '<path d="M3 11h18a9 9 0 01-18 0zM8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>',
    heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/>',
    trophy: '<path d="M8 4h8v6a4 4 0 01-8 0zM8 6H4c0 3 1 4 4 4M16 6h4c0 3-1 4-4 4M12 14v4M8 20h8"/>',
    bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    steps: '<path d="M13 4a2 2 0 100 .1M9 21l2-6-3-3 3-5 4 3 3 1M11 15l4 2 1 4"/>',
    drop: '<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/>',
    flame: '<path d="M12 22c4 0 7-3 7-7 0-3-2-5-3-7-1 2-2 3-3 3 0-4-1-7-4-9 0 5-4 7-4 12 0 4 3 8 7 8z"/>',
    moon: '<path d="M20 14A8 8 0 1110 4a6.5 6.5 0 0010 10z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
    spark: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 100-7 3.5 3.5 0 000 7z"/>',
    doc: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
    send: '<path d="M4 12l16-8-6 16-3-7z"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M17 5a3 3 0 010 6M19 14c2 .6 3 2.6 3 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    pill: '<path d="M10.5 3.5a4.5 4.5 0 016.4 6.4l-7 7a4.5 4.5 0 01-6.4-6.4zM8 8l6 6"/>'
  };

  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-full w-full">' + IC[name] + '</svg>';
  }

  function paintIcons(root) {
    $$('[data-i]', root || document).forEach(function (el) {
      if (el.dataset.painted) return;
      el.innerHTML = icon(el.dataset.i);
      el.dataset.painted = '1';
    });
  }

  /* ----------------------------- companion ----------------------------- */

  var CHARS = [
    { name: 'Jessica', a: '#D9FFEE', b: '#34D399' },
    { name: 'Mike', a: '#FFFFFF', b: '#8DB8FF' },
    { name: 'Olivia', a: '#FFF0E8', b: '#FF8FB1' },
    { name: 'Liam', a: '#F1E6FF', b: '#8B5CF6' }
  ];

  function blob(i) {
    var c = CHARS[i] || CHARS[0];
    var id = 'blob' + i;
    return '<svg viewBox="0 0 120 130" class="w-full">' +
      '<defs><radialGradient id="' + id + '" cx=".35" cy=".25" r=".9">' +
      '<stop offset="0" stop-color="' + c.a + '"/><stop offset="1" stop-color="' + c.b + '"/></radialGradient></defs>' +
      '<ellipse cx="60" cy="122" rx="30" ry="5" fill="#000" opacity=".12"/>' +
      '<g class="animate-float">' +
      '<g fill="url(#' + id + ')"><circle cx="60" cy="66" r="42"/><circle cx="30" cy="78" r="22"/><circle cx="90" cy="78" r="22"/>' +
      '<circle cx="40" cy="42" r="22"/><circle cx="80" cy="42" r="22"/><circle cx="60" cy="96" r="24"/></g>' +
      '<ellipse cx="46" cy="40" rx="16" ry="9" fill="#fff" opacity=".35" transform="rotate(-20 46 40)"/>' +
      '<g stroke="#15233b" stroke-width="4" stroke-linecap="round"><path d="M40 76q6-10 12 0M68 76q6-10 12 0" fill="none"/></g>' +
      '<path d="M52 88q8 8 16 0" fill="none" stroke="#15233b" stroke-width="3.6" stroke-linecap="round"/>' +
      '<circle cx="34" cy="86" r="6" fill="#FF8FB1" opacity=".35"/><circle cx="86" cy="86" r="6" fill="#FF8FB1" opacity=".35"/>' +
      '</g></svg>';
  }

  /* -------------------------------- theme -------------------------------- */

  var THEMES = ['light', 'dark', 'colorful'];

  function applyTheme(name) {
    document.documentElement.dataset.theme = name;
    try { localStorage.setItem('thynk-theme', name); } catch (e) { /* private mode */ }
    $$('[data-theme-btn]').forEach(function (btn) {
      btn.classList.toggle('theme-btn-active', btn.dataset.themeBtn === name);
      btn.setAttribute('aria-pressed', btn.dataset.themeBtn === name ? 'true' : 'false');
    });
    paintIcons();
  }

  $$('[data-theme-btn]').forEach(function (btn) {
    btn.addEventListener('click', function () { applyTheme(btn.dataset.themeBtn); });
  });

  var stored = null;
  try { stored = localStorage.getItem('thynk-theme'); } catch (e) { stored = null; }
  applyTheme(THEMES.indexOf(stored) > -1 ? stored : 'light');

  /* -------------------------------- toast -------------------------------- */

  var toastTimer = null;

  function toast(message) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('toast-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('toast-on'); }, 2200);
  }

  document.addEventListener('click', function (e) {
    var trigger = e.target.closest('[data-toast]');
    if (trigger) toast(trigger.dataset.toast);
  });

  /* ------------------------------ animation ------------------------------ */

  // Timer-based so the numbers still animate in a background tab,
  // where requestAnimationFrame is throttled to a standstill.
  function countUp(el, to, suffix) {
    if (!el) return;
    var from = el._value || 0;
    el._value = to;
    var start = Date.now();
    var duration = 900;
    clearInterval(el._timer);
    el._timer = setInterval(function () {
      var k = Math.min((Date.now() - start) / duration, 1);
      var eased = 1 - Math.pow(1 - k, 4);
      el.textContent = fmt(from + (to - from) * eased) + (suffix || '');
      if (k >= 1) clearInterval(el._timer);
    }, 16);
  }

  function growBars() {
    $$('.track > i[data-w]').forEach(function (bar) {
      var el = bar.closest('[data-panel-view]');
      if (el && el.classList.contains('hidden')) return;
      bar.style.width = bar.dataset.w + '%';
    });
  }

  /* ------------------------------ navigation ----------------------------- */

  function switchPanel(name) {
    $$('[data-panel]').forEach(function (btn) {
      var active = btn.dataset.panel === name;
      btn.classList.toggle('nav-item-active', active && btn.classList.contains('nav-item'));
      btn.classList.toggle('tab-active', active && btn.classList.contains('tab'));
    });

    $$('[data-panel-view]').forEach(function (panel) {
      var active = panel.dataset.panelView === name;
      panel.classList.toggle('hidden', !active);
      if (active) {
        Array.prototype.forEach.call(panel.children, function (child, i) {
          child.style.animation = 'none';
          void child.offsetHeight;
          child.style.animation = 'rise .5s cubic-bezier(.2,.8,.2,1) both';
          child.style.animationDelay = (i * 55) + 'ms';
        });
      }
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (name === 'home') renderHome();
    growBars();
  }

  $$('[data-panel]').forEach(function (btn) {
    btn.addEventListener('click', function () { switchPanel(btn.dataset.panel); });
  });

  /* -------------------------------- home -------------------------------- */

  function scoreValue() {
    return Math.round(data.score.parts.reduce(function (sum, p) { return sum + p.weight * p.pct; }, 0));
  }

  function renderHome() {
    var hour = new Date().getHours();
    var greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    var greetingEl = $('#greeting');
    if (greetingEl) greetingEl.textContent = greet;

    // score ring
    var score = scoreValue();
    var arc = $('#ring-arc');
    countUp($('#score'), score);
    if (arc) arc.setAttribute('stroke-dashoffset', String(578 * (1 - score / 100)));
    var msg = $('#score-msg');
    if (msg) msg.textContent = score >= 80 ? 'Excellent' : score >= 60 ? 'Good, keep going' : 'Needs a push';

    var breakdown = $('#breakdown');
    if (breakdown) {
      var colors = ['var(--a3)', 'var(--a1)', 'var(--a2)', 'var(--a4)', 'var(--good)'];
      breakdown.innerHTML = data.score.parts.map(function (p, i) {
        return '<div>' +
          '<div class="flex items-center justify-between text-[12px]">' +
            '<span class="muted">' + p.label + '</span>' +
            '<b class="num">' + Math.round(p.weight * p.pct) + '/' + p.weight + '</b>' +
          '</div>' +
          '<div class="track mt-1 h-1.5"><i data-w="' + Math.round(p.pct * 100) + '" style="background:' + colors[i] + '"></i></div>' +
        '</div>';
      }).join('');
    }

    // steps
    var stepPct = Math.min(data.steps.current / data.steps.goal, 1);
    var left = Math.max(data.steps.goal - data.steps.current, 0);
    countUp($('#steps-value'), data.steps.current);
    var goalEl = $('#steps-goal');
    if (goalEl) goalEl.textContent = fmt(data.steps.goal);
    var leftPill = $('#steps-left');
    if (leftPill) leftPill.textContent = left ? fmt(left) + ' left' : 'Goal reached';
    var stepBar = $('#steps-bar');
    if (stepBar) stepBar.dataset.w = String(Math.round(stepPct * 100));

    renderWater();
    renderSleep();
    renderCalories();
    renderScreen();
  }

  function renderWater() {
    countUp($('#water-value'), data.water.current);
    var goal = $('#water-goal');
    if (goal) goal.textContent = fmt(data.water.goal);
    var bar = $('#water-bar');
    if (bar) bar.dataset.w = String(Math.min(100, Math.round((data.water.current / data.water.goal) * 100)));
    growBars();
  }

  function renderSleep() {
    var total = $('#sleep-total');
    if (total) total.textContent = data.sleep.total;
    var goal = $('#sleep-goal');
    if (goal) goal.textContent = data.sleep.goal;
    var stages = $('#sleep-stages');
    if (!stages) return;
    var colors = ['var(--muted)', 'var(--a4)', 'var(--a1)', 'var(--a2)'];
    stages.innerHTML = data.sleep.stages.map(function (s, i) {
      return '<div class="flex-1 rounded-full" style="height:' + s.pct * 1.6 + 'px;background:' + colors[i] + '" title="' + s.label + ' ' + s.pct + '%"></div>';
    }).join('');
  }

  function renderCalories() {
    countUp($('#cal-value'), data.calories.eaten);

    var goalEl = $('#cal-goal');
    if (goalEl) goalEl.textContent = fmt(data.calories.goal);
    var leftEl = $('#cal-left');
    if (leftEl) leftEl.textContent = fmt(Math.max(data.calories.goal - data.calories.eaten, 0)) + ' left';
    var arc = $('#cal-arc');
    if (arc) {
      var pct = Math.min(data.calories.eaten / data.calories.goal, 1);
      arc.setAttribute('stroke-dashoffset', String(1 - pct));
    }
    var macros = $('#macros');
    if (!macros) return;
    var colors = ['var(--a1)', 'var(--a2)', 'var(--a3)'];
    macros.innerHTML = data.calories.macros.map(function (m, i) {
      return '<div class="rounded-2xl bg-[var(--track)] p-2.5 text-center">' +
        '<p class="num text-base" style="color:' + colors[i] + '">' + m.grams + 'g</p>' +
        '<p class="muted text-[11px]">' + m.label + '</p></div>';
    }).join('');
  }

  function renderScreen() {
    var total = $('#screen-total');
    if (total) total.textContent = data.screen.total;
    var bars = $('#screen-bars');
    if (!bars) return;
    bars.innerHTML = data.screen.days.map(function (h) {
      return '<div class="flex-1 rounded-full bg-white/70" style="height:' + Math.round(h * 0.6) + 'px"></div>';
    }).join('');
    var apps = $('#screen-apps');
    if (apps) {
      apps.innerHTML = data.screen.apps.map(function (a) {
        return '<span class="pill bg-white/15 text-white">' + a.label + ' ' + a.time + '</span>';
      }).join('');
    }
  }

  $('#water-add')?.addEventListener('click', function () {
    if (data.water.current >= data.water.goal) {
      toast('Water goal reached for today');
      return;
    }
    data.water.current += 250;
    renderWater();
    toast('250 ml logged');
  });

  $('#streak-dismiss')?.addEventListener('click', function () {
    var card = $('#streak-card');
    if (card) card.remove();
  });

  /* -------------------------------- meals -------------------------------- */

  function renderFoods(query) {
    var list = $('#food-results');
    if (!list) return;
    var q = (query || '').trim().toLowerCase();
    var rows = data.foods.filter(function (f) { return !q || f[0].toLowerCase().indexOf(q) > -1; });

    list.innerHTML = rows.length
      ? rows.map(function (f) {
          return '<button type="button" class="flex w-full items-center justify-between gap-3 rounded-2xl bg-[var(--track)] px-3 py-2.5 text-left text-[13px] font-semibold transition hover:brightness-105" data-food="' + f[1] + '" data-name="' + f[0] + '">' +
            '<span>' + f[0] + '</span>' +
            '<span class="muted num">' + f[1] + ' kcal</span></button>';
        }).join('')
      : '<p class="muted text-[13px]">No match. Try “dal”, “roti” or “biryani”.</p>';
  }

  function renderMeals() {
    var log = $('#meal-log');
    if (!log) return;
    var total = data.meals.reduce(function (sum, m) { return sum + m.kcal; }, 0);
    var pill = $('#meal-kcal');
    if (pill) pill.textContent = fmt(total) + ' kcal';

    log.innerHTML = data.meals.map(function (m) {
      return '<div class="flex items-start justify-between gap-3 rounded-2xl bg-[var(--track)] px-3 py-2.5">' +
        '<div>' +
          '<p class="label">' + m.tag + '</p>' +
          '<p class="text-[13px] font-semibold">' + m.name + '</p>' +
        '</div>' +
        '<span class="num text-[13px] shrink-0">' + fmt(m.kcal) + '</span>' +
      '</div>';
    }).join('');
  }

  $('#food-q')?.addEventListener('input', function (e) { renderFoods(e.target.value); });

  $('#food-results')?.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-food]');
    if (!btn) return;
    data.meals.push({ tag: 'LATEST', name: btn.dataset.name, kcal: Number(btn.dataset.food) });
    data.calories.eaten += Number(btn.dataset.food);
    renderMeals();
    renderCalories();
    toast(btn.dataset.name + ' logged');
  });

  /* ------------------------------- health ------------------------------- */

  function renderMeds() {
    var list = $('#meds-list');
    if (!list) return;
    list.innerHTML = data.meds.map(function (m, i) {
      var done = m.taken;
      return '<div class="glass flex items-center gap-3 p-3.5">' +
        '<span class="icon-tile" style="color:' + (done ? 'var(--good)' : 'var(--a4)') + '"><span data-i="pill" class="block h-5 w-5"></span></span>' +
        '<div class="min-w-0 flex-1">' +
          '<p class="text-sm font-bold">' + m.name + '</p>' +
          '<p class="muted text-[12px]">' + m.time + ' · ' + m.rule + '</p>' +
        '</div>' +
        '<button type="button" class="chip ' + (done ? 'chip-active' : '') + '" data-med="' + i + '">' +
          (done ? '<span data-i="check" class="block h-3.5 w-3.5"></span>Taken' : 'Mark taken') +
        '</button>' +
      '</div>';
    }).join('');
    paintIcons(list);
  }

  $('#meds-list')?.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-med]');
    if (!btn) return;
    var med = data.meds[Number(btn.dataset.med)];
    med.taken = !med.taken;
    renderMeds();
    toast(med.taken ? med.name + ' marked taken' : med.name + ' marked not taken');
  });

  /* -------------------------------- coach ------------------------------- */

  function coachReply(text) {
    var t = text.toLowerCase();
    var left = Math.max(data.steps.goal - data.steps.current, 0);

    if (/(step|walk|exercise|workout|move)/.test(t)) {
      return 'You are ' + fmt(left) + ' steps from today’s goal. A 20-minute walk after your next meal is about 2,000 steps, so one walk plus a short evening loop closes it.';
    }
    if (/(water|drink|hydrat)/.test(t)) {
      return 'You are at ' + fmt(data.water.current) + ' ml of ' + fmt(data.water.goal) + ' ml. Keep the last 250 ml for your evening medicine, and stop there — more is not better for you.';
    }
    if (/(sleep|tired|night)/.test(t)) {
      return 'Last night was ' + data.sleep.total + ' against a goal of ' + data.sleep.goal + '. Your short nights line up with late screen time, so try charging the phone outside the room at 11 PM.';
    }
    if (/(sugar|diabet|hba1c|glucose)/.test(t)) {
      return 'Your HbA1c is 7.4 %, above the 5.6 % target. The three things that move it most: metformin at the same time daily, a walk after your biggest meal, and skipping sweet drinks. Never change a dose without your doctor.';
    }
    if (/(meal|food|eat|diet|calorie)/.test(t)) {
      return 'You have logged ' + fmt(data.calories.eaten) + ' of ' + fmt(data.calories.goal) + ' kcal. A plate that is half vegetables, a quarter dal or fish, and a quarter rice keeps you full inside the budget.';
    }
    if (/(screen|phone|scroll)/.test(t)) {
      return 'Screen time is ' + data.screen.total + ' today, and video is the biggest block. Setting a 30-minute limit on video apps after 10 PM is the smallest change with the biggest effect on your sleep.';
    }
    if (/(score|health score|how am i)/.test(t)) {
      return 'Your score is ' + scoreValue() + ' out of 100. Water (' + Math.round(data.score.parts[2].pct * 100) + ' %) and calorie balance (' + Math.round(data.score.parts[0].pct * 100) + ' %) are the two cheapest points to win today.';
    }
    return 'I can help with meals, water, steps, sleep, screen time and your medicines. Ask me one of those, or tap a suggestion below.';
  }

  function pushBubble(text, mine) {
    var log = $('#chat-log');
    if (!log) return;
    var el = document.createElement('div');
    el.className = 'bubble' + (mine ? ' bubble-me' : '');
    el.textContent = text;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
  }

  function sendChat(text) {
    var value = (text || '').trim();
    if (!value) return;
    pushBubble(value, true);
    var input = $('#chat-input');
    if (input) input.value = '';
    setTimeout(function () { pushBubble(coachReply(value), false); }, 450);
  }

  $('#chat-send')?.addEventListener('click', function () { sendChat($('#chat-input').value); });
  $('#chat-input')?.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      sendChat(e.target.value);
    }
  });
  $$('[data-ask]').forEach(function (btn) {
    btn.addEventListener('click', function () { sendChat(btn.dataset.ask); });
  });

  /* ----------------------------- leaderboard ---------------------------- */

  var RANGE = 'today';

  function renderBoard() {
    var rows = data.board[RANGE] || [];
    var top = rows.slice(0, 3);

    var podium = $('#podium');
    if (podium) {
      var order = [top[1], top[0], top[2]].filter(Boolean);
      var heights = { 0: 96, 1: 132, 2: 76 };
      podium.innerHTML = order.map(function (p, i) {
        var rank = rows.indexOf(p) + 1;
        return '<div class="flex w-1/3 flex-col items-center justify-end gap-2">' +
          '<span class="avatar !h-11 !w-11 !text-[15px]">' + p.name[0] + '</span>' +
          '<p class="text-[12px] font-bold">' + p.name + (p.you ? ' (you)' : '') + '</p>' +
          '<div class="flex w-full items-end justify-center rounded-t-2xl px-2 text-[11px] font-bold ' + (rank === 1 ? 'text-white' : '') + '" style="height:' + heights[i] + 'px;background:' + (rank === 1 ? 'var(--grad)' : 'var(--track)') + '">' +
            '<span class="pb-2">' + fmt(p.steps) + '</span>' +
          '</div></div>';
      }).join('');
    }

    var list = $('#board-list');
    if (list) {
      list.innerHTML = rows.map(function (p, i) {
        return '<div class="flex items-center gap-3 rounded-2xl px-3 py-2.5 ' + (p.you ? 'bg-[var(--track)]' : '') + '">' +
          '<span class="num w-5 text-[13px] muted">' + (i + 1) + '</span>' +
          '<span class="avatar !h-8 !w-8 !text-[12px]">' + p.name[0] + '</span>' +
          '<span class="flex-1 text-[13px] font-semibold">' + p.name + (p.you ? ' <span class="pill">you</span>' : '') + '</span>' +
          '<span class="num text-[13px]">' + fmt(p.steps) + '</span>' +
        '</div>';
      }).join('');
    }

    var challenge = data.board.challenge;
    var bar = $('#challenge-bar');
    if (bar) bar.dataset.w = String(Math.round((challenge.leaderSteps / challenge.goal) * 100));
    var txt = $('#challenge-text');
    if (txt) txt.textContent = challenge.leader + ' leads with ' + fmt(challenge.leaderSteps) + ' of ' + fmt(challenge.goal);

    var week = $('#week-bars');
    if (week) {
      week.innerHTML = data.board.weekly.map(function (h) {
        return '<div class="flex-1 rounded-full" style="height:' + Math.round(h * 1.3) + 'px;background:var(--grad)"></div>';
      }).join('');
    }
    var points = $('#week-points');
    if (points) countUp(points, data.board.weeklyPoints);

    growBars();
  }

  $$('[data-range]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      RANGE = btn.dataset.range;
      $$('[data-range]').forEach(function (b) { b.classList.toggle('seg-on', b === btn); });
      renderBoard();
    });
  });

  /* ------------------------------ onboarding ----------------------------- */

  var STEPS = ['login', 'profile', 'conditions', 'goal', 'companion', 'plan'];
  var step = -1;
  var planReady = false;
  var companion = 0;

  var PROFILE = {
    name: 'Rafi',
    age: 32,
    height: 172,
    weight: 78,
    target: 72,
    gender: 'Male',
    conditions: ['Diabetes'],
    goal: ''
  };

  function showStep(next) {
    step = next;

    STEPS.forEach(function (name, i) {
      var el = document.getElementById('step-' + name);
      if (!el) return;
      var on = i === next + 1;
      el.classList.toggle('hidden', !on);
      if (on) {
        el.style.animation = 'none';
        void el.offsetHeight;
        el.style.animation = 'rise .45s cubic-bezier(.2,.8,.2,1) both';
      }
    });

    var dots = document.getElementById('dots');
    if (dots) {
      dots.classList.toggle('opacity-0', next < 0);
      Array.prototype.forEach.call(dots.children, function (dot, i) {
        dot.classList.toggle('dot-on', next >= 0 && i === Math.min(next, 3));
      });
    }

    var nextBtn = document.getElementById('onb-next');
    var hint = document.getElementById('onb-hint');
    if (nextBtn) {
      nextBtn.classList.toggle('hidden', next < 0);
      nextBtn.textContent = next === 3 ? 'Build my plan' : next === 4 ? 'Open my dashboard' : 'Continue';
      nextBtn.disabled = next === 4 && !planReady;
    }
    if (hint) {
      hint.classList.toggle('hidden', next < 0);
      hint.textContent = next === 4 ? 'Your plan is ready' : 'Step ' + (next + 1) + ' of 4';
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function readProfile() {
    var name = (document.getElementById('ob-name').value || '').trim();
    if (!name) {
      toast('Add your name to continue');
      return false;
    }
    PROFILE.name = name;
    PROFILE.age = Number(document.getElementById('ob-age').value) || 30;
    PROFILE.height = Number(document.getElementById('ob-height').value) || 170;
    PROFILE.weight = Number(document.getElementById('ob-weight').value) || 70;
    PROFILE.target = Number(document.getElementById('ob-target').value) || PROFILE.weight;
    return true;
  }

  function planFor(p) {
    var male = p.gender !== 'Female';
    var bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (male ? 5 : -161);
    var calories = Math.round((bmr * 1.4) / 50) * 50;
    var losing = p.target && p.target < p.weight;
    if (losing) calories -= 400;
    calories = Math.max(1200, calories);

    var water = Math.round(Math.min(3000, p.weight * 30) / 100) * 100;

    var routine;
    if (p.conditions.indexOf('Heart condition') > -1) {
      routine = 'Short, gentle walks after meals, and fluids kept inside your ' + fmt(water) + ' ml daily limit.';
    } else if (p.conditions.indexOf('Diabetes') > -1) {
      routine = 'A 20-minute walk after your biggest meal, and no sweet drinks.';
    } else {
      routine = 'A 25-minute walk after breakfast, a balanced lunch, and a light dinner before 9 PM.';
    }

    if (losing) {
      routine += ' A 400 kcal daily gap takes you from ' + p.weight + ' kg to ' + p.target + ' kg in about ' + Math.round((p.weight - p.target) * 2.75) + ' weeks.';
    }

    return { calories: calories, steps: 8000, water: water, sleep: '7h 30m', routine: routine };
  }

  function buildPlan() {
    planReady = false;
    var nextBtn = document.getElementById('onb-next');
    if (nextBtn) nextBtn.disabled = true;

    document.getElementById('plan-blob').innerHTML = blob(companion);
    document.getElementById('plan-title').textContent = 'Building your plan…';
    document.getElementById('plan-sub').textContent = 'Reading your goals and conditions.';
    document.getElementById('plan-card').innerHTML = '';

    setTimeout(function () {
      var plan = planFor(PROFILE);
      var row = function (label, value) {
        return '<div class="flex items-center justify-between gap-3">' +
          '<span class="muted text-[13px]">' + label + '</span>' +
          '<b class="num text-sm">' + value + '</b></div>';
      };

      document.getElementById('plan-title').textContent = 'Your plan is ready';
      document.getElementById('plan-sub').textContent = 'Tuned for your goals and conditions.';
      document.getElementById('plan-card').innerHTML =
        row('Calories', fmt(plan.calories) + ' kcal') +
        row('Steps', fmt(plan.steps) + ' / day') +
        row('Water', fmt(plan.water) + ' ml') +
        row('Sleep', plan.sleep) +
        '<p class="muted border-t border-[var(--track)] pt-3 text-[12px] leading-relaxed">' + plan.routine + '</p>';

      planReady = true;
      if (nextBtn) nextBtn.disabled = false;
    }, 1400);
  }

  function renderCompanions() {
    var grid = document.getElementById('companion-grid');
    if (!grid) return;

    grid.innerHTML = CHARS.map(function (c, i) {
      return '<button type="button" class="glass p-3 text-center" data-companion="' + i + '">' +
        '<div class="mx-auto w-[84px]" data-comp-blob="' + i + '"></div>' +
        '<p class="mt-1 text-[15px] font-extrabold tracking-tight">' + c.name + '</p>' +
        '<span class="pill mt-1.5">' + ['Friendly', 'Calm', 'Warm', 'Mentor'][i] + '</span>' +
      '</button>';
    }).join('');

    $$('[data-comp-blob]').forEach(function (el) {
      el.innerHTML = blob(Number(el.dataset.compBlob));
    });

    markCompanion();
  }

  function markCompanion() {
    $$('[data-companion]').forEach(function (btn) {
      var on = Number(btn.dataset.companion) === companion;
      btn.style.outline = on ? '2px solid var(--a1)' : 'none';
      btn.style.outlineOffset = '2px';
    });
  }

  function finishOnboarding() {
    if (!planReady) return;

    var plan = planFor(PROFILE);
    var coach = CHARS[companion] || CHARS[0];

    data.user.name = PROFILE.name;
    data.steps.goal = plan.steps;
    data.water.goal = plan.water;
    data.calories.goal = plan.calories;

    var nameEl = document.getElementById('user-name');
    if (nameEl) nameEl.textContent = PROFILE.name;
    var avatar = document.getElementById('avatar-initial');
    if (avatar) avatar.textContent = PROFILE.name.charAt(0).toUpperCase();
    var coachName = document.getElementById('coach-name');
    if (coachName) coachName.textContent = coach.name;
    var coachBlob = document.getElementById('coach-blob');
    if (coachBlob) coachBlob.innerHTML = blob(companion);

    var log = document.getElementById('chat-log');
    if (log) {
      log.innerHTML = '';
      pushBubble('Hi ' + PROFILE.name + '! I am ' + coach.name + '. Your plan is set — ask me anything about meals, steps, water, sleep or your medicines.', false);
    }

    document.getElementById('welcome').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    switchPanel('home');
    renderHome();
    growBars();
    toast('Plan saved — welcome, ' + PROFILE.name);
  }

  document.getElementById('login-btn')?.addEventListener('click', function () { showStep(0); });
  document.getElementById('create-btn')?.addEventListener('click', function () { showStep(0); });

  document.getElementById('onb-next')?.addEventListener('click', function () {
    if (step === 0 && !readProfile()) return;
    if (step === 2) PROFILE.goal = (document.getElementById('ob-goal').value || '').trim();
    if (step === 3) {
      showStep(4);
      buildPlan();
      return;
    }
    if (step === 4) {
      finishOnboarding();
      return;
    }
    showStep(step + 1);
  });

  $$('[data-gender]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      PROFILE.gender = btn.dataset.gender;
      $$('[data-gender]').forEach(function (b) { b.classList.toggle('chip-active', b === btn); });
    });
  });

  $$('[data-condition]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var value = btn.dataset.condition;

      if (value === 'None') {
        PROFILE.conditions = [];
        $$('[data-condition]').forEach(function (b) { b.classList.toggle('chip-active', b === btn); });
        return;
      }

      var at = PROFILE.conditions.indexOf(value);
      if (at > -1) PROFILE.conditions.splice(at, 1);
      else PROFILE.conditions.push(value);

      $$('[data-condition]').forEach(function (b) {
        if (b.dataset.condition === 'None') b.classList.remove('chip-active');
        if (b.dataset.condition === value) b.classList.toggle('chip-active', at === -1);
      });
    });
  });

  $$('[data-fill]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var area = document.getElementById('ob-goal');
      if (area) area.value = btn.dataset.fill;
    });
  });

  document.getElementById('companion-grid')?.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-companion]');
    if (!btn) return;
    companion = Number(btn.dataset.companion);
    markCompanion();
  });

  /* --------------------------------- init ------------------------------- */

  paintIcons();
  $$('[data-blob]').forEach(function (el) { el.innerHTML = blob(0); });

  var nameEl = $('#user-name');
  if (nameEl) nameEl.textContent = data.user.name;
  var avatarEl = $('#avatar-initial');
  if (avatarEl) avatarEl.textContent = data.user.name[0];

  renderHome();
  renderFoods('');
  renderMeals();
  renderMeds();
  renderBoard();
  growBars();

  var heroBlob = document.getElementById('hero-blob');
  if (heroBlob) heroBlob.innerHTML = blob(0);
  renderCompanions();
  showStep(-1);

  pushBubble('Hi ' + data.user.name + '! I am Jessica, your companion. Ask me about meals, steps, water, sleep or your medicines.', false);
})();
