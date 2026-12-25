(() => {
  const S = window.SITE, WEEKS = window.WEEKS, CREDITS = window.CREDITS || {};
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ORD = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];
  const KEY = "twelve-dates-picks-v1";
  let state = {};
  try { state = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { state = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };

  document.querySelectorAll(".to-name").forEach(e => e.textContent = S.to);
  document.querySelectorAll(".from-name").forEach(e => e.textContent = S.from);

  // ---------- dates ----------
  const d = s => { const [y, m, dd] = s.split("-").map(Number); return new Date(y, m - 1, dd); };
  const fmt = (a, b) => {
    const o = { month: "short", day: "numeric" };
    return `${d(a).toLocaleDateString("en-US", { weekday: "short", ...o })} – ${d(b).toLocaleDateString("en-US", { weekday: "short", ...o, year: "numeric" })}`;
  };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const current = WEEKS.find(w => today >= d(w.start) && today <= d(w.end));

  // ---------- render ----------
  const nav = $("#nav"), main = $("#weeks");
  WEEKS.forEach(w => {
    const b = document.createElement("button");
    b.className = "orn" + (w.birthday ? " orn-bday" : ""); b.textContent = w.n; b.dataset.n = w.n;
    b.setAttribute("aria-label", `Week ${w.n}: ${w.theme}`);
    b.onclick = () => document.getElementById(`week-${w.n}`).scrollIntoView({ behavior: "smooth" });
    nav.appendChild(b);

    const sec = document.createElement("section");
    sec.className = "week" + (w.birthday ? " bday" : ""); sec.id = `week-${w.n}`; sec.dataset.n = w.n;
    const isNow = current && current.n === w.n;
    sec.innerHTML = `
      <div class="week-head">
        <span class="week-tag ${isNow ? "now" : ""}">${isNow ? "✨ This week ✨" : `Week ${w.n}`}</span>
        ${w.birthday ? `<div class="bday-banner">🎂 Your birthday · ${d(w.birthday).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })} 🎉</div>` : ""}
        <p class="verse">On the ${ORD[w.n]} week of Christmas, my true love gave to me… ${esc(w.gift)}</p>
        <h2>${esc(w.theme)}</h2>
        <div class="dates">${fmt(w.start, w.end)}</div>
      </div>
      <div class="cards${w.options.length === 4 ? " four" : ""}">${w.options.map((o, i) => card(o, i)).join("")}</div>`;
    main.appendChild(sec);
  });

  function card(o, i) {
    const dine = o.dine ? `
      <div class="dine">
        <strong>🍽️ ${esc(o.dine.name)}</strong>
        <span class="note">${esc(o.dine.note)}</span>
        <div class="chips">
          <a class="chip menu" href="${o.dine.menu}" target="_blank" rel="noopener">View menu</a>
          ${o.dine.book ? `<a class="chip" href="${o.dine.book}" target="_blank" rel="noopener">Reservations</a>` : ""}
        </div>
      </div>` : "";
    const links = o.links.map(([t, u]) => `<a class="chip" href="${u}" target="_blank" rel="noopener">${esc(t)} ↗</a>`).join("");
    return `
      <article class="card" data-id="${o.id}">
        <div class="photo">
          <img src="img/${o.id}.jpg" alt="${esc(o.title)}" loading="lazy" width="1200" height="800">
          <span class="letter-badge">Option ${"ABCD"[i]}</span>
          <span class="chosen-badge">❤ Chosen</span>
        </div>
        <div class="body">
          <h3>${esc(o.title)}</h3>
          <div class="meta">
            <span class="m-where">${esc(o.where)}</span>
            <span class="m-when">${esc(o.when)}</span>
            <span class="m-cost">${esc(o.cost)}</span>
          </div>
          <p class="blurb">${esc(o.blurb)}</p>
          ${dine}
          ${links ? `<div class="chips">${links}</div>` : ""}
          ${calRow(o)}
          <div class="spacer"></div>
          <button class="pick" type="button">❤️ This one!</button>
          <textarea class="note-in" rows="2" placeholder="Any wishes for this date? (optional)"></textarea>
        </div>
      </article>`;
  }

  function calRow(o) {
    const c = (window.CAL || {})[o.id]; if (!c) return "";
    return `<div class="cal">
        <a class="cal-btn" href="cal/${o.id}.ics" title="Add to calendar">📅 Add to calendar</a>
        <span class="cal-when">${esc(c.when)}</span>
      </div>`;
  }

  // ---------- picks ----------
  const weekOf = id => WEEKS.find(w => w.options.some(o => o.id === id));
  const optOf = id => WEEKS.flatMap(w => w.options).find(o => o.id === id);
  function sync() {
    document.querySelectorAll(".card").forEach(c => {
      const w = weekOf(c.dataset.id), p = state[w.n];
      const chosen = p && p.id === c.dataset.id;
      c.classList.toggle("chosen", !!chosen);
      c.querySelector(".pick").textContent = chosen ? "❤️ Chosen! (tap to undo)" : "❤️ This one!";
      const ta = c.querySelector(".note-in");
      if (chosen && document.activeElement !== ta) ta.value = p.note || "";
    });
    document.querySelectorAll(".orn").forEach(b => b.classList.toggle("picked", !!state[b.dataset.n]));
    const n = Object.keys(state).length, fab = $("#sendFab");
    $("#fabText").textContent = n ? `Send my ${n} pick${n > 1 ? "s" : ""}` : "Send my picks";
    fab.classList.toggle("show", n > 0);
  }
  main.addEventListener("click", e => {
    const btn = e.target.closest(".pick"); if (!btn) return;
    const id = btn.closest(".card").dataset.id, w = weekOf(id);
    if (state[w.n] && state[w.n].id === id) delete state[w.n];
    else { state[w.n] = { id, note: "" }; burst(btn); $("#sendFab").classList.remove("bump"); void $("#sendFab").offsetWidth; $("#sendFab").classList.add("bump"); }
    save(); sync();
  });
  main.addEventListener("input", e => {
    if (!e.target.classList.contains("note-in")) return;
    const id = e.target.closest(".card").dataset.id, w = weekOf(id);
    if (state[w.n]) { state[w.n].note = e.target.value; save(); }
  });

  // ---------- send sheet ----------
  const sheet = $("#sheet");
  function message() {
    const lines = ["My 12 Dates of Christmas picks 🎄", ""];
    WEEKS.forEach(w => {
      const p = state[w.n];
      if (!p) return;
      const o = optOf(p.id);
      lines.push(`Week ${w.n} (${fmt(w.start, w.end)}): ${o.title}`);
      if (p.note) lines.push(`   ↳ ${p.note}`);
    });
    const missing = WEEKS.filter(w => !state[w.n]).map(w => w.n);
    if (missing.length) lines.push("", `Still deciding: week${missing.length > 1 ? "s" : ""} ${missing.join(", ")}`);
    const note = $("#loveNote").value.trim();
    if (note) lines.push("", note);
    lines.push("", "❤️");
    return lines.join("\n");
  }
  function refreshSheet() {
    $("#pickList").innerHTML = WEEKS.filter(w => state[w.n]).map(w => {
      const p = state[w.n], o = optOf(p.id);
      return `<li><strong>Week ${w.n}:</strong> ${esc(o.title)}${p.note ? `<br><span class="small">“${esc(p.note)}”</span>` : ""}</li>`;
    }).join("") || "<li>No picks yet!</li>";
    $("#mailBtn").href = `mailto:${S.email}?subject=${encodeURIComponent("My 12 Dates of Christmas picks 🎄")}&body=${encodeURIComponent(message())}`;
  }
  $("#sendFab").onclick = () => { refreshSheet(); sheet.hidden = false; };
  $("#sheetClose").onclick = () => sheet.hidden = true;
  sheet.onclick = e => { if (e.target === sheet) sheet.hidden = true; };
  $("#loveNote").addEventListener("input", refreshSheet);
  $("#copyBtn").onclick = async () => {
    try { await navigator.clipboard.writeText(message()); $("#copyBtn").textContent = "Copied! Paste it in a text 💬"; }
    catch { $("#copyBtn").textContent = "Couldn't copy. Try the email button"; }
  };

  // ---------- nav highlight + reveal ----------
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add("seen");
    const n = en.target.dataset.n;
    document.querySelectorAll(".orn").forEach(b => b.classList.toggle("active", b.dataset.n === n));
    const act = nav.querySelector(".active"); if (act) act.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }), { rootMargin: "-40% 0px -50% 0px" });
  document.querySelectorAll(".week").forEach(s => io.observe(s));
  const reveal = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add("seen")), { threshold: .08 });
  document.querySelectorAll(".week").forEach(s => reveal.observe(s));
  if (current) { $("#startBtn").textContent = `Jump to this week (week ${current.n}) ↓`; $("#startBtn").href = `#week-${current.n}`; }

  // ---------- envelope intro ----------
  const intro = $("#intro"), env = $("#envelope");
  const openEnv = () => { env.classList.add("open"); intro.classList.add("open"); sessionStorage.setItem("opened", "1"); setTimeout(() => intro.remove(), 2700); };
  if (sessionStorage.getItem("opened")) intro.remove();
  else { env.onclick = openEnv; env.onkeydown = e => (e.key === "Enter" || e.key === " ") && openEnv(); }

  // ---------- credits ----------
  $("#credits").innerHTML = WEEKS.flatMap(w => w.options).map(o => {
    const c = CREDITS[o.id]; if (!c) return "";
    const lic = c.lu ? `<a href="${c.lu}" target="_blank" rel="noopener">${esc(c.l)}</a>` : esc(c.l);
    return `<li>${esc(o.title)}: <a href="${c.p}" target="_blank" rel="noopener">photo</a> by ${esc(c.a)}, ${lic}</li>`;
  }).join("");

  // ---------- heart burst ----------
  function burst(el) {
    const r = el.getBoundingClientRect();
    for (let i = 0; i < 14; i++) {
      const h = document.createElement("span");
      h.textContent = ["❤", "✨", "❤"][i % 3];
      Object.assign(h.style, { position: "fixed", left: r.left + r.width / 2 + "px", top: r.top + "px", zIndex: 80, pointerEvents: "none",
        color: "#b3263a", fontSize: 12 + Math.random() * 14 + "px", transition: "transform 1s ease-out, opacity 1s" });
      document.body.appendChild(h);
      requestAnimationFrame(() => {
        const a = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 70;
        h.style.transform = `translate(${Math.cos(a) * dist}px, ${Math.sin(a) * dist - 40}px) scale(1.2)`; h.style.opacity = 0;
      });
      setTimeout(() => h.remove(), 1100);
    }
  }

  // ---------- snow ----------
  const cv = $("#snow"), cx = cv.getContext("2d");
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let W, H, flakes = [];
    const size = () => { W = cv.width = innerWidth * devicePixelRatio; H = cv.height = innerHeight * devicePixelRatio; cv.style.width = innerWidth + "px"; cv.style.height = innerHeight + "px"; };
    size(); addEventListener("resize", size);
    const N = Math.min(90, Math.floor(innerWidth / 12));
    for (let i = 0; i < N; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 2.2 + .8) * devicePixelRatio, s: Math.random() * .6 + .3, w: Math.random() * Math.PI * 2 });
    (function tick() {
      cx.clearRect(0, 0, W, H);
      cx.fillStyle = "rgba(255,255,255,.85)"; cx.shadowColor = "rgba(150,150,170,.6)"; cx.shadowBlur = 3;
      for (const f of flakes) {
        f.y += f.s * devicePixelRatio; f.w += .01; f.x += Math.sin(f.w) * .4 * devicePixelRatio;
        if (f.y > H) { f.y = -5; f.x = Math.random() * W; }
        cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 7); cx.fill();
      }
      requestAnimationFrame(tick);
    })();
  }

  sync();
})();
