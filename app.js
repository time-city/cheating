(() => {
  "use strict";

  const QUESTIONS = Array.isArray(window.ISTQB_QUESTIONS) ? window.ISTQB_QUESTIONS : [];
  const WORD_CHAR_RE = /[\p{L}\p{N}]/u;

  function stripAccents(str) {
    if (!str) return "";
    return str
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D");
  }

  // Keep letters & digits (preserving Vietnamese accents), collapse punctuation to single spaces, pad with spaces
  function padWordsAccented(str) {
    if (!str) return " ";
    const cleaned = str.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    return cleaned ? ` ${cleaned} ` : " ";
  }

  // Strip accents, collapse punctuation to single spaces, pad with spaces for exact whole-word boundary matching
  function padWordsPlain(str) {
    if (!str) return " ";
    const cleaned = stripAccents(str).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    return cleaned ? ` ${cleaned} ` : " ";
  }

  const INDEX = QUESTIONS.map((q) => {
    const correctOpt = q.options.find((o) => o.key === q.answer);
    const ansText = correctOpt ? correctOpt.text : "";
    const optsStr = q.options.map((o) => o.text).join(" ");
    const fullStr = `${q.question} ${optsStr}`;

    const qPadAcc = padWordsAccented(q.question);
    const qPadPlain = padWordsPlain(q.question);
    const fullPadAcc = padWordsAccented(fullStr);
    const fullPadPlain = padWordsPlain(fullStr);

    return {
      q,
      ansText,
      qPadAcc,
      qPadPlain,
      fullPadAcc,
      fullPadPlain,
      qWordsAcc: new Set(qPadAcc.trim().split(" ").filter(Boolean)),
      qWordsPlain: new Set(qPadPlain.trim().split(" ").filter(Boolean)),
      fullWordsAcc: new Set(fullPadAcc.trim().split(" ").filter(Boolean)),
      fullWordsPlain: new Set(fullPadPlain.trim().split(" ").filter(Boolean)),
    };
  });

  const input = document.getElementById("q-input");
  const clearBtn = document.getElementById("clear-btn");
  const resultsEl = document.getElementById("results");

  function isWordBoundary(str, startIdx, endIdx) {
    const beforeOk = startIdx === 0 || !WORD_CHAR_RE.test(str[startIdx - 1]);
    const afterOk = endIdx >= str.length || !WORD_CHAR_RE.test(str[endIdx]);
    return beforeOk && afterOk;
  }

  function highlightMatches(terms, useAccents) {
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
          const ch = useAccents ? orig[i].toLowerCase() : stripAccents(orig[i]).toLowerCase();
          for (let k = 0; k < ch.length; k++) {
            normChars.push(ch[k]);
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
              if (s !== undefined && e <= orig.length && isWordBoundary(orig, s, e)) {
                const r = new Range();
                r.setStart(tn, s);
                r.setEnd(tn, e);
                ranges.push(r);
              }
              p = nStr.indexOf(t, p + 1);
            }
          }
        } else {
          const matchedSpans = [];
          for (const t of terms) {
            let p = nStr.indexOf(t);
            while (p !== -1) {
              const s = mapIdx[p];
              const e = mapIdx[p + t.length - 1] + 1;
              if (s !== undefined && e <= orig.length && isWordBoundary(orig, s, e)) {
                matchedSpans.push([s, e]);
              }
              p = nStr.indexOf(t, p + 1);
            }
          }
          if (!matchedSpans.length) continue;
          matchedSpans.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
          const frag = document.createDocumentFragment();
          let last = 0;
          for (const [s, e] of matchedSpans) {
            if (s < last) continue;
            frag.append(orig.slice(last, s));
            const m = document.createElement("mark");
            m.className = "hl";
            m.textContent = orig.slice(s, e);
            frag.append(m);
            last = e;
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

    if (!raw) {
      if (CSS.highlights) CSS.highlights.clear();
      return;
    }

    // If user typed Vietnamese accents, enforce exact accented words; otherwise match accent-insensitive whole words
    const hasAccents = raw.toLowerCase() !== stripAccents(raw).toLowerCase();
    const qPad = hasAccents ? padWordsAccented(raw) : padWordsPlain(raw);
    const tokens = qPad.trim().split(" ").filter(Boolean);

    if (tokens.length === 0) {
      if (CSS.highlights) CSS.highlights.clear();
      return;
    }

    const phraseHits = [];
    const wordSetHits = [];

    for (const item of INDEX) {
      const targetQPad = hasAccents ? item.qPadAcc : item.qPadPlain;
      const targetFullPad = hasAccents ? item.fullPadAcc : item.fullPadPlain;
      const targetQWords = hasAccents ? item.qWordsAcc : item.qWordsPlain;
      const targetFullWords = hasAccents ? item.fullWordsAcc : item.fullWordsPlain;

      // 1. Exact consecutive whole-word phrase match (e.g. " age " or " decision table ")
      if (targetQPad.includes(qPad)) {
        phraseHits.push({ item, score: 200 });
        continue;
      }
      if (targetFullPad.includes(qPad)) {
        phraseHits.push({ item, score: 150 });
        continue;
      }

      // 2. Every typed word exists as an exact whole word (never a partial substring inside another word)
      if (tokens.length > 1) {
        if (tokens.every((t) => targetQWords.has(t))) {
          wordSetHits.push({ item, score: 100 });
        } else if (tokens.every((t) => targetFullWords.has(t))) {
          wordSetHits.push({ item, score: 70 });
        }
      }
    }

    // Prefer exact consecutive phrase matches; only fall back to whole-word set if no exact phrase exists
    const hits = phraseHits.length > 0 ? phraseHits : wordSetHits;
    hits.sort((a, b) => b.score - a.score);

    if (hits.length === 0) {
      const msg = document.createElement("div");
      msg.className = "no-match";
      msg.textContent = "Không tìm thấy câu chứa đúng từ này.";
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

      const qLine = document.createElement("p");
      qLine.className = "hit-question js-hl";
      qLine.textContent = q.question;
      box.appendChild(qLine);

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
    highlightMatches(tokens, hasAccents);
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
