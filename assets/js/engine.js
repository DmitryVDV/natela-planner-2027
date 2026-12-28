// Pure rules: validation, scoring, ties, dates and the plan model.
// Nothing here touches the page or storage, so every rule can be checked directly.
(function (NP) {
  "use strict";

  const C = NP.content;
  const LAST_DAY = "2027-12-31";
  const CYCLE_DAYS = 28;
  const GOAL_MAX = 150;
  const DETAIL_MAX = 150;
  const LIMIT_MIN = 5;
  const LIMIT_MAX = 59;
  const TEXT_MAX = 600;

  // ---------------------------------------------------------------- dates
  // I keep dates as "YYYY-MM-DD" strings and count in whole days, so time zones
  // and daylight saving changes cannot shift them.

  const pad = (n) => String(n).padStart(2, "0");
  const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;

  function parts(date) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || "");
    if (!m) return null;
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const t = new Date(Date.UTC(y, mo - 1, d));
    return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? { y, m: mo, d } : null;
  }

  const dayNumber = (date) => { const p = parts(date); return Date.UTC(p.y, p.m - 1, p.d) / 864e5; };
  const fromDayNumber = (n) => { const t = new Date(n * 864e5); return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); };
  const addDays = (date, n) => fromDayNumber(dayNumber(date) + n);
  const daysBetween = (a, b) => dayNumber(b) - dayNumber(a);
  const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  /** 0 is Monday. */
  const weekday = (date) => (dayNumber(date) + 3) % 7;

  function addMonths(date, n) {
    const p = parts(date);
    const total = p.y * 12 + (p.m - 1) + n;
    const y = Math.floor(total / 12), m = (total % 12) + 1;
    return iso(y, m, Math.min(p.d, daysInMonth(y, m)));
  }

  function today() {
    const t = new Date();
    return iso(t.getFullYear(), t.getMonth() + 1, t.getDate());
  }

  const isAllowedDate = (date, now) => Boolean(parts(date)) && date >= now && date <= LAST_DAY;

  // ---------------------------------------------------------------- answers

  const blankAnswers = () => ({ q1: null, q2: null, q2custom: "", q2detail: "", q3: null, q3date: null,
    q4: null, q5: [], q5detail: "", q6: null, q6limit: "", q7: null, q8: null });

  const byId = (list, id) => list.find((x) => x.id === id) || null;
  // Q5 used to be a string. Accept that shape as well as the new array so old drafts survive.
  const ids = (value) => Array.isArray(value) ? value : value === null || value === undefined ? [] : [value];
  const selectedOptions = (list, value) => ids(value).map((id) => byId(list, id)).filter(Boolean);
  const sameValue = (a, b) => {
    if (!Array.isArray(a) && !Array.isArray(b)) return a === b;
    const x = ids(a), y = ids(b);
    return x.length === y.length && x.every((v, i) => v === y[i]);
  };
  const area = (answers) => byId(C.AREAS, answers.q1);
  const goalOf = (answers) => { const a = area(answers); return a ? byId(a.goals, answers.q2) : null; };

  /** Return new answers with one value changed. Changing the area clears Q2 only. */
  function setAnswer(answers, key, value) {
    const next = Object.assign({}, answers, { [key]: value });
    if (key === "q5") next.q5 = C.Q5.filter((o) => ids(value).includes(o.id)).map((o) => o.id);
    if (key === "q1" && value !== answers.q1) {
      next.q2 = byId(C.AREAS, value).goals.length ? null : C.CUSTOM;
      next.q2custom = "";
      next.q2detail = "";
    }
    return next;
  }

  const limitValue = (text) => (/^\d{1,2}$/.test(text) && +text >= LIMIT_MIN && +text <= LIMIT_MAX ? +text : null);
  const isLimitOk = (text) => text === "" || limitValue(text) !== null;

  /** Is question n (1–8) complete, including its required field? */
  function isAnswered(answers, n, now) {
    switch (n) {
      case 1: return Boolean(area(answers));
      case 2: return answers.q2 === C.CUSTOM ? answers.q2custom.trim().length > 0 : Boolean(goalOf(answers));
      case 3: {
        const o = byId(C.Q3, answers.q3);
        if (!o) return false;
        if (o.date) return isAllowedDate(answers.q3date, now);
        return o.unknown || now <= LAST_DAY;
      }
      case 5: return selectedOptions(C.Q5, answers.q5).length > 0;
      case 6: return Boolean(byId(C.Q6, answers.q6)) && (answers.q6 !== "lt1" || isLimitOk(answers.q6limit));
      default: return Boolean(byId(C["Q" + n], answers["q" + n]));
    }
  }

  /** First incomplete question, or 9 when all eight are complete. */
  function firstIncomplete(answers, now) {
    for (let n = 1; n <= 8; n++) if (!isAnswered(answers, n, now)) return n;
    return 9;
  }

  const hasAnswers = (answers) => { const b = blankAnswers(); return Object.keys(b).some((k) => !sameValue(answers[k], b[k])); };
  const sameAnswers = (a, b) => Object.keys(blankAnswers()).every((k) => sameValue(a[k], b[k]));

  // ---------------------------------------------------------------- scoring

  function score(answers) {
    const s = {};
    C.TYPES.forEach((t) => { s[t] = 0; });
    const add = (option, points) => { if (option && option.type) s[option.type] += points; };
    add(byId(C.Q4, answers.q4), 3);
    selectedOptions(C.Q5, answers.q5).forEach((option) => add(option, 5));
    add(byId(C.Q6, answers.q6), 2);
    add(byId(C.Q7, answers.q7), 2);
    return s;
  }

  /** Highest score wins. Q5 narrows a tie; if it cannot, Q4 and then the reader decide. */
  function resolveType(scores, q5type, q4type) {
    const max = Math.max(...C.TYPES.map((t) => scores[t]));
    const leaders = C.TYPES.filter((t) => scores[t] === max);
    if (leaders.length === 1) return { type: leaders[0], by: "score" };
    const preferred = new Set(ids(q5type));
    const q5leaders = leaders.filter((t) => preferred.has(t));
    if (q5leaders.length === 1) return { type: q5leaders[0], by: "q5" };
    if (q5leaders.length > 1) return { type: null, by: "choice", leaders: q5leaders };
    if (leaders.includes(q4type)) return { type: q4type, by: "q4" };
    return { type: null, by: "choice", leaders };
  }

  const pickType = (answers) => resolveType(NP.engine.score(answers),
    selectedOptions(C.Q5, answers.q5).map((o) => o.type).filter(Boolean), (byId(C.Q4, answers.q4) || {}).type);

  // ---------------------------------------------------------------- deadline and plan

  function deadline(answers, completedOn) {
    const o = byId(C.Q3, answers.q3);
    if (!o || o.unknown) return null;
    if (o.date) return answers.q3date;
    const d = o.yearEnd ? LAST_DAY : addMonths(completedOn, o.months);
    return d > LAST_DAY ? LAST_DAY : d;
  }

  /** Create the stored plan record. "previous" is the plan being edited, if any. */
  function makePlan(previous, answers, type, now) {
    const plan = { type, answers: Object.assign({}, answers), completedOn: now, start: now };
    if (previous && previous.type === type) {
      plan.start = previous.start;
      const same = previous.answers.q3 === answers.q3 && previous.answers.q3date === answers.q3date;
      const old = deadline(answers, previous.completedOn);
      if (same && (!old || old >= now)) plan.completedOn = previous.completedOn;
    }
    return plan;
  }

  const fill = (l, vars) => {
    const f = (s) => s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    return { ru: f(l.ru), en: f(l.en) };
  };

  /** Three sessions at most, 15 minutes at most, never above the weekly limit. */
  function sessionsFor(minutes) {
    const count = Math.max(1, Math.min(3, Math.floor(minutes / 10)));
    return { count, length: Math.min(15, Math.floor(minutes / count)) };
  }

  /** Everything the result screen and the PDF need, still in both languages. */
  function describe(plan) {
    const a = plan.answers, U = C.UI;
    const template = C.TEMPLATES[plan.type];
    const preset = goalOf(a);
    const obstacles = selectedOptions(C.Q5, a.q5), time = byId(C.Q6, a.q6), step = byId(C.Q8, a.q8);
    const end = deadline(a, plan.completedOn);
    const days = end ? Math.max(1, Math.min(CYCLE_DAYS, daysBetween(plan.start, end))) : CYCLE_DAYS;

    const weeks = [];
    for (let i = 0; i * 7 < days; i++) {
      weeks.push({ n: i + 1, from: addDays(plan.start, i * 7), to: addDays(plan.start, Math.min(days, i * 7 + 7) - 1), text: template.weeks[i] });
    }

    const minutes = a.q6 === "lt1" ? limitValue(a.q6limit) : null;
    const load = [time.rule];
    if (a.q6 === "lt1") {
      const s = minutes && sessionsFor(minutes);
      load.push(minutes ? fill(U.sessions, { n: minutes, s: s.count, m: s.length }) : U.sessionsOpen);
    }
    if (time.limited) load.push(U.limitedLoad);

    return {
      type: plan.type, template,
      goal: preset ? preset.label : { ru: a.q2custom.trim(), en: a.q2custom.trim() },
      detail: preset ? a.q2detail.trim() : "",
      refined: Boolean(preset && a.q2detail.trim()),
      deadline: end,
      obstacle: { ru: obstacles.map((o) => o.label.ru).join("; "), en: obstacles.map((o) => o.label.en).join("; ") },
      obstacleCount: obstacles.length,
      obstacleDetail: obstacles.some((o) => o.detail) ? a.q5detail.trim() : "",
      time: time.label, minutes, load, limited: Boolean(time.limited),
      resourceCheck: obstacles.some((o) => o.resourceCheck),
      prep: !end ? "unknown" : daysBetween(plan.completedOn, end) < CYCLE_DAYS ? "short" : null,
      start: plan.start, end: addDays(plan.start, days - 1), days, weeks,
      firstStep: step.step || template.firstStep,
      example: preset ? preset.example : C.CUSTOM_EXAMPLE
    };
  }

  /** Rows of the tracker for this plan: stable ids plus a fixed first cell where there is one. */
  function trackerRows(info) {
    const kind = info.template.tracker.kind;
    if (kind === "weeks") return info.weeks.map((w) => ({ id: "w" + w.n, week: w.n }));
    if (kind === "free") return [1, 2, 3, 4].map((n) => ({ id: "f" + n }));
    if (kind === "days") {
      const all = info.days >= 7 ? [0, 1, 2, 3, 4, 5, 6] : Array.from({ length: info.days }, (_, i) => weekday(addDays(info.start, i)));
      return all.map((d) => ({ id: "d" + d, weekday: d }));
    }
    return info.weeks.map((w) => ({ id: "m" + w.n, week: w.n,
      days: Array.from({ length: daysBetween(w.from, w.to) + 1 }, (_, i) => ({ n: (w.n - 1) * 7 + i + 1, date: addDays(w.from, i) })) }));
  }

  // ---------------------------------------------------------------- text helpers

  function formatDate(date, lang) {
    const p = parts(date);
    return `${p.d} ${lang === "ru" ? C.MONTHS.ruGen[p.m - 1] : C.MONTHS.en[p.m - 1]} ${p.y}`;
  }

  function formatRange(from, to, lang) {
    const a = parts(from), b = parts(to);
    const name = (p) => (lang === "ru" ? C.MONTHS.ruGen : C.MONTHS.en)[p.m - 1];
    if (from === to) return `${a.d} ${name(a)}`;
    return a.m === b.m && a.y === b.y ? `${a.d}–${b.d} ${name(b)}` : `${a.d} ${name(a)} – ${b.d} ${name(b)}`;
  }

  const fileName = (type) => `Natela_2027_${type}.pdf`;

  // ---------------------------------------------------------------- stored state

  const blankWork = () => ({ criterion: "", notes: "", exercises: {}, fields: {}, tracker: {}, adjust: {} });
  const blankState = (lang) => ({ v: 1, lang: lang || "ru", step: 1, answers: blankAnswers(), tieChoice: null, plan: null, work: blankWork() });

  /** When the type changes, goal-level notes stay and everything tied to the template is replaced. */
  const workForNewType = (work) => Object.assign(blankWork(), { criterion: work.criterion, notes: work.notes });

  function cleanAnswers(raw) {
    const out = blankAnswers();
    if (!raw || typeof raw !== "object") return out;
    if (byId(C.AREAS, raw.q1)) out.q1 = raw.q1;
    const text = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
    if (out.q1 && (raw.q2 === C.CUSTOM || byId(area(out).goals, raw.q2))) out.q2 = raw.q2;
    out.q2custom = text(raw.q2custom, GOAL_MAX);
    out.q2detail = text(raw.q2detail, DETAIL_MAX);
    if (parts(raw.q3date)) out.q3date = raw.q3date;
    out.q5detail = text(raw.q5detail, DETAIL_MAX);
    out.q6limit = text(raw.q6limit, 3);
    out.q5 = C.Q5.filter((o) => ids(raw.q5).includes(o.id)).map((o) => o.id);
    [3, 4, 6, 7, 8].forEach((n) => { if (byId(C["Q" + n], raw["q" + n])) out["q" + n] = raw["q" + n]; });
    return out;
  }

  /** Accept only the shapes this version writes; anything else falls back to blank values. */
  function cleanState(raw) {
    const s = blankState();
    if (!raw || typeof raw !== "object" || raw.v !== 1) return s;
    if (raw.lang === "en") s.lang = "en";
    if (Number.isInteger(raw.step) && raw.step >= 1 && raw.step <= 8) s.step = raw.step;
    s.answers = cleanAnswers(raw.answers);
    if (C.TYPES.includes(raw.tieChoice)) s.tieChoice = raw.tieChoice;
    const p = raw.plan;
    if (p && C.TYPES.includes(p.type) && parts(p.completedOn) && parts(p.start)) {
      const answers = cleanAnswers(p.answers);
      if (firstIncomplete(answers, p.completedOn) === 9) s.plan = { type: p.type, answers, completedOn: p.completedOn, start: p.start };
    }
    const w = raw.work;
    if (w && typeof w === "object") {
      ["criterion", "notes"].forEach((k) => { if (typeof w[k] === "string") s.work[k] = w[k].slice(0, TEXT_MAX * 2); });
      ["exercises", "fields", "tracker", "adjust"].forEach((k) => {
        Object.entries(w[k] && typeof w[k] === "object" ? w[k] : {}).forEach(([id, v]) => {
          if (typeof v === "string") s.work[k][id] = v.slice(0, TEXT_MAX);
          else if (v === true) s.work[k][id] = true;
        });
      });
    }
    return s;
  }

  NP.engine = { LAST_DAY, CYCLE_DAYS, GOAL_MAX, DETAIL_MAX, TEXT_MAX, LIMIT_MIN, LIMIT_MAX,
    today, parts, iso, addDays, addMonths, daysBetween, daysInMonth, weekday, isAllowedDate,
    blankAnswers, setAnswer, isAnswered, firstIncomplete, hasAnswers, sameAnswers, isLimitOk,
    score, resolveType, pickType, deadline, makePlan, describe, trackerRows, sessionsFor, fill,
    formatDate, formatRange, fileName, blankWork, blankState, workForNewType, cleanState };
})(window.NP);
