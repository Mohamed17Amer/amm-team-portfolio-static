/*
 * Amer And Mannona Apps — team widget (no Firebase, works from file:// too).
 * Copy the portfolio folder next to your page, then:
 *   <div id="amm-team" data-lang="ar" data-theme="dark" data-team=""></div>
 *   <script src="amm-portfolio-static/data/team-data.js"></script>
 *   <script src="amm-portfolio-static/assets/helpers.js"></script>
 *   <script src="amm-portfolio-static/embed.js"></script>
 * data-lang: ar | en      data-theme: dark | light      data-team: one team only (optional)
 */
(function () {
  var A = window.AMM, D = window.AMM_DATA || { team: [] };
  if (!A) { console.error('[amm-team] load assets/helpers.js before embed.js'); return; }
  var CSS = `
:host{all:initial;display:block;font-family:Cairo,system-ui,sans-serif}
.w{--bg:#0b1412;--card:#13231f;--line:#22372f;--ink:#eef5f2;--mut:#9fb3ac;--g:#3fa384;--gold:#d2ad72;background:var(--bg);color:var(--ink);padding:22px;border-radius:24px}
.w.light{--bg:#f7f4ee;--card:#fff;--line:#e5ddd0;--ink:#1d2a26;--mut:#5d6f69;--g:#2F6F5E;--gold:#B8935A}
h2{margin:0 0 4px;font-size:24px}.sub{color:var(--mut);margin:0 0 18px;font-size:14px}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px}
.c{background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden;transition:transform .3s}
.c:hover{transform:translateY(-4px)}
.p{aspect-ratio:1/1;background:linear-gradient(135deg,#1b3a31,#2a2416);display:grid;place-items:center;font-size:48px;font-weight:900;color:#eef5f2}
.p img{width:100%;height:100%;object-fit:cover;display:block;object-position:var(--x,50%) var(--y,50%);transform:scale(var(--z,1));transform-origin:var(--x,50%) var(--y,50%)}
.i{padding:12px 14px 14px}.i b{display:block;font-size:16px}.r{color:var(--g);font-size:13px;font-weight:700}
.t{font-size:11px;color:var(--gold);font-weight:800}
.s{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}
.s a{width:30px;height:30px;border-radius:9px;border:1px solid var(--line);display:grid;place-items:center;color:var(--mut)}
.s a:hover{color:var(--ink);border-color:var(--g)}
.f{margin-top:16px;text-align:center;font-size:12px;color:var(--mut)}.f b{color:var(--gold)}`;

  function mount(host) {
    var lang = host.dataset.lang || 'ar';
    var pick = function (o, k) { return (lang === 'en' && o[k + 'En']) || o[k] || ''; };
    var team = (D.team || []).filter(function (m) { return m.visible !== false; });
    if (host.dataset.team) team = team.filter(function (m) { return m.team === host.dataset.team; });
    var root = host.attachShadow({ mode: 'open' });
    var cards = team.map(function (m) {
      var src = A.photoUrl(m.photo);
      var soc = (m.whatsapp ? `<a href="${A.waLink(m.whatsapp)}" target="_blank" rel="noopener">${A.icon('whatsapp', 15)}</a>` : '') +
        (m.links || []).map(A.parseLink).filter(Boolean).map(function (l) {
          return `<a href="${A.esc(l.url)}" target="_blank" rel="noopener" title="${A.esc(l.label)}">${A.icon(l.key, 15)}</a>`;
        }).join('');
      return `<div class="c"><div class="p">${src ? `<img src="${src}" alt="${A.esc(m.name)}" loading="lazy" style="${A.photoStyle(m)}">` : A.esc((m.name || '?').charAt(0))}</div>
        <div class="i">${m.team ? `<span class="t">${A.esc(m.team)}</span>` : ''}<b>${A.esc(pick(m, 'name'))}</b><span class="r">${A.esc(pick(m, 'role'))}</span><div class="s">${soc}</div></div></div>`;
    }).join('');
    root.innerHTML = `<style>${CSS}</style><div class="w ${host.dataset.theme === 'light' ? 'light' : ''}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
      <h2>${lang === 'ar' ? 'فريق التطوير' : 'The team'}</h2>
      <p class="sub">${lang === 'ar' ? 'الناس اللي بنوا التطبيق' : 'The people who built this app'}</p>
      <div class="g">${cards || (lang === 'ar' ? 'مفيش أعضاء' : 'No members')}</div>
      <div class="f">Powered by <b>${A.esc((D.settings && D.settings.brandName) || 'Amer And Mannona Apps')}</b></div></div>`;
  }
  function run() { document.querySelectorAll('#amm-team, [data-amm-team]').forEach(mount); }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', run) : run();
})();
