/* Södra IK – funktioner. Samma fil för engelska och svenska sidan. */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const SV = document.documentElement.lang === 'sv';
const LOC = SV ? 'sv-SE' : 'en-GB';
const DEMO_NOTE = SV ? ' (Demo: inget skickas.)' : ' (Demo: nothing is sent.)'; // Sätt till '' när formuläret kopplas till en riktig tjänst.

/* 1. Mobilmeny */
const tg = $('.tg'), menu = $('#menu');
if (tg && menu) {
  tg.addEventListener('click', () => tg.setAttribute('aria-expanded', menu.classList.toggle('open')));
  $$('#menu a').forEach(a => a.addEventListener('click', () => { menu.classList.remove('open'); tg.setAttribute('aria-expanded', 'false'); }));
}

/* 2. Formulärkontroll */
const MSG = SV
  ? { req: 'Fyll i det här fältet.', email: 'Ange en giltig e-postadress.', tel: 'Ange ett giltigt telefonnummer.', consent: 'Du behöver godkänna för att gå vidare.', check: 'Kontrollera de markerade fälten.' }
  : { req: 'Please fill in this field.', email: 'Please enter a valid email address.', tel: 'Please enter a valid phone number.', consent: 'Please confirm to continue.', check: 'Please check the highlighted fields.' };
const rules = {
  req: e => e.value.trim() ? '' : MSG.req,
  email: e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.value.trim()) ? '' : MSG.email,
  tel: e => e.value.replace(/\D/g, '').length >= 7 ? '' : MSG.tel,
  consent: e => e.checked ? '' : MSG.consent
};
$$('form[data-form]').forEach(f => {
  const fields = [...f.querySelectorAll('[data-v]')];
  const check = el => {
    const m = rules[el.dataset.v](el), er = el.closest('.f')?.querySelector('.err');
    if (er) er.textContent = m;
    el.setAttribute('aria-invalid', m ? 'true' : 'false');
    return !m;
  };
  f.addEventListener('focusout', e => { if (e.target.dataset?.v) check(e.target); });
  f.addEventListener('input', e => { if (e.target.getAttribute?.('aria-invalid') === 'true') check(e.target); });
  f.addEventListener('submit', e => {
    e.preventDefault();
    const st = f.querySelector('.st');
    if (f.querySelector('.hp input')?.value) return; // honeypot: botar fyller i dolda fält
    let first = null;
    fields.forEach(el => { if (!check(el) && !first) first = el; });
    if (first) { first.focus(); st.className = 'st bad'; st.textContent = MSG.check; return; }
    st.className = 'st good';
    st.textContent = f.dataset.ok + DEMO_NOTE;
    f.reset();
    fields.forEach(el => el.removeAttribute('aria-invalid'));
  });
});

/* 3. Spelschema (exempeldata, räknas fram från dagens datum) */
const opp = ['Västra BK', 'Ängby FF', 'Nordstan IF', 'Sjöstad SK', 'Kullens IK', 'Berga FK'];
const TEAMS = { // [namn, veckodag, klockslag]
  a: [SV ? 'Herr A' : "Men's first team", 6, 15],
  d: [SV ? 'Dam' : "Women's team", 0, 14],
  p: [SV ? 'P14' : 'Boys U14', 6, 11],
  f: [SV ? 'F12' : 'Girls U12', 0, 11]
};
function firstMatch(k) {
  const d = new Date(); d.setHours(TEAMS[k][2], 0, 0, 0);
  d.setDate(d.getDate() + ((TEAMS[k][1] - d.getDay() + 7) % 7));
  if (d < new Date()) d.setDate(d.getDate() + 7);
  return d;
}
function rows(filter) {
  const r = [];
  Object.keys(TEAMS).forEach((k, x) => {
    if (filter !== 'all' && filter !== k) return;
    const b = firstMatch(k);
    for (let i = 0; i < 5; i++) {
      const d = new Date(b); d.setDate(d.getDate() + 7 * i);
      r.push([d, TEAMS[k][0], i % 2 === 0, opp[(i + x * 2) % 6]]);
    }
  });
  return r.sort((a, b) => a[0] - b[0]).slice(0, filter === 'all' ? 10 : 5);
}
const HOME = SV ? 'Hemma' : 'Home', AWAY = SV ? 'Borta' : 'Away';
function draw(filter) {
  $('#rows').innerHTML = rows(filter).map(r =>
    '<tr><td>' + r[0].toLocaleDateString(LOC, { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + String(r[0].getHours()).padStart(2, '0') + ':00</td>' +
    '<td>' + r[1] + '</td>' +
    '<td>' + (r[2] ? 'Södra IK – ' + r[3] : r[3] + ' – Södra IK') + '</td>' +
    '<td' + (r[2] ? ' class="home"' : '') + '>' + (r[2] ? HOME : AWAY) + '</td></tr>').join('');
}
const tf = $('#tf');
if (tf) {
  tf.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#tf button').forEach(x => x.setAttribute('aria-pressed', x === b));
    draw(b.dataset.f);
  });
  draw('all');
}

/* 4. Nästa hemmamatch i biljetten */
const next = firstMatch('a');
const when = $('#when');
if (when) {
  const days = Math.ceil((next - new Date()) / 864e5);
  const inTxt = SV ? (days <= 1 ? 'i morgon' : 'om ' + days + ' dagar') : (days <= 1 ? 'tomorrow' : 'in ' + days + ' days');
  when.textContent = next.toLocaleDateString(LOC, { weekday: 'long', day: 'numeric', month: 'long' }) + ', 15:00 · ' + inTxt;
}
$$('.y').forEach(e => e.textContent = new Date().getFullYear());

/* 5. Nedräkning till avspark i biljetten (uppdateras varje halvminut) */
const count = $('#count');
if (count && next) {
  const ko = new Date(next); ko.setHours(15, 0, 0, 0);
  const tick = () => {
    const ms = Math.max(0, ko - new Date());
    count.querySelector('[data-u="d"]').textContent = Math.floor(ms / 864e5);
    count.querySelector('[data-u="h"]').textContent = Math.floor(ms / 36e5) % 24;
    count.querySelector('[data-u="m"]').textContent = String(Math.floor(ms / 6e4) % 60).padStart(2, '0');
  };
  tick(); setInterval(tick, 30000);
}

const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 6. Sponsorerna rullar som en LED-skylt vid planen (kopian är dold för skärmläsare) */
const sp = $('.sponsors');
if (sp && !calm) {
  const box = document.createElement('div'); box.className = 'led';
  sp.parentNode.insertBefore(box, sp); box.appendChild(sp);
  [...sp.children].forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); sp.appendChild(c); });
}

/* 7. Innehållet tonar in mjukt när man scrollar dit */
if ('IntersectionObserver' in window && !calm) {
  const els = $$('section.block .head, .teams-list, .tw, .member > *, .join > *');
  const io = new IntersectionObserver((en) => en.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  els.forEach(el => { el.classList.add('rv'); io.observe(el); });
}

/* 8. "Anmäl" i lagtabellen väljer laget i formuläret */
const teamSel = $('#l');
$$('a[data-i]').forEach(a => a.addEventListener('click', () => { if (teamSel) { teamSel.selectedIndex = +a.dataset.i; teamSel.removeAttribute('aria-invalid'); } }));

/* MENYN (2026-12-22): göms när man scrollar nedåt, kommer fram när man scrollar uppåt.
   Göms aldrig när mobilmenyn är öppen eller när man tabbar till den. */
(() => {
  const bar = document.querySelector("header.site");
  if (!bar) return;
  let last = window.scrollY;
  const pad = () => { document.documentElement.style.scrollPaddingTop = (bar.offsetHeight + 12) + "px"; };
  pad(); window.addEventListener("resize", pad);
  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    const open = bar.querySelector('[aria-expanded="true"]');
    if (y > last + 4 && y > bar.offsetHeight + 60 && !open) bar.classList.add("is-hidden");
    else if (y < last - 4 || y < bar.offsetHeight) bar.classList.remove("is-hidden");
    if (Math.abs(y - last) > 4) last = y;
  }, { passive: true });
  bar.addEventListener("focusin", () => bar.classList.remove("is-hidden"));
})();
