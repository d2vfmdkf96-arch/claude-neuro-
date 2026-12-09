const $ = (s) => document.querySelector(s);
const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);
const esc = (t) => t.replace(/[&<>]/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
const known = new Set(JSON.parse(localStorage.getItem("known") || "[]"));
const save = () => localStorage.setItem("known", JSON.stringify([...known]));
const tabs = ["cards", "quiz", "case"];
tabs.forEach((t) => ($("#t-" + t).onclick = () => show(t)));
function show(t) {
  tabs.forEach((x) => { $("#p-" + x).hidden = x !== t; $("#t-" + x).setAttribute("aria-selected", x === t); });
}
// category filter shared by cards and quiz
const sel = $("#cat");
sel.innerHTML = '<option value="all">All categories</option>' + Object.entries(CATS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
const pool = () => S.filter((s) => sel.value === "all" || s.cat === sel.value);
sel.onchange = () => { deck = shuffle(pool()); i = 0; drawCard(); newQ(); };

// ---- Flashcards ----
let deck = shuffle(S), i = 0, flipped = false;
function drawCard() {
  const s = deck[i % deck.length];
  flipped = false;
  $("#card").innerHTML = `<small>${CATS[s.cat]}</small><h2>${esc(s.n)}</h2><p class="hint">Tap to flip</p>`;
  $("#count").textContent = `${(i % deck.length) + 1} / ${deck.length} - ${known.size} marked known`;
}
$("#card").onclick = () => {
  const s = deck[i % deck.length];
  flipped = !flipped;
  $("#card").innerHTML = flipped
    ? `<small>${CATS[s.cat]}</small><h3>${esc(s.n)}</h3><p><b>Function:</b> ${esc(s.f)}</p>${s.d ? `<p><b>In this case:</b> ${esc(s.d)}</p>` : ""}`
    : `<small>${CATS[s.cat]}</small><h2>${esc(s.n)}</h2><p class="hint">Tap to flip</p>`;
};
$("#next").onclick = () => { i++; drawCard(); };
$("#prev").onclick = () => { i = (i - 1 + deck.length) % deck.length; drawCard(); };
$("#know").onclick = () => { known.add(deck[i % deck.length].n); save(); i++; drawCard(); };
$("#reset").onclick = () => { known.clear(); save(); drawCard(); };

// ---- Quiz ----
let score = 0, total = 0, cur;
function newQ() {
  const p = pool().length >= 4 ? pool() : S;
  cur = shuffle(p)[0];
  const mode = cur.d && Math.random() < 0.5 ? "d" : "f";
  const opts = shuffle([cur, ...shuffle(p.filter((s) => s !== cur)).slice(0, 3)]);
  $("#q").innerHTML = (mode === "d" ? "Which structure fits this finding?<br><i>" : "Which structure matches this function?<br><i>") + esc(cur[mode]) + "</i>";
  $("#opts").innerHTML = "";
  $("#fb").textContent = "";
  $("#nq").hidden = true;
  opts.forEach((o) => {
    const b = document.createElement("button");
    b.className = "opt"; b.textContent = o.n;
    b.onclick = () => {
      total++;
      const ok = o === cur;
      if (ok) score++;
      [...$("#opts").children].forEach((x) => { x.disabled = true; if (x.textContent === cur.n) x.classList.add("right"); });
      if (!ok) b.classList.add("wrong");
      $("#fb").textContent = (ok ? "Correct. " : "Not quite. ") + (cur.d || cur.f);
      $("#score").textContent = `Score: ${score} / ${total}`;
      $("#nq").hidden = false;
    };
    $("#opts").append(b);
  });
}
$("#nq").onclick = newQ;

// ---- Case builder ----
const keyed = S.filter((s) => s.key);
$("#slots").innerHTML = Array.from({ length: 7 }, (_, n) => `<label>Tag ${n + 1}<input list="names" id="s${n}" placeholder="Type a structure"></label>`).join("");
$("#names").innerHTML = S.map((s) => `<option value="${esc(s.n)}">`).join("");
$("#check").onclick = () => {
  const picks = [...Array(7).keys()].map((n) => S.find((s) => s.n === $("#s" + n).value)).filter(Boolean);
  const uniq = [...new Set(picks)];
  const counts = {}; uniq.forEach((s) => (counts[s.cat] = (counts[s.cat] || 0) + 1));
  const rules = Object.keys(counts).length >= 3 && Math.max(...Object.values(counts)) <= 3 && uniq.length === 7;
  const rows = uniq.map((s) => `<li><b>${esc(s.n)}</b> - ${CATS[s.cat]} ${s.d ? "" : "<em>(little relevance to this case)</em>"}<br>${esc(s.d || s.f)}</li>`).join("");
  $("#res").innerHTML = `<p class="${rules ? "ok" : "bad"}">${uniq.length} distinct structures, ${Object.keys(counts).length} categories. ${rules ? "Meets the exam rules (7 structures, 3+ categories, max 3 per category)." : "Rule check failed: need 7 distinct structures, 3+ categories, no more than 3 per category."}</p><ul>${rows}</ul>`;
};
$("#answer").onclick = () => {
  $("#res").innerHTML = "<p>One strong set (jugular foramen syndrome):</p><ul>" + keyed.map((s) => `<li><b>${esc(s.n)}</b> - ${CATS[s.cat]}<br><b>Function:</b> ${esc(s.f)}<br><b>Case:</b> ${esc(s.d)}</li>`).join("") + "</ul>";
};
drawCard(); newQ();
