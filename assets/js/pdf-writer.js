// A small PDF writer. No library is installed and I may not download one,
// so this file writes the format directly: embedded TrueType subsets, a real
// Unicode text layer, links, thin vector shapes and small images.
(function (NP) {
  "use strict";

  const WIDTH = 595.28, HEIGHT = 841.89; // A4 in points

  // ---------------------------------------------------------------- fonts

  function decodeBase64(s) {
    const bin = atob(s), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  /** Reads the subsets produced by tools/build_fonts.py (format 4 cmap, long loca). */
  class Font {
    constructor(key) {
      this.key = key;
      this.bytes = decodeBase64(NP.fontData[key]);
      const d = this.view = new DataView(this.bytes.buffer);
      this.tables = {};
      for (let i = 0; i < d.getUint16(4); i++) {
        const r = 12 + 16 * i;
        this.tables[String.fromCharCode(...this.bytes.subarray(r, r + 4))] = { offset: d.getUint32(r + 8), length: d.getUint32(r + 12) };
      }
      const t = (name) => this.tables[name].offset;
      this.upm = d.getUint16(t("head") + 18);
      this.bbox = [36, 38, 40, 42].map((o) => d.getInt16(t("head") + o));
      this.ascent = d.getInt16(t("hhea") + 4);
      this.descent = d.getInt16(t("hhea") + 6);
      this.count = d.getUint16(t("maxp") + 4);
      this.glyphs = this.readCmap(t("cmap"));
      this.kerning = this.tables.kern ? this.readKerning(t("kern")) : new Map();
      this.capHeight = d.getInt16(t("OS/2") + 88);
    }

    readCmap(at) {
      const d = this.view, o = at + d.getUint32(at + 8), n = d.getUint16(o + 6) / 2, map = new Map();
      for (let s = 0; s < n; s++) {
        const end = d.getUint16(o + 14 + 2 * s), start = d.getUint16(o + 16 + 2 * (n + s)), delta = d.getUint16(o + 16 + 2 * (2 * n + s));
        for (let c = start; c <= end && c < 0xffff; c++) map.set(c, (c + delta) & 0xffff);
      }
      return map;
    }

    readKerning(at) {
      const d = this.view, n = d.getUint16(at + 10), map = new Map();
      for (let i = 0; i < n; i++) {
        const o = at + 18 + 6 * i;
        map.set(d.getUint32(o), d.getInt16(o + 4));
      }
      return map;
    }

    has(cp) { return this.glyphs.has(cp); }
    advance(cp) { return this.view.getUint16(this.tables.hmtx.offset + 4 * this.glyphs.get(cp)); }
    kern(a, b) { return this.kerning.get(((this.glyphs.get(a) << 16) | this.glyphs.get(b)) >>> 0) || 0; }

    glyphRange(g) {
      const o = this.tables.loca.offset + 4 * g;
      return [this.view.getUint32(o), this.view.getUint32(o + 4)];
    }

    /** Keep only the outlines used in this document; glyph numbers stay the same. */
    subset(codes) {
      const d = this.view, base = this.tables.glyf.offset, keep = new Set([0]);
      const visit = (g) => {
        if (keep.has(g)) return;
        keep.add(g);
        const [a, b] = this.glyphRange(g);
        if (b - a < 10 || d.getInt16(base + a) >= 0) return;
        let p = base + a + 10, flags;
        do {
          flags = d.getUint16(p);
          visit(d.getUint16(p + 2));
          p += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0);
        } while (flags & 0x20);
      };
      codes.forEach((c) => visit(this.glyphs.get(c)));

      const loca = new DataView(new ArrayBuffer(4 * (this.count + 1))), pieces = [];
      let size = 0;
      for (let g = 0; g < this.count; g++) {
        loca.setUint32(4 * g, size);
        if (!keep.has(g)) continue;
        const [a, b] = this.glyphRange(g);
        pieces.push(this.bytes.subarray(base + a, base + b));
        size += b - a;
      }
      loca.setUint32(4 * this.count, size);
      const table = (n) => this.bytes.subarray(this.tables[n].offset, this.tables[n].offset + this.tables[n].length);
      return buildFont({ glyf: join(pieces), head: table("head"), hhea: table("hhea"), hmtx: table("hmtx"),
        loca: new Uint8Array(loca.buffer), maxp: table("maxp") });
    }
  }

  function buildFont(tables) {
    const names = Object.keys(tables).sort(), n = names.length;
    const head = new DataView(new ArrayBuffer(12 + 16 * n)), power = 2 ** Math.floor(Math.log2(n));
    head.setUint32(0, 0x10000);
    head.setUint16(4, n);
    head.setUint16(6, 16 * power);
    head.setUint16(8, Math.log2(power));
    head.setUint16(10, 16 * (n - power));
    let at = 12 + 16 * n;
    const pieces = [new Uint8Array(head.buffer)];
    names.forEach((name, i) => {
      const padded = new Uint8Array(Math.ceil(tables[name].length / 4) * 4);
      padded.set(tables[name]);
      const v = new DataView(padded.buffer);
      let sum = 0;
      for (let k = 0; k < padded.length; k += 4) sum = (sum + v.getUint32(k)) >>> 0;
      const r = 12 + 16 * i;
      for (let k = 0; k < 4; k++) head.setUint8(r + k, name.charCodeAt(k));
      head.setUint32(r + 4, sum);
      head.setUint32(r + 8, at);
      head.setUint32(r + 12, tables[name].length);
      pieces.push(padded);
      at += padded.length;
    });
    return join(pieces);
  }

  // ---------------------------------------------------------------- bytes

  function join(list) {
    const out = new Uint8Array(list.reduce((n, a) => n + a.length, 0));
    let at = 0;
    list.forEach((a) => { out.set(a, at); at += a.length; });
    return out;
  }

  /** Every string I write into the file is ASCII, so one character is one byte. */
  function ascii(s) {
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }

  async function deflate(bytes) {
    if (typeof CompressionStream !== "function") return null;
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  const hex4 = (n) => n.toString(16).toUpperCase().padStart(4, "0");
  const utf16 = (s) => { let out = ""; for (let i = 0; i < s.length; i++) out += hex4(s.charCodeAt(i)); return out; };
  const num = (n) => String(Math.round(n * 1000) / 1000);
  const rgb = (hex) => [1, 3, 5].map((i) => num(parseInt(hex.slice(i, i + 2), 16) / 255)).join(" ");

  // ---------------------------------------------------------------- text runs

  const segmenter = typeof Intl === "object" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;

  /** Characters as a reader sees them: an emoji or an accented letter stays whole. */
  function graphemes(s) {
    if (segmenter) return Array.from(segmenter.segment(s), (x) => x.segment);
    return s.match(/(?:\P{M}(?:\u200D\P{M}|[\p{M}\uFE0F\u{1F3FB}-\u{1F3FF}])*)|\p{M}/gu) || [];
  }

  /** Split into runs the font can draw and runs that need the device font. */
  function runsOf(s, font) {
    const runs = [];
    graphemes(s).forEach((g) => {
      const codes = Array.from(g, (c) => c.codePointAt(0));
      const drawable = codes.every((c) => font.has(c));
      const last = runs[runs.length - 1];
      if (last && last.drawable === drawable) { last.text += g; last.codes.push(...codes); } else runs.push({ drawable, text: g, codes });
    });
    return runs;
  }

  const RASTER = 4; // pixels per point for fallback images
  let canvas = null;
  function rasterContext(size) {
    canvas = canvas || document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.font = `${size * RASTER}px "NP Sans", system-ui, sans-serif`;
    return ctx;
  }
  const rasterWidth = (text, size) => rasterContext(size).measureText(text).width / RASTER;

  function measure(text, font, size, tracking) {
    let w = 0;
    runsOf(text, font).forEach((run) => {
      if (!run.drawable) { w += rasterWidth(run.text, size) + (tracking || 0); return; }
      run.codes.forEach((c, i) => {
        w += (font.advance(c) + (i ? font.kern(run.codes[i - 1], c) : 0)) * size / font.upm + (tracking || 0);
      });
    });
    return w;
  }

  /** Break text into lines that fit. A word longer than the line is broken inside. */
  function wrap(text, font, size, width, tracking) {
    const lines = [];
    const fits = (s) => measure(s, font, size, tracking) <= width + 0.01;
    String(text).normalize("NFC").replace(/\r\n?/g, "\n").replace(/\t/g, " ").split("\n").forEach((paragraph) => {
      let line = "";
      paragraph.split(/ +/).filter(Boolean).forEach((word) => {
        const joined = line ? line + " " + word : word;
        if (fits(joined)) { line = joined; return; }
        if (line) lines.push(line);
        line = "";
        if (fits(word)) { line = word; return; }
        graphemes(word).forEach((g) => {
          if (line && !fits(line + g)) { lines.push(line); line = ""; }
          line += g;
        });
      });
      lines.push(line);
    });
    return lines;
  }

  // ---------------------------------------------------------------- document

  const cache = {};
  const font = (key) => cache[key] || (cache[key] = new Font(key));

  class Doc {
    constructor(info) {
      this.info = info;
      this.pages = [];
      this.used = {};   // font key -> set of character codes
      this.images = [];
    }

    addPage() {
      const page = { ops: [], links: [] };
      this.pages.push(page);
      return page;
    }

    // Coordinates are measured from the top left corner; y is the text baseline.

    text(page, s, x, y, o) {
      if (!s) return 0;
      const f = font(o.font), size = o.size, tracking = o.tracking || 0;
      const used = this.used[o.font] = this.used[o.font] || new Set();
      const place = o.rotate ? `0 -1 1 0 ${num(x)} ${num(HEIGHT - y)} Tm` : null;
      let at = x;
      runsOf(s, f).forEach((run) => {
        const width = measure(run.text, f, size, tracking);
        if (!run.drawable) { this.raster(page, run.text, at, y, o); at += width; return; }
        let array = "", open = false;
        run.codes.forEach((c, i) => {
          used.add(c);
          const k = i ? f.kern(run.codes[i - 1], c) : 0;
          if (k) { array += `>${num(-k * 1000 / f.upm)}`; open = false; }
          if (!open) { array += "<"; open = true; }
          array += hex4(c);
        });
        const show = `BT /${o.font} ${num(size)} Tf ${rgb(o.color)} rg ${num(tracking)} Tc ${place || `${num(at)} ${num(HEIGHT - y)} Td`} [${array}>] TJ ET`;
        // Spaced letters could be read as separate words, so I attach the plain text.
        page.ops.push(tracking ? `/Span <</ActualText <FEFF${utf16(run.text)}>>> BDC ${show} EMC` : show);
        at += width;
      });
      return at - x;
    }

    /** Draw characters outside the bundled fonts with the device font, keeping their text. */
    raster(page, s, x, y, o) {
      const w = rasterWidth(s, o.size), up = o.size * 1.15, down = o.size * 0.4;
      const pw = Math.max(1, Math.ceil(w * RASTER)), ph = Math.ceil((up + down) * RASTER);
      rasterContext(o.size);
      canvas.width = pw;
      canvas.height = ph;
      const ctx = rasterContext(o.size);
      ctx.fillStyle = o.color;
      ctx.textBaseline = "alphabetic";
      ctx.fillText(s, 0, up * RASTER);
      const px = ctx.getImageData(0, 0, pw, ph).data, colour = new Uint8Array(pw * ph * 3), alpha = new Uint8Array(pw * ph);
      for (let i = 0; i < pw * ph; i++) {
        colour.set([px[4 * i], px[4 * i + 1], px[4 * i + 2]], 3 * i);
        alpha[i] = px[4 * i + 3];
      }
      const name = "Im" + (this.images.push({ pw, ph, colour, alpha }) - 1);
      const space = font("sans").advance(32) * o.size / font("sans").upm;
      (this.used.sans = this.used.sans || new Set()).add(32);
      const pdfY = HEIGHT - y;
      page.ops.push(`q ${num(pw / RASTER)} 0 0 ${num(ph / RASTER)} ${num(x)} ${num(pdfY - down)} cm /${name} Do Q`);
      page.ops.push(`/Span <</ActualText <FEFF${utf16(s)}>>> BDC q BT 3 Tr /sans ${num(o.size)} Tf ${num(100 * w / space)} Tz ${num(x)} ${num(pdfY)} Td <0020> Tj ET Q EMC`);
    }

    rect(page, x, y, w, h, color) {
      page.ops.push(`${rgb(color)} rg ${num(x)} ${num(HEIGHT - y - h)} ${num(w)} ${num(h)} re f`);
    }

    line(page, x1, y1, x2, y2, color, width) {
      page.ops.push(`${rgb(color)} RG ${num(width || 0.5)} w ${num(x1)} ${num(HEIGHT - y1)} m ${num(x2)} ${num(HEIGHT - y2)} l S`);
    }

    /** Points are [dx, dy] from (x, y); the first starts the curve, then groups of three. */
    curve(page, x, y, points, color, width) {
      const p = points.map(([dx, dy]) => `${num(x + dx)} ${num(HEIGHT - y - dy)}`);
      page.ops.push(`${rgb(color)} RG ${num(width || 0.6)} w 1 J ${p[0]} m ${p.slice(1).join(" ")} c S 0 J`);
    }

    circle(page, x, y, r, o) {
      const k = r * 0.5523, cy = HEIGHT - y, p = (dx, dy) => `${num(x + dx)} ${num(cy + dy)}`;
      const path = `${p(r, 0)} m ${p(r, k)} ${p(k, r)} ${p(0, r)} c ${p(-k, r)} ${p(-r, k)} ${p(-r, 0)} c ${p(-r, -k)} ${p(-k, -r)} ${p(0, -r)} c ${p(k, -r)} ${p(r, -k)} ${p(r, 0)} c h`;
      page.ops.push(o.fill ? `${rgb(o.fill)} rg ${path} f` : `${rgb(o.stroke)} RG ${num(o.width || 0.6)} w ${path} S`);
    }

    link(page, x, y, w, h, url) {
      page.links.push({ rect: [x, HEIGHT - y - h, x + w, HEIGHT - y].map(num).join(" "), url });
    }

    async finish() {
      const objects = [null]; // object numbers start at 1
      const reserve = () => objects.push(null) - 1;
      const put = (body, id) => { const n = id || reserve(); objects[n] = [ascii(body)]; return n; };
      const stream = async (dict, bytes) => {
        const packed = await deflate(bytes), data = packed || bytes, n = reserve();
        objects[n] = [ascii(`<<${dict}${packed ? "/Filter/FlateDecode" : ""}/Length ${data.length}>>\nstream\n`), data, ascii("\nendstream")];
        return n;
      };

      const fonts = [];
      for (const key of Object.keys(this.used)) {
        const f = font(key), codes = [...this.used[key]].sort((a, b) => a - b), k = 1000 / f.upm;
        const program = f.subset(codes);
        const file = await stream(`/Length1 ${program.length}`, program);
        // The character code is the Unicode value itself; this map leads to the glyph.
        const map = new DataView(new ArrayBuffer(2 * (codes[codes.length - 1] + 1)));
        codes.forEach((c) => map.setUint16(2 * c, f.glyphs.get(c)));
        const cidMap = await stream("", new Uint8Array(map.buffer));
        const ranges = [];
        for (let i = 0; i < codes.length; i += 100) {
          const part = codes.slice(i, i + 100);
          ranges.push(`${part.length} beginbfchar\n${part.map((c) => `<${hex4(c)}> <${hex4(c)}>`).join("\n")}\nendbfchar`);
        }
        const unicode = await stream("", ascii(`/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo <</Registry (Adobe) /Ordering (UCS) /Supplement 0>> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n${ranges.join("\n")}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`));
        const name = `NATELA+NP${key[0].toUpperCase()}${key.slice(1)}`, italic = key.endsWith("Italic");
        const descriptor = put(`<</Type/FontDescriptor/FontName/${name}/Flags ${(key.startsWith("serif") ? 2 : 0) | (key === "mono" ? 1 : 0) | (italic ? 64 : 0) | 4}/FontBBox[${f.bbox.map((v) => num(v * k)).join(" ")}]/ItalicAngle ${italic ? -12 : 0}/Ascent ${num(f.ascent * k)}/Descent ${num(f.descent * k)}/CapHeight ${num(f.capHeight * k)}/StemV 80/FontFile2 ${file} 0 R>>`);
        const descendant = put(`<</Type/Font/Subtype/CIDFontType2/BaseFont/${name}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${descriptor} 0 R/DW 500/W[${codes.map((c) => `${c}[${num(f.advance(c) * k)}]`).join("")}]/CIDToGIDMap ${cidMap} 0 R>>`);
        fonts.push(`/${key} ${put(`<</Type/Font/Subtype/Type0/BaseFont/${name}/Encoding/Identity-H/DescendantFonts[${descendant} 0 R]/ToUnicode ${unicode} 0 R>>`)} 0 R`);
      }

      const images = [];
      for (const [i, im] of this.images.entries()) {
        const size = `/Type/XObject/Subtype/Image/Width ${im.pw}/Height ${im.ph}/BitsPerComponent 8`;
        const mask = await stream(`${size}/ColorSpace/DeviceGray`, im.alpha);
        images.push(`/Im${i} ${await stream(`${size}/ColorSpace/DeviceRGB/SMask ${mask} 0 R`, im.colour)} 0 R`);
      }

      const resources = put(`<</Font<<${fonts.join("")}>>/XObject<<${images.join("")}>>>>`);
      const tree = reserve(), kids = [];
      for (const page of this.pages) {
        const content = await stream("", ascii(page.ops.join("\n")));
        const annots = page.links.map((l) => put(`<</Type/Annot/Subtype/Link/Rect[${l.rect}]/Border[0 0 0]/F 4/A<</S/URI/URI(${l.url.replace(/[\\()]/g, "\\$&")})>>>>`));
        kids.push(put(`<</Type/Page/Parent ${tree} 0 R/MediaBox[0 0 ${WIDTH} ${HEIGHT}]/Resources ${resources} 0 R/Contents ${content} 0 R${annots.length ? `/Annots[${annots.map((a) => `${a} 0 R`).join(" ")}]` : ""}>>`));
      }
      put(`<</Type/Pages/Count ${kids.length}/Kids[${kids.map((k) => `${k} 0 R`).join(" ")}]>>`, tree);
      const root = put(`<</Type/Catalog/Pages ${tree} 0 R/Lang(${this.info.lang})/ViewerPreferences<</DisplayDocTitle true>>>>`);
      const meta = put(`<</Title<FEFF${utf16(this.info.title)}>/Author<FEFF${utf16(this.info.author)}>/Creator(Natela Planner 2027)>>`);

      const pieces = [new Uint8Array([...ascii("%PDF-1.7\n%"), 0xe2, 0xe3, 0xcf, 0xd3, 10])], offsets = [];
      let at = pieces[0].length;
      const push = (b) => { pieces.push(b); at += b.length; };
      for (let n = 1; n < objects.length; n++) {
        offsets.push(at);
        push(ascii(`${n} 0 obj\n`));
        objects[n].forEach(push);
        push(ascii("\nendobj\n"));
      }
      const table = at;
      push(ascii(`xref\n0 ${objects.length}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<</Size ${objects.length}/Root ${root} 0 R/Info ${meta} 0 R>>\nstartxref\n${table}\n%%EOF\n`));
      return new Blob(pieces, { type: "application/pdf" });
    }
  }

  NP.pdf = { WIDTH, HEIGHT, Doc, font, measure, wrap, graphemes, decodeBase64 };
})(window.NP);
