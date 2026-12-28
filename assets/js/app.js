// The interface: views, navigation, dialogs and inputs.
// Views are rebuilt from state, so changing the language or reloading loses nothing.
(function (NP) {
  "use strict";

  const C = NP.content, E = NP.engine, U = C.UI, S = NP.store;
  const $ = (id) => document.getElementById(id);

  let state = E.blankState();
  const ui = {
    month: null,             // month shown in the calendar: { y, m }
    pdf: { status: "idle", url: null, name: "" },
    routeFocus: false
  };

  const lang = () => state.lang;
  const t = (l, vars) => (vars ? E.fill(l, vars) : l)[state.lang];

  // ---------------------------------------------------------------- DOM

  /** Create an element. User text is always inserted as text, never as markup. */
  function h(tag, props, ...children) {
    const node = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else if (k === "value") node.value = v;
      else if (k === "checked" || k === "disabled") node[k] = v;
      else node.setAttribute(k, v === true ? "" : v);
    });
    children.flat().forEach((c) => { if (c !== null && c !== undefined && c !== false) node.append(c); });
    return node;
  }

  function mark() {
    const NS = "http://www.w3.org/2000/svg";
    const make = (tag, attrs) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
    const svg = make("svg", { viewBox: "0 0 24 24", class: "mark", "aria-hidden": "true" });
    svg.append(make("circle", { cx: 12, cy: 12, r: 11 }), make("path", { d: "M6.8 7C10.5 10.8 13.6 14 17.4 17.2M17 6.4C13.4 10.6 10.6 13.2 6.4 17.4" }));
    return svg;
  }

  const button = (label, onclick, cls, extra) => h("button", Object.assign({ type: "button", class: cls || "btn", onclick }, extra), t(label));
  const say = (text) => { $("live").textContent = text; };

  /** Growing single- or multi-line field that writes straight into the state. */
  function field(label, value, oninput, o) {
    const opts = Object.assign({ max: E.TEXT_MAX, rows: 1 }, o);
    const input = h("textarea", { rows: opts.rows, maxlength: opts.max, value, autocomplete: "off", name: opts.name, required: opts.required,
      "aria-describedby": opts.describedby,
      oninput: () => { if (opts.oneLine) input.value = input.value.replace(/\s*\n\s*/g, " "); grow(input); oninput(input.value); } });
    return h("label", { class: "field" }, h("span", { class: "meta" }, label), input);
  }

  function grow(area) {
    area.style.height = "auto";
    if (area.scrollHeight) area.style.height = area.scrollHeight + 1 + "px";
  }

  // ---------------------------------------------------------------- state

  function persist() {
    const before = S.isAvailable();
    if (S.save(state) !== before) renderFooter();
  }

  function answer(key, value) {
    state.answers = E.setAnswer(state.answers, key, value);
    persist();
  }

  function clearPdf() {
    if (ui.pdf.url) URL.revokeObjectURL(ui.pdf.url);
    ui.pdf = { status: "idle", url: null, name: "" };
  }

  /** Remove the plan but keep the language. */
  function startNew() {
    clearPdf();
    ui.month = null;
    state = E.blankState(lang());
    persist();
    go("q1");
  }

  // ---------------------------------------------------------------- routes

  const route = () => location.hash.replace(/^#/, "");

  function go(name) {
    ui.routeFocus = true;
    if (route() === name) render(); else location.hash = name;
  }

  function render() {
    const name = route(), now = E.today();
    let view;
    const q = /^q([1-8])$/.exec(name);
    if (q) {
      const open = Math.min(E.firstIncomplete(state.answers, now), 8);
      if (+q[1] > open) { location.replace("#q" + open); return; }
      state.step = +q[1];
      persist();
      view = question(state.step);
    } else if (name === "choose") {
      const pick = E.firstIncomplete(state.answers, now) === 9 && E.pickType(state.answers);
      if (!pick || pick.type) { location.replace("#"); return; }
      view = tie(pick.leaders);
    } else if (name === "plan") {
      if (!state.plan) { location.replace("#"); return; }
      view = result();
    } else if (name === "how") view = how();
    else if (name === "method") view = method();
    else if (name === "data") view = data();
    else view = landing();

    document.documentElement.lang = lang();
    document.title = t(U.docTitle);
    renderHeader();
    renderFooter();
    $("main").replaceChildren(...[].concat(view));
    document.querySelectorAll("textarea").forEach(grow);
    if (ui.routeFocus) {
      ui.routeFocus = false;
      window.scrollTo(0, 0);
      const heading = document.querySelector("main h1");
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
    }
  }

  function setLang(code) {
    if (code === lang()) return;
    state.lang = code;
    persist();
    clearPdf(); // the file on offer is in the previous language
    const y = window.scrollY;
    render();
    window.scrollTo(0, y);
    document.querySelector(`.lang [lang="${code}"]`).focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- frame

  function renderHeader() {
    const option = (code) => h("button", { type: "button", lang: code, "aria-pressed": String(lang() === code), onclick: () => setLang(code) }, code.toUpperCase());
    $("top").replaceChildren(
      h("a", { class: "brand meta", href: "#", onclick: () => { ui.routeFocus = true; } }, t(U.brand)),
      h("div", { class: "lang", role: "group", "aria-label": t(U.langLabel) }, option("ru"), h("span", { "aria-hidden": "true" }, "/"), option("en"))
    );
    $("skip").textContent = t(U.toContent);
  }

  function renderFooter() {
    const link = (label, to) => h("button", { type: "button", class: "link", onclick: () => go(to) }, t(label));
    const ok = S.isAvailable();
    $("bottom").replaceChildren(
      h("p", { class: "storage" + (ok ? "" : " warn"), role: ok ? null : "alert" }, t(ok ? U.footerStorage : U.storageOff)),
      h("nav", {}, link(U.linkHow, "how"), link(U.linkMethod, "method"), link(U.linkData, "data"),
        button(U.deleteCta, askDelete, "link"))
    );
  }

  // ---------------------------------------------------------------- dialogs

  /** Show a question with buttons. Resolves with the chosen value, or null when dismissed. */
  function ask(text, choices, extra) {
    return new Promise((resolve) => {
      let picked = null;
      const box = h("dialog", { "aria-labelledby": "ask" },
        h("p", { class: "ask", id: "ask" }, text), extra,
        h("div", { class: "row" }, choices.map((c) => button(c.label, () => {
          if (c.run) { c.run(); return; }
          picked = c.value;
          box.close();
        }, c.plain ? "btn plain" : "btn"))));
      box.addEventListener("close", () => { box.remove(); resolve(picked); });
      document.body.append(box);
      box.showModal();
    });
  }

  async function askReset() {
    const yes = await ask(t(U.resetText), [{ label: U.cancel, value: false, plain: true }, { label: U.restart, value: true }]);
    if (yes) startNew();
  }

  async function askDelete() {
    const yes = await ask(t(U.deleteText), [{ label: U.cancel, value: false, plain: true }, { label: U.deleteConfirm, value: true }]);
    if (!yes) return;
    clearPdf();
    ui.month = null;
    state = E.blankState(lang());
    S.clear();
    go("");
  }

  // ---------------------------------------------------------------- landing

  function landing() {
    const started = E.hasAnswers(state.answers);
    let act;
    if (state.plan) {
      act = h("div", { class: "landing-act prompt" }, h("p", {}, t(U.finished)),
        h("div", { class: "row" }, button(U.openPlan, () => go("plan")), button(U.createNew, askReset, "btn plain")));
    } else if (started) {
      act = h("div", { class: "landing-act prompt" }, h("p", {}, t(U.unfinished)),
        h("div", { class: "row" }, button(U.resume, () => go("q" + Math.min(state.step, E.firstIncomplete(state.answers, E.today()), 8))),
          button(U.restart, startNew, "btn plain")));
    } else {
      act = h("div", { class: "landing-act" }, button(U.cta, () => go("q1")), h("p", { class: "meta" }, t(U.underCta)));
    }
    return h("section", { class: "landing" },
      h("span", { class: "ghost", "aria-hidden": "true" }, "2027"),
      h("h1", {}, h("span", {}, t(U.h1a) + " "), h("em", {}, t(U.h1b))),
      h("div", { class: "landing-copy" }, h("p", { class: "intro" }, t(U.intro)), h("p", {}, t(U.body)), act));
  }

  // ---------------------------------------------------------------- questions

  function optionsFor(n) {
    if (n === 1) return C.AREAS;
    if (n === 2) return C.AREAS.find((a) => a.id === state.answers.q1).goals.concat({ id: C.CUSTOM, label: C.CUSTOM_LABEL });
    return C.QUESTIONS[n - 1].options;
  }

  /** Radio rows for a single answer, checkbox rows for multiple answers. */
  function choices(name, options, selected, onpick, extra, multiple) {
    const slots = {};
    let current = selected;
    const sync = () => {
      const active = multiple ? current : [current];
      Object.entries(slots).forEach(([k, slot]) => {
        const content = active.includes(k) && extra ? extra(k) : null;
        slot.replaceChildren(...(content ? [content] : []));
        slot.querySelectorAll("textarea").forEach(grow);
      });
    };
    const rows = options.map((o) => {
      const id = `${name}-${o.id}`;
      const input = h("input", { type: multiple ? "checkbox" : "radio", name, id, value: o.id,
        checked: multiple ? selected.includes(o.id) : selected === o.id,
        onchange: () => {
          if (multiple) {
            const picked = current.includes(o.id) ? current.filter((x) => x !== o.id) : current.concat(o.id);
            current = options.filter((x) => picked.includes(x.id)).map((x) => x.id);
          } else current = o.id;
          onpick(current);
          sync();
        } });
      slots[o.id] = h("div", { class: "opt-extra" });
      return h("div", { class: "opt" }, input,
        h("label", { for: id }, mark(), h("span", { class: "opt-text" }, t(o.label), o.note ? h("small", {}, t(o.note)) : null)), slots[o.id]);
    });
    sync();
    return h("div", { class: "opts" }, rows);
  }

  function question(n) {
    const q = C.QUESTIONS[n - 1], key = q.key;
    const next = h("button", { type: "submit", class: "btn" }, t(n === 8 ? U.getPlan : U.next));
    const refresh = () => { next.disabled = !E.isAnswered(state.answers, n, E.today()); };
    const set = (k) => (v) => { answer(k, v); refresh(); };
    const over = n === 3 && E.today() > E.LAST_DAY;

    const extra = (id) => {
      if (n === 2 && id === C.CUSTOM) return customGoal(set("q2custom"));
      if (n === 2) return field(t(U.detailLabel), state.answers.q2detail, set("q2detail"), { max: E.DETAIL_MAX, oneLine: true, name: "q2detail" });
      if (n === 3 && id === "date" && !over) return calendar(set("q3date"));
      if (n === 5 && id === "other") return field(t(U.otherLabel), state.answers.q5detail, set("q5detail"), { max: E.DETAIL_MAX, oneLine: true, name: "q5detail" });
      if (n === 6 && id === "lt1") return minutes(set("q6limit"));
      return null;
    };

    const form = h("form", { novalidate: true, onsubmit: (e) => { e.preventDefault(); if (!next.disabled) advance(n); } },
      h("fieldset", {},
        h("legend", {}, h("h1", {}, t(q.title))),
        h("p", { class: "hint" }, t(over ? U.yearOver : q.hint)),
        choices(key, optionsFor(n), state.answers[key], set(key), extra, n === 5)),
      h("div", { class: "nav" }, button(U.back, () => go(n === 1 ? "" : "q" + (n - 1)), "btn plain"), next));
    refresh();

    const two = (x) => String(x).padStart(2, "0");
    return h("section", { class: "question" },
      h("div", { class: "q-meta meta" }, h("span", {}, t(U.questionOf, { n })), h("span", { "aria-hidden": "true" }, `${two(n)}—08`)),
      h("div", { class: "progress", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 8, "aria-valuenow": n, "aria-label": t(U.questionOf, { n }) },
        h("i", { style: `width:${n * 12.5}%` })),
      h("div", { class: "q-grid" }, h("div", { class: "numeral", "aria-hidden": "true" }, two(n)), form));
  }

  function customGoal(set) {
    const left = h("span", {});
    const count = (v) => { left.textContent = t(U.charsLeft, { n: E.GOAL_MAX - v.length }); };
    count(state.answers.q2custom);
    return h("div", {},
      field(t(U.customLabel), state.answers.q2custom, (v) => { set(v); count(v); }, { max: E.GOAL_MAX, oneLine: true, required: true, describedby: "custom-note", name: "q2custom" }),
      h("p", { class: "under", id: "custom-note" }, h("span", {}, t(U.customRequired)), left));
  }

  function minutes(set) {
    const error = h("p", { class: "error", id: "limit-error", role: "alert" });
    const check = () => { error.textContent = E.isLimitOk(state.answers.q6limit) ? "" : t(U.limitError); };
    const input = h("input", { type: "text", inputmode: "numeric", maxlength: 3, value: state.answers.q6limit, name: "q6limit", autocomplete: "off", "aria-describedby": "limit-error",
      oninput: () => { set(input.value.trim()); check(); } });
    check();
    return h("div", {}, h("label", { class: "field" }, h("span", { class: "meta" }, t(U.limitLabel)), input), error);
  }

  /** Calendar limited to the days from today to 31 December 2027. */
  function calendar(set) {
    const now = E.today(), first = E.parts(now), last = E.parts(E.LAST_DAY);
    const index = (p) => p.y * 12 + p.m - 1, at = (i) => ({ y: Math.floor(i / 12), m: (i % 12) + 1 });
    const chosen = E.parts(state.answers.q3date);
    const clamp = (i) => Math.max(index(first), Math.min(index(last), i));
    if (!ui.month) ui.month = at(clamp(index(chosen || first)));
    const box = h("div", { class: "cal" });

    const move = (i) => { ui.month = at(clamp(i)); draw(); };
    function draw(focusDate) {
      const i = index(ui.month), { y, m } = ui.month, picked = state.answers.q3date;
      const months = C.MONTHS[lang()];
      const select = h("select", { "aria-label": t(U.monthLabel), onchange: () => { move(+select.value); box.querySelector("select").focus(); } });
      for (let k = index(first); k <= index(last); k++) select.append(h("option", { value: k }, `${months[at(k).m - 1]} ${at(k).y}`));
      select.value = i;
      const arrow = (label, sign, step, off) => h("button", { type: "button", "aria-label": t(label), disabled: off,
        onclick: () => { move(i + step); const b = box.querySelector(`[data-step="${step}"]`); (b.disabled ? box.querySelector("select") : b).focus(); }, "data-step": step }, sign);
      const count = E.daysInMonth(y, m), days = [];
      const firstOpen = Array.from({ length: count }, (_, d) => E.iso(y, m, d + 1)).find((d) => E.isAllowedDate(d, now));
      const stop = picked && picked.startsWith(E.iso(y, m, 1).slice(0, 7)) && E.isAllowedDate(picked, now) ? picked : firstOpen;
      for (let d = 1; d <= count; d++) {
        const date = E.iso(y, m, d);
        days.push(h("button", { type: "button", "data-date": date, "aria-label": E.formatDate(date, lang()), "aria-pressed": String(date === picked),
          disabled: !E.isAllowedDate(date, now), tabindex: date === (focusDate || stop) ? 0 : -1, style: d === 1 ? `grid-column:${E.weekday(date) + 1}` : null,
          onclick: () => { set(date); draw(date); box.querySelector(`[data-date="${date}"]`).focus(); } }, String(d)));
      }
      const bad = picked && !E.isAllowedDate(picked, now);
      box.replaceChildren(
        h("span", { class: "meta" }, t(U.dateLabel)),
        h("div", { class: "cal-head" }, arrow(U.prevMonth, "←", -1, i <= index(first)), select, arrow(U.nextMonth, "→", 1, i >= index(last))),
        h("div", { class: "cal-grid", onkeydown: keys }, C.WEEKDAYS[lang()].map((w) => h("span", { class: "meta", "aria-hidden": "true" }, w)), days),
        h("p", { class: "under" }, bad ? h("span", { class: "error", role: "alert" }, t(U.dateInvalid)) : picked ? t(U.dateChosen, { d: E.formatDate(picked, lang()) }) : t(U.dateRange)));
    }
    function keys(e) {
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      const from = e.target.dataset.date;
      if (!step || !from) return;
      e.preventDefault();
      const to = E.addDays(from, step);
      if (!E.isAllowedDate(to, now)) return;
      ui.month = at(index(E.parts(to)));
      draw(to);
      box.querySelector(`[data-date="${to}"]`).focus();
    }
    draw();
    return box;
  }

  function advance(n) {
    if (n < 8) { go("q" + (n + 1)); return; }
    // A saved date may have expired since it was chosen.
    const open = E.firstIncomplete(state.answers, E.today());
    if (open < 9) { ui.month = null; go("q" + open); return; }
    const pick = E.pickType(state.answers);
    if (pick.type) finish(pick.type); else go("choose");
  }

  /** Only reached when the leaders tie and neither Q5 nor Q4 decides. */
  function tie(leaders) {
    const next = h("button", { type: "submit", class: "btn" }, t(U.getPlan));
    if (!leaders.includes(state.tieChoice)) state.tieChoice = null;
    next.disabled = !state.tieChoice;
    const options = leaders.map((type) => ({ id: type, label: { ru: `${C.TEMPLATES[type].name} — ${C.TEMPLATES[type].title.ru}`, en: `${C.TEMPLATES[type].name} — ${C.TEMPLATES[type].title.en}` }, note: C.TEMPLATES[type].short }));
    return h("section", { class: "question" },
      h("div", { class: "q-grid" }, h("div", {}),
        h("form", { onsubmit: (e) => { e.preventDefault(); if (state.tieChoice) finish(state.tieChoice); } },
          h("fieldset", {}, h("legend", {}, h("h1", {}, t(U.tieTitle))), h("p", { class: "hint" }, t(U.tieHint)),
            choices("tie", options, state.tieChoice, (id) => { state.tieChoice = id; persist(); next.disabled = false; })),
          h("div", { class: "nav" }, button(U.back, () => go("q8"), "btn plain"), next))));
  }

  async function finish(type) {
    const old = state.plan;
    if (old && old.type !== type) {
      const box = h("div", { class: "pdf-state" });
      const yes = await ask(t(U.changeText, { t: `${C.TEMPLATES[type].name} — ${C.TEMPLATES[type].title[lang()]}` }), [
        { label: U.changeSave, plain: true, run: () => download([box]) },
        { label: U.cancel, value: false, plain: true },
        { label: U.changeConfirm, value: true }
      ], box);
      if (!yes) return;
      state.work = E.workForNewType(state.work);
    }
    clearPdf();
    state.plan = E.makePlan(old, state.answers, type, E.today());
    persist();
    go("plan");
  }

  // ---------------------------------------------------------------- PDF

  /** Create the file and offer it. I never claim that it was saved: the browser does not tell me. */
  async function download(boxes) {
    if (ui.pdf.status === "busy") return;
    const plan = state.plan;
    clearPdf();
    ui.pdf.status = "busy";
    showPdf(boxes);
    try {
      await new Promise((r) => setTimeout(r, 30)); // let the status appear first
      const blob = await NP.planner.build(plan, state.work, lang());
      ui.pdf = { status: "ready", url: URL.createObjectURL(blob), name: E.fileName(plan.type) };
      const a = h("a", { href: ui.pdf.url, download: ui.pdf.name });
      document.body.append(a);
      a.click();
      a.remove();
    } catch (e) {
      console.error(e);
      ui.pdf = { status: "error", url: null, name: "" };
    }
    showPdf(boxes);
  }

  function showPdf(boxes) {
    const { status, url } = ui.pdf;
    boxes.forEach((box) => {
      const content = status === "busy" ? [h("p", {}, t(U.generating))]
        : status === "ready" ? [h("p", {}, t(U.pdfReady), " ", h("a", { href: url, target: "_blank", rel: "noopener" }, t(U.pdfOpen)))]
          : status === "error" ? [h("p", { class: "error" }, t(U.pdfError)), button(U.retry, () => download(boxes), "link")] : [];
      box.replaceChildren(...content);
    });
    document.querySelectorAll("[data-pdf]").forEach((b) => { b.disabled = status === "busy"; });
    if (status !== "idle") say(t({ busy: U.generating, ready: U.pdfReady, error: U.pdfError }[status]));
  }

  // ---------------------------------------------------------------- result

  function result() {
    const info = E.describe(state.plan), tpl = info.template, work = state.work, L = lang();
    const boxes = [h("div", { class: "pdf-state" }), h("div", { class: "pdf-state" })];
    const write = (group, id) => (v) => {
      if (group) { if (v) work[group][id] = v; else delete work[group][id]; } else work[id] = v;
      persist();
      if (ui.pdf.status !== "idle" && ui.pdf.status !== "busy") { clearPdf(); showPdf(boxes); } // the offered file is now out of date
    };
    const primary = () => button(U.download, () => download(boxes), "btn", { "data-pdf": true });
    const edit = () => go(E.sameAnswers(state.answers, state.plan.answers) ? "q1" : "q" + state.step);
    const fact = (label, value, more, cls) => h("div", { class: cls }, h("dt", { class: "meta" }, t(label)), h("dd", {}, value, more ? h("small", {}, more) : null));

    const head = h("section", { class: "sheet" },
      h("div", { class: "result-head" },
        h("h1", {}, t(U.resultTitle)),
        h("p", { class: "type" + (tpl.name.length > 10 ? " long" : "") }, h("b", {}, tpl.name), " ", h("i", {}, "— " + t(tpl.title))),
        h("p", { class: "lead" }, t(tpl.result))),
      h("dl", { class: "facts" },
        fact(U.goal, t(info.goal), info.detail, "goal"),
        fact(U.deadline, info.deadline ? E.formatDate(info.deadline, L) : t(U.deadlineOpen)),
        fact(info.obstacleCount > 1 ? U.obstacles : U.obstacle, t(info.obstacle), info.obstacleDetail),
        fact(U.time, t(info.time))),
      h("div", { class: "actions" }, primary(), boxes[0],
        h("div", { class: "row" }, button(U.editAnswers, edit, "link"), button(U.another, askReset, "link"))));

    const methods = h("section", { class: "sheet split" }, h("h2", {}, t(U.methodsTitle)),
      h("ol", { class: "methods" }, tpl.methods.map((id, n) => h("li", {}, h("span", { class: "no", "aria-hidden": "true" }, "0" + (n + 1)), methodCard(id)))));

    const near = h("section", { class: "dark" }, h("div", { class: "sheet split" },
      h("h2", {}, t(U.nearTitle)),
      h("div", {},
        info.resourceCheck ? h("div", { class: "first" }, h("h3", {}, t(U.resourceTitle)), h("p", {}, t(U.resourceText))) : null,
        info.prep ? h("div", { class: "first" }, h("h3", {}, t(U.prepTitle)), h("p", {}, t(info.prep === "unknown" ? U.prepUnknown : U.prepShort))) : null,
        h("div", { class: "limit first" }, h("p", { class: "meta" }, t(U.weeklyLimit)), h("p", {}, info.load.map((l) => t(l)).join(" "))),
        h("ol", { class: "steps" }, info.weeks.map((w) => h("li", {},
          h("p", { class: "no", "aria-hidden": "true" }, "0" + w.n),
          h("p", { class: "meta" }, `${t(U.week, { n: w.n })} · ${E.formatRange(w.from, w.to, L)}`),
          h("p", {}, t(w.text))))),
        h("p", { class: "note" }, t(info.days === 1 ? U.cycleOneDay : U.cycleDays, { n: info.days, r: E.formatRange(info.start, info.end, L) }) + ". " + t(U.cycleNote)))));

    const first = h("section", { class: "sheet split" }, h("h2", {}, t(U.firstStepTitle)),
      h("div", {}, h("p", { class: "step-text" }, t(info.firstStep)), h("p", { class: "example" }, t(U.example, { x: t(info.example) }))));

    const group = (title, ...children) => h("div", { role: "group", "aria-label": t(title) }, h("h3", {}, t(title)), ...children);
    const working = h("section", { class: "sheet split" },
      h("div", {}, h("h2", {}, t(U.workTitle)), h("p", { class: "hint" }, t(U.workHint))),
      h("div", { class: "work" },
        info.refined ? null : field(t(U.criterion), work.criterion, write(null, "criterion"), { name: "criterion" }),
        group(U.fields, h("div", { class: "pair" }, tpl.fields.map((f) => field(t(f.label), work.fields[f.id] || "", write("fields", f.id), { name: "field-" + f.id })))),
        group(U.exercises, h("div", { class: "pair" }, tpl.methods.map((id) => field(t(C.METHODS[id].exercise), work.exercises[id] || "", write("exercises", id), { name: "exercise-" + id })))),
        group(U.tracker, tpl.tracker.note ? h("p", { class: "aside" }, t(tpl.tracker.note)) : null, tracker(info, write)),
        group(U.adjust, h("div", { class: "pair" }, info.weeks.map((w) => field(t(U.week, { n: w.n }), work.adjust["w" + w.n] || "", write("adjust", "w" + w.n), { name: "adjust-" + w.n })))),
        field(t(U.notes), work.notes, write(null, "notes"), { max: E.TEXT_MAX * 2, rows: 3, name: "notes" })));

    const url = NP.config.instagramUrl;
    const end = h("section", { class: "sheet" },
      h("div", { class: "actions", style: "margin:0 0 4.5rem" }, primary(), boxes[1]),
      h("p", { class: "finale" }, t(U.final)), h("p", { class: "sign" }, t(U.signature)),
      url ? h("p", { class: "src pending" }, h("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, t(U.instagram)))
        : h("p", { class: "pending", "aria-disabled": "true" }, t(U.instagram), h("small", {}, `[${t(U.instagramMissing)}]`)),
      h("p", { class: "fine" }, t(U.disclaimer)));

    showPdf(boxes);
    return [head, methods, near, first, working, end];
  }

  function methodCard(id) {
    const m = C.METHODS[id], s = m.source && C.SOURCES[m.source];
    return h("div", {}, h("h3", {}, t(m.name)), h("p", {}, t(m.text)),
      s ? h("p", { class: "src" }, `${t(U.source)}: ${t(s.cite)} `, h("a", { href: s.url, target: "_blank", rel: "noopener noreferrer" }, s.url.replace("https://", "")))
        : h("p", { class: "src" }, t(U.practical)));
  }

  function tracker(info, write) {
    const tpl = info.template.tracker, work = state.work.tracker, rows = E.trackerRows(info);
    if (tpl.kind === "marks") {
      return h("div", {}, rows.map((row) => h("div", { class: "m-row" }, h("span", { class: "meta" }, t(U.week, { n: row.week })),
        h("div", { class: "days" }, row.days.map((d) => {
          const id = "m" + d.n;
          const box = h("input", { type: "checkbox", name: id, checked: work[id] === true, "aria-label": t(U.dayOf, { n: d.n, d: E.formatRange(d.date, d.date, lang()) }), onchange: () => write("tracker", id)(box.checked) });
          return h("label", { class: "day" }, box, mark(), h("span", { class: "meta", "aria-hidden": "true" }, String(d.n)));
        })))));
    }
    const named = tpl.kind !== "free";
    return h("div", {}, rows.map((row, r) => {
      const name = row.week ? t(U.week, { n: row.week }) : named ? C.WEEKDAYS[lang()][row.weekday] : t(U.rowOf, { n: r + 1 });
      const cells = tpl.columns.map((c, k) => (named && !k ? null : field(t(c), work[`${row.id}c${k}`] || "", write("tracker", `${row.id}c${k}`), { max: 300, name: `${row.id}c${k}` })));
      return h("div", { class: "t-row" + (named ? " named" : ""), role: "group", "aria-label": name, style: `--cols:${tpl.columns.length - (named ? 1 : 0)}` },
        named ? h("span", { class: "t-name" }, name) : null, cells);
    }));
  }

  // ---------------------------------------------------------------- information views

  const home = () => button(U.toHome, () => go(""), "link", { style: "margin-top:3.5rem" });

  function how() {
    return h("article", { class: "info dark" }, h("div", { class: "sheet" }, h("h1", {}, t(C.INFO.how.title)),
      h("ol", { class: "steps" }, C.INFO.how.steps.map((s, n) => h("li", {}, h("p", { class: "no", "aria-hidden": "true" }, "0" + (n + 1)), h("h2", { class: "meta" }, t(s.name)), h("p", {}, t(s.text))))),
      home()));
  }

  function method() {
    const I = C.INFO.method, ids = Object.keys(C.METHODS);
    const list = (keep) => h("ol", { class: "methods" }, ids.filter((id) => Boolean(C.METHODS[id].source) === keep).map((id) => h("li", {}, methodCard(id))));
    return h("article", { class: "info" }, h("div", { class: "sheet" }, h("h1", {}, t(I.title)),
      h("ul", { class: "copy" }, h("li", { class: "lead" }, t(I.lead)), I.rules.map((r) => h("li", {}, t(r)))),
      h("section", { class: "split" }, h("h2", {}, t(I.researched)), h("div", {}, h("p", { class: "aside" }, t(I.habitNote)), list(true))),
      h("section", { class: "split" }, h("h2", {}, t(I.practical)), h("div", {}, h("p", { class: "aside" }, t(I.practicalNote)), list(false))),
      h("p", { class: "fine" }, t(U.disclaimer)), home()));
  }

  function data() {
    const I = C.INFO.data;
    return h("article", { class: "info" }, h("div", { class: "sheet" }, h("h1", {}, t(I.title)),
      h("ul", { class: "copy" }, S.isAvailable() ? null : h("li", { class: "error" }, t(U.storageOff)), I.items.map((x) => h("li", {}, t(x))), h("li", {}, t(I.links))),
      h("div", { class: "actions" }, button(U.deleteCta, askDelete)), home()));
  }

  // ---------------------------------------------------------------- start

  function loadFonts() {
    if (typeof FontFace !== "function") return;
    [["NP Serif", "serif", "normal"], ["NP Serif", "serifItalic", "italic"], ["NP Sans", "sans", "normal"], ["NP Mono", "mono", "normal"]].forEach(([family, key, style]) => {
      const face = new FontFace(family, NP.pdf.font(key).bytes, { style, weight: "400" });
      face.load().then((f) => { document.fonts.add(f); document.querySelectorAll("textarea").forEach(grow); }, (e) => console.warn("Font not loaded:", family, e));
    });
  }

  function start() {
    S.check();
    state = S.load();
    loadFonts();
    window.addEventListener("hashchange", () => { ui.routeFocus = true; render(); });
    window.addEventListener("resize", () => document.querySelectorAll("textarea").forEach(grow));
    // Another tab changed or deleted the data: follow it instead of writing old answers back.
    window.addEventListener("storage", (e) => {
      if (e.key !== S.KEY && e.key !== null) return;
      const keep = lang();
      state = S.load();
      if (!e.newValue) { state.lang = keep; clearPdf(); go(""); } else render();
    });
    $("skip").addEventListener("click", (e) => { e.preventDefault(); $("main").focus(); });
    // On return I always show the start page, where a saved plan is offered.
    if (!["", "how", "method", "data"].includes(route())) location.replace("#");
    render();
  }

  NP.app = { state: () => state, render };
  start();
})(window.NP);
