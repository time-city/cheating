(() => {
  "use strict";

  const QUESTIONS = Array.isArray(window.ISTQB_QUESTIONS) ? window.ISTQB_QUESTIONS : [];

  function norm(str) {
    if (!str) return "";
    return str
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase();
  }

  function fold(normStr) {
    return normStr.replace(/[^a-z0-9]+/g, " ").trim();
  }

  const INDEX = QUESTIONS.map((q) => {
    const correctOpt = q.options.find((o) => o.key === q.answer);
    const ansText = correctOpt ? correctOpt.text : "";
    const optsStr = q.options.map((o) => o.text).join(" ");
    const qNorm = norm(q.question);
    const fullNorm = norm(`${q.question} ${optsStr}`);
    return {
      q,
      ansText,
      qLower: q.question.toLowerCase(),
      qNorm,
      qFold: fold(qNorm),
      fullNorm,
      fullFold: fold(fullNorm),
    };
  });

  const input = document.getElementById("q-input");
  const clearBtn = document.getElementById("clear-btn");
  const resultsEl = document.getElementById("results");

  function highlightMatches(terms) {
    if (CSS.highlights) CSS.highlights.clear();
    if (!terms.length) return;

    const nodes = resultsEl.querySelectorAll(".js-hl");
    const ranges = [];

    for (const el of nodes) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const textNodes = [];
      for (let n = walker.nextNode(); n; n = walker.nextNode()) textNodes.push(n);

      for (const tn of textNodes) {
        const orig = tn.textContent;
        if (!orig) continue;

        const normChars = [];
        const mapIdx = [];
        for (let i = 0; i < orig.length; i++) {
          const b = norm(orig[i]);
          for (let k = 0; k < b.length; k++) {
            normChars.push(b[k]);
            mapIdx.push(i);
          }
        }
        const nStr = normChars.join("");

        if (CSS.highlights) {
          for (const t of terms) {
            let p = nStr.indexOf(t);
            while (p !== -1) {
              const s = mapIdx[p];
              const e = mapIdx[p + t.length - 1] + 1;
              if (s !== undefined && e <= orig.length) {
                const r = new Range();
                r.setStart(tn, s);
                r.setEnd(tn, e);
                ranges.push(r);
              }
              p = nStr.indexOf(t, p + t.length);
            }
          }
        } else {
          const t = terms[0];
          let p = nStr.indexOf(t);
          if (p === -1) continue;
          const frag = document.createDocumentFragment();
          let last = 0;
          while (p !== -1) {
            const s = mapIdx[p];
            const e = mapIdx[p + t.length - 1] + 1;
            if (s >= last) {
              frag.append(orig.slice(last, s));
              const m = document.createElement("mark");
              m.className = "hl";
              m.textContent = orig.slice(s, e);
              frag.append(m);
              last = e;
            }
            p = nStr.indexOf(t, p + t.length);
          }
          frag.append(orig.slice(last));
          tn.replaceWith(frag);
        }
      }
    }

    if (CSS.highlights && ranges.length) {
      CSS.highlights.set("search-results", new Highlight(...ranges));
    }
  }

  function search() {
    const raw = input.value.trim();
    clearBtn.hidden = raw.length === 0;
    resultsEl.textContent = "";

    // Empty input -> show nothing at all
    if (!raw) {
      if (CSS.highlights) CSS.highlights.clear();
      return;
    }

    const qLower = raw.toLowerCase();
    const qNorm = norm(raw);
    const qFold = fold(qNorm);
    const tokens = qFold ? qFold.split(/\s+/).filter(Boolean) : [];
    const hlTerms = tokens.filter((t) => t.length >= 2);

    const hits = [];
    for (const item of INDEX) {
      let score = 0;
      if (item.qLower.includes(qLower)) {
        score = 200;
      } else if (item.qNorm.includes(qNorm)) {
        score = 170;
      } else if (qFold && item.qFold.includes(qFold)) {
        score = 150;
      } else if (tokens.length && tokens.every((t) => item.qFold.includes(t))) {
        score = 120;
      } else if (qFold && item.fullFold.includes(qFold)) {
        score = 80;
      } else if (tokens.length && tokens.every((t) => item.fullFold.includes(t))) {
        score = 60;
      }

      if (score > 0) hits.push({ item, score });
    }

    hits.sort((a, b) => b.score - a.score);

    if (hits.length === 0) {
      const msg = document.createElement("div");
      msg.className = "no-match";
      msg.textContent = "Không tìm thấy câu khớp.";
      resultsEl.appendChild(msg);
      if (CSS.highlights) CSS.highlights.clear();
      return;
    }

    const topHits = hits.slice(0, 15);
    const frag = document.createDocumentFragment();

    for (const { item } of topHits) {
      const { q, ansText } = item;
      const box = document.createElement("div");
      box.className = "hit";

      // Prominent answer right on top
      const ansRow = document.createElement("div");
      ansRow.className = "hit-answer";

      const keyBadge = document.createElement("span");
      keyBadge.className = "hit-key";
      keyBadge.textContent = q.answer;

      const ansSpan = document.createElement("span");
      ansSpan.className = "js-hl";
      ansSpan.textContent = ansText;

      ansRow.append(keyBadge, ansSpan);
      box.appendChild(ansRow);

      // Matched question line underneath so you can confirm it's the exact question
      const qLine = document.createElement("p");
      qLine.className = "hit-question js-hl";
      qLine.textContent = q.question;
      box.appendChild(qLine);

      // Show figure only if this question depends on an image
      if (q.images && q.images.length > 0) {
        for (const im of q.images) {
          const wrap = document.createElement("div");
          wrap.className = "hit-img";
          const img = document.createElement("img");
          img.src = im.src;
          img.alt = "Hình câu hỏi";
          img.width = im.width;
          img.height = im.height;
          img.loading = "lazy";
          wrap.appendChild(img);
          box.appendChild(wrap);
        }
      }

      // Optional tucked-away explanation if needed
      const details = document.createElement("details");
      details.className = "hit-more";
      const summary = document.createElement("summary");
      summary.textContent = "Xem giải thích";
      const exp = document.createElement("p");
      exp.className = "hit-exp";
      exp.textContent = q.explanation;
      details.append(summary, exp);
      box.appendChild(details);

      frag.appendChild(box);
    }

    resultsEl.appendChild(frag);
    highlightMatches(hlTerms);
  }

  input.addEventListener("input", search);

  clearBtn.addEventListener("click", () => {
    input.value = "";
    search();
    input.focus();
  });

  document.addEventListener("keydown", (e) => {
    const isCmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
    const isSlash = e.key === "/" && document.activeElement !== input;
    if (isCmdK || isSlash) {
      e.preventDefault();
      input.focus();
      input.select();
    } else if (e.key === "Escape") {
      input.value = "";
      search();
      input.focus();
    }
  });
})();
