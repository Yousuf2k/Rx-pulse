// RxPulse — small vanilla JS layer for the demo screens.

(function () {
  var data = window.RXPULSE;

  /* ------------------------------ helpers ------------------------------ */

  var toastTimer = null;
  function showToast(message) {
    var toast = document.getElementById('toast');
    var text = document.getElementById('toast-text');
    if (!toast || !text) return;
    text.textContent = message;
    toast.classList.remove('opacity-0', 'translate-y-3');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.add('opacity-0', 'translate-y-3');
    }, 2400);
  }

  function format(n) {
    return n.toLocaleString('en-US');
  }

  function pendingCount() {
    return document.getElementById('review-card').dataset.confirmed === 'true' ? 0 : 1;
  }

  /* ------------------------------- doses ------------------------------- */

  function takenToday() {
    return data.doses.filter(function (d) { return d.status === 'taken'; }).length;
  }

  function todayPercent() {
    return Math.round((takenToday() / data.doses.length) * 100);
  }

  function dosesMarkup() {
    return data.doses.map(function (dose) {
      var actions;

      if (dose.status === 'pending') {
        actions =
          '<div class="flex items-center gap-2">' +
            '<button type="button" data-dose="' + dose.id + '" data-action="taken" class="rounded-lg bg-brand-600 px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-brand-700">Taken</button>' +
            '<button type="button" data-dose="' + dose.id + '" data-action="skipped" class="rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700">Skip</button>' +
          '</div>';
      } else if (dose.status === 'taken') {
        actions =
          '<div class="flex items-center gap-2">' +
            '<span class="badge bg-emerald-50 text-emerald-700">' +
              '<svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.6"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>' +
              'Taken' +
            '</span>' +
            '<button type="button" data-dose="' + dose.id + '" data-action="undo" class="text-[12px] font-medium text-slate-400 hover:text-slate-600">Undo</button>' +
          '</div>';
      } else {
        actions =
          '<div class="flex items-center gap-2">' +
            '<span class="badge bg-slate-100 text-slate-600">Skipped</span>' +
            '<button type="button" data-dose="' + dose.id + '" data-action="undo" class="text-[12px] font-medium text-slate-400 hover:text-slate-600">Undo</button>' +
          '</div>';
      }

      return (
        '<div class="flex flex-wrap items-center justify-between gap-3 py-3.5">' +
          '<div class="flex items-center gap-3">' +
            '<span class="w-[68px] shrink-0 text-[12px] font-semibold text-slate-400">' + dose.time + '</span>' +
            '<div>' +
              '<p class="text-sm font-semibold text-slate-800">' + dose.name +
                ' <span class="font-normal text-slate-400">' + dose.dose + '</span>' +
              '</p>' +
              '<p class="text-[12px] text-slate-500">' + dose.purpose + '</p>' +
            '</div>' +
          '</div>' +
          actions +
        '</div>'
      );
    }).join('');
  }

  function renderDoses() {
    var today = document.getElementById('today-doses');
    var meds = document.getElementById('meds-list');
    if (today) today.innerHTML = dosesMarkup();
    if (meds) meds.innerHTML = dosesMarkup();

    var taken = takenToday();
    var total = data.doses.length;

    setText('stat-doses', taken);
    setText('meds-taken', taken);
    setText('meds-doses-total', total);

    var next = data.doses.filter(function (d) { return d.status === 'pending'; })[0];
    var note = document.getElementById('stat-doses-note');
    if (note) {
      note.textContent = next
        ? 'Next: ' + next.name + ' at ' + next.time
        : (taken === total ? 'All doses logged for today' : 'All pending doses handled');
    }
  }

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function bindDoseActions(containerId) {
    var container = document.getElementById(containerId);
    if (!container) return;
    container.addEventListener('click', function (event) {
      var button = event.target.closest('[data-dose]');
      if (!button) return;

      var dose = data.doses.filter(function (d) { return d.id === button.dataset.dose; })[0];
      if (!dose) return;

      var action = button.dataset.action;
      if (action === 'undo') dose.status = 'pending';
      else dose.status = action;

      renderDoses();
      renderAdherence();

      if (action === 'taken') showToast(dose.name + ' marked as taken');
      else if (action === 'skipped') showToast(dose.name + ' marked as skipped');
      else showToast('Dose reopened');
    });
  }

  /* ---------------------------- adherence ---------------------------- */

  function renderAdherence() {
    var days = data.previousDays.slice();
    days.push({ day: 'Today', pct: todayPercent() });

    var chart = document.getElementById('week-chart');
    if (chart) {
      chart.innerHTML = days.map(function (item) {
        var low = item.pct <= 75;
        var height = Math.max(8, Math.round((item.pct / 100) * 120));
        var barClass = low ? 'bg-amber-400' : 'bg-brand-500';
        var labelClass = low ? 'text-amber-600' : 'text-brand-700';
        return (
          '<div class="flex flex-1 flex-col items-center justify-end gap-1.5" title="' + item.day + ': ' + item.pct + '%">' +
            '<span class="text-[11px] font-semibold ' + labelClass + '">' + item.pct + '%</span>' +
            '<div class="w-full max-w-[38px] rounded-t-lg ' + barClass + '" style="height:' + height + 'px"></div>' +
            '<span class="text-[11px] text-slate-400">' + item.day + '</span>' +
          '</div>'
        );
      }).join('');
    }

    var average = Math.round(
      days.reduce(function (sum, item) { return sum + item.pct; }, 0) / days.length
    );

    setText('stat-adherence', average);
    setText('meds-adherence', average);
    setText('week-average', average + '%');
  }

  /* ---------------------------- hydration ---------------------------- */

  function renderHydration() {
    var h = data.hydration;
    var pct = Math.min(100, Math.round((h.currentMl / h.limitMl) * 100));

    setText('water-amount', format(h.currentMl));
    setText('water-target', format(h.limitMl));
    setText('stat-water', format(h.currentMl));

    var bar = document.getElementById('water-bar');
    if (bar) {
      bar.style.width = pct + '%';
      bar.className = 'h-2 rounded-full transition-all duration-300 ' +
        (h.currentMl >= h.limitMl ? 'bg-amber-400' : 'bg-cyan-500');
    }

    var note = document.getElementById('water-note');
    var noteText = document.getElementById('water-note-text');
    if (!note || !noteText) return;

    if (h.currentMl >= h.limitMl) {
      note.className = 'mt-4 flex items-start gap-2 rounded-xl bg-amber-100 px-3.5 py-3 text-[12px] leading-relaxed text-amber-900';
      noteText.textContent = 'You have reached your 1,500 mL fluid limit for today. Adding more is not recommended for your condition.';
    } else {
      note.className = 'mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-3 text-[12px] leading-relaxed text-amber-900';
      noteText.textContent = h.note;
    }
  }

  function addWater(amount) {
    var h = data.hydration;
    if (amount > 0 && h.currentMl >= h.limitMl) {
      showToast('Daily fluid limit reached (1,500 mL)');
      return;
    }
    h.currentMl = Math.max(0, Math.min(h.limitMl, h.currentMl + amount));
    renderHydration();
    showToast(amount > 0 ? 'Logged ' + amount + ' mL of water' : 'Water log cleared');
  }

  /* ------------------------------ steps ------------------------------ */

  function renderSteps() {
    var s = data.steps;
    var pct = Math.min(100, Math.round((s.current / s.goal) * 100));
    setText('steps-amount', format(s.current));
    setText('stat-steps', format(s.current));
    var bar = document.getElementById('steps-bar');
    if (bar) bar.style.width = pct + '%';
  }

  /* ------------------------------- sleep ------------------------------- */

  function duration(minutes) {
    var h = Math.floor(minutes / 60);
    var m = Math.round(minutes % 60);
    if (h === 0) return m + 'm';
    return m === 0 ? h + 'h' : h + 'h ' + (m < 10 ? '0' + m : m) + 'm';
  }

  function renderSleep() {
    var s = data.sleep;
    s.week[s.week.length - 1].minutes = s.lastNightMinutes;

    var total = s.lastNightMinutes;
    var diff = s.goalMinutes - total;

    setText('sleep-total', duration(total));

    var delta = document.getElementById('sleep-delta');
    if (delta) {
      if (diff > 0) {
        delta.textContent = duration(diff) + ' below goal';
        delta.className = 'badge bg-amber-100 text-amber-800';
      } else {
        delta.textContent = diff === 0 ? 'On goal' : duration(-diff) + ' above goal';
        delta.className = 'badge bg-emerald-100 text-emerald-700';
      }
    }

    var bar = document.getElementById('sleep-bar');
    if (bar) bar.style.width = Math.min(100, Math.round((total / s.goalMinutes) * 100)) + '%';

    var note = document.getElementById('sleep-note');
    if (note) note.textContent = 'Goal ' + duration(s.goalMinutes) + ' · quality: ' + s.quality;

    var chart = document.getElementById('sleep-chart');
    if (chart) {
      chart.innerHTML = s.week.map(function (item) {
        var short = item.minutes < 420;
        var height = Math.max(10, Math.round((item.minutes / 480) * 100));
        return (
          '<div class="flex flex-1 flex-col items-center justify-end gap-1.5" title="' + item.day + ': ' + duration(item.minutes) + '">' +
            '<span class="text-[10px] font-semibold ' + (short ? 'text-amber-600' : 'text-indigo-600') + '">' + duration(item.minutes) + '</span>' +
            '<div class="w-full max-w-[34px] rounded-t-lg ' + (short ? 'bg-amber-400' : 'bg-indigo-500') + '" style="height:' + height + 'px"></div>' +
            '<span class="text-[10px] text-slate-400">' + item.day + '</span>' +
          '</div>'
        );
      }).join('');
    }

    var totalMinutes = s.week.reduce(function (sum, item) { return sum + item.minutes; }, 0);
    setText('sleep-average', duration(Math.round(totalMinutes / s.week.length)));
    setText('short-nights', s.week.filter(function (item) { return item.minutes < 420; }).length);
  }

  function changeSleep(amount) {
    var s = data.sleep;
    s.lastNightMinutes = Math.max(0, Math.min(720, s.lastNightMinutes + amount));
    renderSleep();
    showToast('Last night logged as ' + duration(s.lastNightMinutes));
  }

  /* ---------------------------- screen time ---------------------------- */

  function renderScreen() {
    var s = data.screen;

    setText('screen-total', duration(s.todayMinutes));
    setText('screen-average', duration(s.weekAverageMinutes));

    var diff = s.todayMinutes - s.goalMinutes;
    var delta = document.getElementById('screen-delta');
    if (delta) {
      if (diff > 0) {
        delta.textContent = duration(diff) + ' over goal';
        delta.className = 'badge bg-rose-100 text-rose-700';
      } else {
        delta.textContent = diff === 0 ? 'On goal' : duration(-diff) + ' under goal';
        delta.className = 'badge bg-emerald-100 text-emerald-700';
      }
    }

    var bar = document.getElementById('screen-bar');
    if (bar) bar.style.width = Math.min(100, Math.round((s.todayMinutes / s.goalMinutes) * 100)) + '%';

    var list = document.getElementById('screen-breakdown');
    if (!list) return;

    var max = Math.max.apply(null, s.categories.map(function (c) { return c.minutes; }));
    list.innerHTML = s.categories.map(function (c) {
      return (
        '<li>' +
          '<div class="flex items-center justify-between text-[13px]">' +
            '<span class="font-medium text-slate-700">' + c.label + '</span>' +
            '<span class="text-slate-500">' + duration(c.minutes) + '</span>' +
          '</div>' +
          '<div class="mt-1.5 h-1.5 w-full rounded-full bg-slate-100">' +
            '<div class="h-1.5 rounded-full bg-violet-400" style="width:' + Math.round((c.minutes / max) * 100) + '%"></div>' +
          '</div>' +
        '</li>'
      );
    }).join('');
  }

  /* ---------------------------- documents ---------------------------- */

  function renderDocuments() {
    var list = document.getElementById('documents-list');
    if (!list) return;

    list.innerHTML = data.documents.map(function (doc) {
      var badge = doc.status === 'review'
        ? '<span class="badge bg-amber-100 text-amber-800">Needs review</span>'
        : '<span class="badge bg-emerald-50 text-emerald-700">Saved</span>';

      return (
        '<li class="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">' +
          '<div class="flex items-center gap-3">' +
            '<span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">' +
              '<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">' +
                '<path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h4M7 21h10a2 2 0 002-2V7.5L14.5 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/>' +
              '</svg>' +
            '</span>' +
            '<div>' +
              '<p class="text-sm font-semibold text-slate-800">' + doc.name + '</p>' +
              '<p class="text-[12px] text-slate-500">' + doc.type + ' · ' + doc.source + ' · ' + doc.date + '</p>' +
            '</div>' +
          '</div>' +
          badge +
        '</li>'
      );
    }).join('');
  }

  /* ------------------------- review / confirm ------------------------- */

  var checkbox = document.getElementById('confirm-check');
  var confirmBtn = document.getElementById('confirm-btn');

  if (checkbox && confirmBtn) {
    checkbox.addEventListener('change', function () {
      confirmBtn.disabled = !checkbox.checked;
    });

    confirmBtn.addEventListener('click', function () {
      var card = document.getElementById('review-card');
      card.dataset.confirmed = 'true';

      var status = document.getElementById('review-status');
      status.textContent = 'Saved to your record';
      status.className = 'badge bg-emerald-100 text-emerald-700';

      var gate = document.getElementById('confirm-gate');
      gate.className = 'flex flex-wrap items-center gap-2 border-t border-slate-100 bg-emerald-50/60 px-5 py-4 text-[13px] font-medium text-emerald-800 sm:px-6';
      gate.innerHTML =
        '<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4">' +
          '<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>' +
        '</svg>' +
        '<span>Checked and saved by you on 3 Dec 2026. Your medicine schedule and tracking now use these values.</span>';

      var doc = data.documents.filter(function (d) { return d.id === 'doc1'; })[0];
      if (doc) doc.status = 'saved';
      renderDocuments();

      var banner = document.getElementById('pending-banner');
      if (banner) banner.remove();

      updatePendingBadges();
      showToast('Report saved — nothing was stored before your confirmation');
    });
  }

  function updatePendingBadges() {
    var badges = document.querySelectorAll('.js-pending-badge');
    var count = pendingCount();
    badges.forEach(function (badge) {
      if (count === 0) {
        badge.remove();
      } else {
        badge.textContent = count;
      }
    });
  }

  /* ----------------------------- navigation ----------------------------- */

  var navButtons = document.querySelectorAll('[data-panel]');
  var panels = document.querySelectorAll('[data-panel-view]');

  function switchPanel(name) {
    navButtons.forEach(function (btn) {
      btn.classList.toggle('nav-tab-active', btn.dataset.panel === name);
    });
    panels.forEach(function (panel) {
      panel.classList.toggle('hidden', panel.dataset.panelView !== name);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  navButtons.forEach(function (btn) {
    btn.addEventListener('click', function () { switchPanel(btn.dataset.panel); });
  });

  document.querySelectorAll('[data-goto]').forEach(function (btn) {
    btn.addEventListener('click', function () { switchPanel(btn.dataset.goto); });
  });

  /* ------------------------------- misc ------------------------------- */

  document.getElementById('water-add-250')?.addEventListener('click', function () { addWater(250); });
  document.getElementById('water-add-500')?.addEventListener('click', function () { addWater(500); });
  document.getElementById('water-reset')?.addEventListener('click', function () { addWater(-250); });

  document.getElementById('steps-add-500')?.addEventListener('click', function () {
    data.steps.current += 500;
    renderSteps();
    showToast('Added 500 steps');
  });
  document.getElementById('steps-add-1000')?.addEventListener('click', function () {
    data.steps.current += 1000;
    renderSteps();
    showToast('Added 1,000 steps');
  });

  document.getElementById('upload-demo')?.addEventListener('click', function () {
    showToast('Demo preview — PDF upload is not connected to a server yet');
  });

  document.getElementById('sleep-add')?.addEventListener('click', function () { changeSleep(30); });
  document.getElementById('sleep-sub')?.addEventListener('click', function () { changeSleep(-30); });

  var hour = new Date().getHours();
  var greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  setText('greeting', greeting + ', ' + data.user.firstName);

  /* ------------------------------- init ------------------------------- */

  var reviewCard = document.getElementById('review-card');
  if (reviewCard) reviewCard.dataset.confirmed = 'false';

  bindDoseActions('today-doses');
  bindDoseActions('meds-list');
  renderDoses();
  renderAdherence();
  renderHydration();
  renderSteps();
  renderSleep();
  renderScreen();
  renderDocuments();
})();
