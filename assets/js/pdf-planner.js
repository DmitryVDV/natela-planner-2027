// One layout for all six planners. Content flows down the page and moves to a new
// page when it does not fit; text is never shrunk or clipped.
(function (NP) {
  "use strict";

  const C = NP.content, E = NP.engine, P = NP.pdf, U = C.UI;

  const PAPER = "#F4F0E8", INK = "#241E1D", WINE = "#702634", MUTED = "#6B625A", HAIR = "#CFC5B8", GHOST = "#E7DFD3";
  const LEFT = 56, RIGHT = P.WIDTH - 64, FULL = RIGHT - LEFT;
  const TOP = 76, BOTTOM = P.HEIGHT - 54;

  const BODY = { font: "sans", size: 11, lead: 17, color: INK };
  const SMALL = { font: "sans", size: 8.8, lead: 13, color: MUTED };
  const FINE = { font: "sans", size: 8.4, lead: 12, color: MUTED };
  const LABEL = { font: "mono", size: 7.6, lead: 11, color: MUTED, tracking: 0.75 };
  const WRITTEN = { font: "serifItalic", size: 13, lead: 21, color: WINE }; // what the reader typed

  /** Keep short words with the next one so lines do not end on "и" or "a". */
  function tidy(s) {
    return s.replace(/(^|[\s(«“])([a-zA-Zа-яёА-ЯЁ]{1,2}) (?=\S)/g, "$1$2\u00a0")
      .replace(/(\u00a0)([a-zA-Zа-яёА-ЯЁ]{1,2}) (?=\S)/g, "$1$2\u00a0").replace(/ (—|–)/g, "\u00a0$1");
  }

  class Flow {
    constructor(info, work, lang) {
      this.info = info;
      this.work = work;
      this.lang = lang;
      this.doc = new P.Doc({
        lang, author: "Natela Dzalamidze",
        title: `${info.template.name} — ${info.template.title[lang]} · Natela Dzalamidze / 2027`
      });
      this.pages = [];
    }

    t(l) { return tidy(l[this.lang]); }

    newPage(section) {
      this.section = section || this.section;
      this.page = this.doc.addPage();
      this.pages.push({ page: this.page, section: this.section });
      this.doc.rect(this.page, 0, 0, P.WIDTH, P.HEIGHT, PAPER);
      this.y = TOP;
    }

    room() { return BOTTOM - this.y; }
    ensure(h) { if (this.room() < h) this.newPage(); }
    gap(h) { this.y += h; }

    put(s, x, style, extra) { return this.doc.text(this.page, s, x, this.y, Object.assign({}, style, extra)); }

    lines(text, style, width) { return P.wrap(text, P.font(style.font), style.size, width, style.tracking); }
    height(text, style, width) { return this.lines(text, style, width).length * style.lead; }

    /** A paragraph that may continue on the next page. */
    para(text, style, o) {
      const opts = Object.assign({ x: LEFT, width: FULL }, o);
      this.lines(text, style, opts.width).forEach((line) => {
        this.ensure(style.lead);
        this.y += style.lead;
        this.put(line, opts.x, style);
      });
    }

    rule(x, width, color) { this.doc.line(this.page, x === undefined ? LEFT : x, this.y, (x === undefined ? LEFT : x) + (width || FULL), this.y, color || HAIR); }

    label(l, x, color) {
      this.y += LABEL.lead;
      this.put(this.t(l).toUpperCase(), x === undefined ? LEFT : x, LABEL, color ? { color } : null);
    }

    /** Heading with a pale oversized numeral behind it. */
    heading(l, numeral) {
      const size = 34;
      this.doc.text(this.page, numeral, LEFT - 4, this.y + 78, { font: "serif", size: 118, color: GHOST });
      this.y += 62;
      this.para(this.t(l), { font: "serif", size, lead: size, color: INK }, { x: LEFT + 42, width: FULL - 42 });
      this.gap(16);
    }

    /** Ruled writing lines: filled with the reader's text or left blank for handwriting. */
    ruled(value, minimum, o) {
      const opts = Object.assign({ x: LEFT, width: FULL }, o);
      const text = (value || "").trim();
      const rows = text ? this.lines(text, WRITTEN, opts.width) : [];
      while (rows.length < minimum) rows.push("");
      rows.forEach((row) => {
        this.ensure(WRITTEN.lead);
        this.y += WRITTEN.lead;
        this.put(row, opts.x, WRITTEN);
        this.doc.line(this.page, opts.x, this.y + 5, opts.x + opts.width, this.y + 5, HAIR);
      });
      this.gap(5);
    }

    ruledHeight(value, minimum, width) {
      const text = (value || "").trim();
      return Math.max(minimum, text ? this.lines(text, WRITTEN, width).length : 0) * WRITTEN.lead + 5;
    }

    // -------------------------------------------------------------- page 1

    cover() {
      const i = this.info, lang = this.lang;
      this.newPage(U.pdf1);
      this.doc.text(this.page, "2027", 148, 232, { font: "serif", size: 176, color: GHOST });
      this.y = 212;
      let size = 66;
      while (P.measure(i.template.name, P.font("serif"), size) > FULL) size -= 1;
      this.put(i.template.name, LEFT - 2, { font: "serif", size, color: INK });
      this.y += 34;
      this.put(i.template.title[lang], LEFT, { font: "serifItalic", size: 22, color: WINE });
      this.gap(22);
      this.para(this.t(i.template.result), Object.assign({}, BODY, { size: 11.5, lead: 18 }), { width: 380 });

      this.gap(62);
      this.label(U.goal);
      this.gap(8);
      this.para(i.goal[lang], { font: "serif", size: 29, lead: 36, color: INK });
      if (i.detail) { this.gap(4); this.para(i.detail, Object.assign({}, WRITTEN, { size: 15 })); }

      // Three facts side by side; the tallest one sets the height.
      const width = (FULL - 40) / 3;
      const facts = [
        [U.deadline, i.deadline ? E.formatDate(i.deadline, lang) : U.deadlineOpen[lang], ""],
        [U.time, i.time[lang], ""],
        [i.obstacleCount > 1 ? U.obstacles : U.obstacle, i.obstacle[lang], i.obstacleDetail]
      ];
      const style = Object.assign({}, BODY, { size: 11.5 });
      const tall = Math.max(...facts.map((f) => this.height(tidy(f[1]), style, width) + (f[2] ? this.height(f[2], WRITTEN, width) : 0))) + 34;
      this.gap(44);
      this.ensure(tall);
      this.rule();
      const top = this.y;
      let low = top;
      facts.forEach((f, n) => {
        const x = LEFT + n * (width + 20);
        this.y = top + 10;
        this.label(f[0], x);
        this.gap(3);
        this.para(tidy(f[1]), style, { x, width });
        if (f[2]) this.para(f[2], WRITTEN, { x, width });
        low = Math.max(low, this.y);
      });
      this.y = low;

      if (!i.refined) {
        // Use the space that is left: three lines when there is room, two on a full page.
        const need = (rows) => LABEL.lead + this.ruledHeight(this.work.criterion, rows, FULL);
        const rows = this.room() < 46 + need(3) ? 2 : 3;
        this.gap(Math.max(20, Math.min(46, this.room() - need(rows))));
        this.ensure(LABEL.lead + rows * WRITTEN.lead + 5);
        this.label(U.criterion);
        this.ruled(this.work.criterion, rows);
      }
    }

    // -------------------------------------------------------------- page 2

    tools() {
      this.newPage(U.pdf2);
      this.heading(U.pdf2, "02");
      const x = LEFT + 84, width = FULL - 84;
      this.info.template.methods.forEach((id, n) => {
        const m = C.METHODS[id], value = this.work.exercises[id];
        const cite = m.source ? this.height(C.SOURCES[m.source].cite[this.lang], SMALL, width) + SMALL.lead : SMALL.lead;
        const need = 26 + 6 + this.height(this.t(m.text), BODY, width) + 5 + cite + 9 + LABEL.lead + this.ruledHeight(value, 2, width);
        this.ensure(Math.min(need, 420));
        const top = this.y, start = this.page;
        this.doc.circle(this.page, LEFT + 4, top + 17, 2.6, { fill: WINE });
        this.y += 26;
        this.put("0" + (n + 1), LEFT + 22, { font: "serif", size: 28, color: INK });
        this.put(m.name[this.lang], x, { font: "serif", size: 21, color: INK });
        this.gap(6);
        this.para(this.t(m.text), BODY, { x, width });
        this.gap(5);
        if (m.source) this.source(m.source, x, width);
        else this.para(U.practical[this.lang], SMALL, { x, width });
        this.gap(9);
        this.label(m.exercise, x);
        this.ruled(value, 2, { x, width });
        // The thin timeline is drawn only inside one page.
        if (n < 2 && this.page === start) this.doc.line(this.page, LEFT + 4, top + 28, LEFT + 4, this.y + 18, HAIR);
        this.gap(15);
      });
    }

    /** Citation with an active link. */
    source(n, x, width, style) {
      const st = style || SMALL, s = C.SOURCES[n], url = s.url.replace("https://", "");
      this.para(s.cite[this.lang], st, { x, width });
      this.ensure(st.lead);
      this.y += st.lead;
      const w = this.put(url, x, st, { color: WINE });
      this.doc.line(this.page, x, this.y + 2, x + w, this.y + 2, WINE, 0.4);
      this.doc.link(this.page, x, this.y - 10, w, 14, s.url);
    }

    // -------------------------------------------------------------- page 3

    action() {
      const i = this.info, lang = this.lang;
      this.newPage(U.pdf3);
      this.heading(U.pdf3, "03");

      const block = (title, text) => {
        this.ensure(30 + this.height(this.t(text), BODY, FULL - 16));
        const top = this.y;
        this.label(title, LEFT + 16, WINE);
        this.gap(2);
        this.para(this.t(text), BODY, { x: LEFT + 16, width: FULL - 16 });
        this.doc.line(this.page, LEFT, top + 3, LEFT, this.y + 4, WINE, 0.8);
        this.gap(20);
      };
      if (i.resourceCheck) block(U.resourceTitle, U.resourceText);
      if (i.prep) block(U.prepTitle, i.prep === "unknown" ? U.prepUnknown : U.prepShort);

      this.ensure(80);
      this.label(U.firstStepTitle);
      this.gap(5);
      this.para(this.t(i.firstStep), { font: "serif", size: 17, lead: 23, color: INK });
      this.gap(4);
      this.para(this.t(E.fill(U.example, { x: "\u0001" })).replace("\u0001", i.example[lang]), BODY);

      this.gap(18);
      const limit = [i.time[lang], ...i.load.map((l) => l[lang])];
      const joined = limit[0] + ". " + limit.slice(1).join(" ");
      this.ensure(LABEL.lead + this.height(joined, BODY, FULL));
      this.label(U.weeklyLimit);
      this.gap(2);
      this.para(tidy(joined), BODY);

      this.gap(20);
      this.ensure(110);
      this.rule();
      this.gap(8);
      const cycle = i.days === 1 ? U.cycleOneDay : U.cycleDays;
      this.label(E.fill(cycle, { n: i.days, r: E.formatRange(i.start, i.end, lang) }));
      this.gap(8);

      const x = LEFT + 84, width = FULL - 84;
      i.weeks.forEach((w, n) => {
        const value = this.work.adjust["w" + w.n];
        this.ensure(26 + this.height(this.t(w.text), BODY, width) + 12 + this.ruledHeight(value, 1, width) + 8);
        const top = this.y, page = this.page;
        this.doc.circle(page, LEFT + 4, top + 15, 2.6, { fill: WINE });
        this.y += 21;
        this.put("0" + w.n, LEFT + 22, { font: "serif", size: 24, color: INK });
        this.y -= 7;
        this.put(`${E.fill(U.week, { n: w.n })[lang]} · ${E.formatRange(w.from, w.to, lang)}`.toUpperCase(), x, LABEL);
        this.gap(1);
        this.para(this.t(w.text), BODY, { x, width });
        this.y += 13;
        this.put(U.adjust[lang], x, Object.assign({}, SMALL, { size: 7.8 }));
        this.gap(-3);
        this.ruled(value, 1, { x, width });
        if (n < i.weeks.length - 1) this.doc.line(page, LEFT + 4, top + 26, LEFT + 4, page === this.page ? this.y + 13 : BOTTOM, HAIR);
        this.gap(7);
      });
      this.gap(2);
      this.para(this.t(U.cycleNote), SMALL);

      // Blank notes fill the rest of the page; if they need a new page, it becomes a full notes page.
      const notes = (this.work.notes || "").trim();
      this.gap(14);
      this.ensure(LABEL.lead + 2 * WRITTEN.lead + 5);
      this.label(U.notes);
      this.ruled(notes, notes ? 2 : Math.floor((this.room() - 5) / WRITTEN.lead));
    }

    // -------------------------------------------------------------- page 4

    working() {
      const i = this.info, t = i.template, lang = this.lang;
      this.newPage(U.pdf4);
      this.heading(U.pdf4, "04");

      // Fields in two columns. A long entry takes the whole width instead.
      const half = (FULL - 28) / 2;
      const isLong = (f) => this.ruledHeight(this.work.fields[f.id], 1, half) > WRITTEN.lead * 4 + 5;
      const rows = [];
      t.fields.forEach((f) => {
        const last = rows[rows.length - 1];
        if (!isLong(f) && last && last.length === 1 && !isLong(last[0])) last.push(f); else rows.push([f]);
      });
      rows.forEach((row) => {
        const width = isLong(row[0]) ? FULL : half;
        const tall = LABEL.lead + Math.max(...row.map((f) => this.ruledHeight(this.work.fields[f.id], 1, width))) + 9;
        this.ensure(Math.min(tall, BOTTOM - TOP));
        const top = this.y;
        let low = top;
        row.forEach((f, n) => {
          const x = LEFT + n * (half + 28);
          if (row.length > 1) this.y = top;
          this.label(f.label, x);
          this.ruled(this.work.fields[f.id], 1, { x, width });
          low = Math.max(low, this.y);
        });
        this.y = low + 9;
      });

      this.gap(8);
      if (t.tracker.kind === "marks") this.marks(); else this.table();
      if (t.tracker.note) { this.gap(2); this.para(this.t(t.tracker.note), SMALL); }
      this.closing(lang);
    }

    table() {
      const t = this.info.template.tracker, lang = this.lang, first = t.kind === "free" ? 0 : 62;
      const n = t.columns.length, rest = (FULL - first) / (first ? n - 1 : n);
      const x = (c) => (first ? LEFT + (c ? first + (c - 1) * rest : 0) : LEFT + c * rest);
      const width = (c) => (first && !c ? first : rest) - 10;
      const cell = Object.assign({}, WRITTEN, { size: 11.5, lead: 16 });

      const header = () => {
        const titles = t.columns.map((c, k) => this.lines(c[lang].toUpperCase(), LABEL, width(k)));
        const top = this.y;
        titles.forEach((lines, k) => lines.forEach((s, r) => { this.y = top + LABEL.lead * (r + 1); this.put(s, x(k), LABEL); }));
        this.y = top + LABEL.lead * Math.max(...titles.map((l) => l.length)) + 6;
        this.rule(LEFT, FULL, INK);
      };

      const rows = E.trackerRows(this.info);
      const minimum = rows.length > 4 ? 21 : 29;
      this.ensure(30 + minimum * Math.min(rows.length, 4));
      header();
      rows.forEach((row) => {
        const texts = t.columns.map((c, k) => (first && !k ? null : this.lines((this.work.tracker[`${row.id}c${k}`] || "").trim(), cell, width(k))));
        const tall = Math.max(minimum, ...texts.map((l) => (l && l[0] ? l.length * cell.lead + 10 : 0)));
        if (this.room() < tall) { this.newPage(); header(); }
        const top = this.y;
        if (first) {
          this.y = top + 16;
          this.put(row.week ? String(row.week) : C.WEEKDAYS[lang][row.weekday], LEFT, { font: "serif", size: 14, color: INK });
        }
        texts.forEach((l, k) => l && l.forEach((s, r) => { this.y = top + 15.5 + r * cell.lead; this.put(s, x(k), cell); }));
        this.y = top + tall;
        this.rule();
      });
      this.gap(6);
    }

    marks() {
      const step = (FULL - 84) / 7, r = 9.5;
      E.trackerRows(this.info).forEach((row) => {
        this.ensure(44);
        const top = this.y;
        this.y = top + 29;
        this.put(E.fill(U.week, { n: row.week })[this.lang].toUpperCase(), LEFT, LABEL);
        row.days.forEach((day, k) => {
          const cx = LEFT + 84 + step * (k + 0.5), s = String(day.n), size = 7.6;
          this.y = top + 9;
          this.put(s, cx - P.measure(s, P.font("mono"), size) / 2, { font: "mono", size, color: MUTED });
          this.doc.circle(this.page, cx, top + 26, r, { stroke: "#A89C8E" });
          if (this.work.tracker["m" + day.n]) {
            this.doc.curve(this.page, cx, top + 26, [[-5.2, -5], [-1.5, -1.2], [1.6, 2], [5.4, 5.2]], WINE, 1);
            this.doc.curve(this.page, cx, top + 26, [[5, -5.6], [1.4, -1.4], [-1.4, 1.2], [-5.6, 5.4]], WINE, 1);
          }
        });
        this.y = top + 42;
      });
      this.gap(4);
    }

    closing(lang) {
      const ids = this.info.template.methods.map((m) => C.METHODS[m].source).filter(Boolean);
      const half = (FULL - 28) / 2;
      const final = { font: "serifItalic", size: 13.6, lead: 18.5, color: INK };

      // The author's message stays together with the signature and the link.
      this.gap(16);
      this.ensure(this.height(this.t(U.final), final, FULL) + 40);
      this.para(this.t(U.final), final);
      this.gap(26);
      const w = this.put(U.signature[lang], LEFT, { font: "serif", size: 13, color: WINE });
      this.instagram(LEFT + w + 24);
      this.gap(13);

      const limits = this.lines(this.t(U.disclaimer), FINE, half);
      const sources = ids.map((n) => this.lines(C.SOURCES[n].cite[lang], FINE, half));
      const right = sources.reduce((h, l) => h + (l.length + 1) * FINE.lead + 3, 0);
      this.ensure(18 + Math.max(limits.length * FINE.lead, right));
      this.rule();
      this.gap(6);
      const top = this.y;
      this.label(U.sourcesTitle);
      this.gap(1);
      ids.forEach((n) => { this.source(n, LEFT, half, FINE); this.gap(3); });
      const low = this.y;
      this.y = top;
      const x = LEFT + half + 28;
      this.label(U.limitsTitle, x);
      this.gap(1);
      this.para(this.t(U.disclaimer), FINE, { x, width: half });
      this.y = Math.max(this.y, low);
    }

    /** Link to the author's account, or a visible internal note while the URL is missing. */
    instagram(x) {
      const url = NP.config.instagramUrl, s = U.instagram[this.lang];
      if (url) {
        const style = Object.assign({}, BODY, { size: 10.5, color: WINE }), w = this.put(s, x, style);
        this.doc.line(this.page, x, this.y + 2.5, x + w, this.y + 2.5, WINE, 0.4);
        this.doc.link(this.page, x, this.y - 11, w, 16, url);
        return;
      }
      this.put(s, x, Object.assign({}, BODY, { size: 10.5, color: MUTED }));
      this.y += 12;
      this.put(`[${U.instagramMissing[this.lang]}]`, x, Object.assign({}, SMALL, { size: 8 }));
    }

    // -------------------------------------------------------------- frame

    frame() {
      const lang = this.lang, total = this.pages.length;
      this.pages.forEach(({ page, section }, n) => {
        const text = (s, x, y, o) => this.doc.text(page, s, x, y, Object.assign({}, LABEL, o));
        const right = (s, y) => text(s, RIGHT - P.measure(s, P.font("mono"), LABEL.size, LABEL.tracking) + LABEL.tracking, y);
        text(U.brand[lang], LEFT, 42, { color: INK });
        right(section[lang].toUpperCase(), 42);
        right(`${n + 1} / ${total}`, P.HEIGHT - 30);
        // A small note along the edge, as in the binder references.
        text(`${this.info.template.name} — ${this.info.template.title[lang]}`.toUpperCase(), P.WIDTH - 32, 76, { rotate: true, size: 6.8, color: WINE });
      });
    }
  }

  /** Build the PDF for a stored plan. Returns a Blob; throws if anything fails. */
  async function build(plan, work, lang) {
    const flow = new Flow(E.describe(plan), work, lang);
    flow.cover();
    flow.tools();
    flow.action();
    flow.working();
    flow.frame();
    return flow.doc.finish();
  }

  NP.planner = { build };
})(window.NP);
