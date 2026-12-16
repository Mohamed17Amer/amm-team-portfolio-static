// Local admin (no server): edits live in localStorage as a draft until you
// download data/team-data.js and put it in the repo.
(function () {
  const { photoUrl, photoStyle, esc } = window.AMM;
  const EX = window.AMMExport;
  const $ = (id) => document.getElementById(id);
  const KEY = 'amm_draft';
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const base = window.AMM_DATA || { team: [], projects: [], settings: {} };

  let state = (() => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } })() || clone(base);
  state.team ||= []; state.projects ||= []; state.settings ||= {};
  const byOrder = (a, b) => (a.order ?? 999) - (b.order ?? 999);
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2200);
  }
  function persist(msg) {
    state.team.sort(byOrder); state.projects.sort(byOrder);
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (_) { alert('مساحة المتصفح خلصت (الصور كبيرة). نزّل team-data.js دلوقتي علشان متضيعش التعديلات.'); }
    updateDraftBar(); if (msg) toast(msg);
  }
  function updateDraftBar() { $('draftBar').hidden = !localStorage.getItem(KEY); }

  const lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
  const csv = (s) => String(s || '').split(/[,،]/).map((x) => x.trim()).filter(Boolean);
  const initial = (s) => esc((s || '?').trim().charAt(0));

  function resizeImage(file, max = 480, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(img.src);
        resolve(c.toDataURL('image/jpeg', quality).split(',')[1]);
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  }
  function setAvatar(el, b64, fallback) {
    const url = photoUrl(b64);
    el.style.backgroundImage = url ? `url("${url}")` : '';
    el.textContent = url ? '' : fallback;
  }

  /* ---------- tabs ---------- */
  function showTab(name) {
    document.querySelectorAll('.tab').forEach((s) => (s.hidden = s.id !== name));
    document.querySelectorAll('#tabs a').forEach((a) => a.classList.toggle('on', a.dataset.tab === name));
    if (name === 'export') drawPoster();
  }
  $('tabs').onclick = (e) => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); showTab(a.dataset.tab); };

  /* ---------- lists ---------- */
  const arrOf = (kind) => (kind === 'm' ? state.team : state.projects);
  function rowHtml(item, kind) {
    const img = kind === 'm' ? item.photo : item.image;
    const title = kind === 'm' ? item.name : item.title;
    const sub = kind === 'm' ? [item.role, item.team].filter(Boolean).join(' · ') : (item.tech || []).join(', ');
    return `<div class="row" draggable="true" data-id="${esc(item.id)}" data-kind="${kind}">
      <span class="handle" title="اسحب">⋮⋮</span>
      <div class="av">${img ? `<img src="${photoUrl(img)}" alt="" style="${kind === 'm' ? photoStyle(item) : ''}">` : initial(title)}</div>
      <div class="t"><b>${esc(title)}</b><span>${esc(sub)}</span></div>
      ${item.visible === false ? '<span class="hid">مخفي</span>' : ''}
      <div class="ops">
        <button data-op="toggle">${item.visible === false ? 'إظهار' : 'إخفاء'}</button>
        <button data-op="dup">نسخ</button>
        <button data-op="edit">تعديل</button>
      </div></div>`;
  }
  function renderMembers() {
    const q = $('mSearch').value.trim().toLowerCase();
    const list = q ? state.team.filter((m) => [m.name, m.nameEn, m.role, m.team].join(' ').toLowerCase().includes(q)) : state.team;
    $('mList').innerHTML = list.map((m) => rowHtml(m, 'm')).join('') || '<p class="mut">مفيش أعضاء — ضيف عضو أو استورد team.json من تاب «تصدير».</p>';
    $('mCount').textContent = `(${state.team.length})`;
    $('teamList').innerHTML = [...new Set(state.team.map((m) => m.team).filter(Boolean))].map((t) => `<option value="${esc(t)}">`).join('');
  }
  function renderProjects() {
    $('pList').innerHTML = state.projects.map((p) => rowHtml(p, 'p')).join('') || '<p class="mut">مفيش مشاريع لسه.</p>';
    $('pCount').textContent = `(${state.projects.length})`;
  }
  const renderAll = () => { renderMembers(); renderProjects(); fillSettings(); fillShare(); };
  $('mSearch').oninput = renderMembers;

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.row .ops button'); if (!btn) return;
    const row = btn.closest('.row'); const kind = row.dataset.kind;
    const item = arrOf(kind).find((x) => x.id === row.dataset.id); if (!item) return;
    const op = btn.dataset.op;
    if (op === 'edit') return kind === 'm' ? openMember(item) : openProject(item);
    if (op === 'toggle') { item.visible = item.visible === false; persist('اتحفظ'); }
    if (op === 'dup') {
      const copy = { ...clone(item), id: newId(), order: arrOf(kind).length, visible: false };
      if (kind === 'm') copy.name = `${item.name} (نسخة)`; else copy.title = `${item.title} (نسخة)`;
      arrOf(kind).push(copy); persist('اتعملت نسخة (مخفية)');
    }
    kind === 'm' ? renderMembers() : renderProjects();
  });

  let dragEl = null;
  document.addEventListener('dragstart', (e) => { dragEl = e.target.closest('.row'); dragEl?.classList.add('drag'); });
  document.addEventListener('dragover', (e) => {
    const over = e.target.closest('.row'); if (!dragEl || !over || over === dragEl || over.dataset.kind !== dragEl.dataset.kind) return;
    e.preventDefault(); document.querySelectorAll('.row.over').forEach((r) => r.classList.remove('over')); over.classList.add('over');
  });
  document.addEventListener('drop', (e) => {
    const over = e.target.closest('.row'); if (!dragEl || !over || over === dragEl) return;
    e.preventDefault();
    const kind = dragEl.dataset.kind;
    if (kind === 'm' && $('mSearch').value.trim()) return toast('امسح البحث الأول علشان ترتب');
    const list = over.parentElement;
    const after = [...list.children].indexOf(over) > [...list.children].indexOf(dragEl);
    list.insertBefore(dragEl, after ? over.nextSibling : over);
    [...list.querySelectorAll('.row')].forEach((r, i) => { const it = arrOf(kind).find((x) => x.id === r.dataset.id); if (it) it.order = i; });
    persist('الترتيب اتحفظ');
  });
  document.addEventListener('dragend', () => { dragEl?.classList.remove('drag'); dragEl = null; document.querySelectorAll('.row.over').forEach((r) => r.classList.remove('over')); });

  /* ---------- member editor ---------- */
  const frameEd = window.AMMFrame.attach($('mAvatar'), $('mFrame'));
  let editing = null, mPhoto;
  function openMember(m) {
    editing = m || null; mPhoto = undefined;
    const f = $('mForm'); f.reset();
    const v = m || { visible: true, order: state.team.length };
    for (const k of ['name', 'nameEn', 'role', 'roleEn', 'team', 'order', 'bio', 'bioEn', 'whatsapp', 'phone', 'email']) f[k].value = v[k] ?? '';
    f.skills.value = (v.skills || []).join(', ');
    f.links.value = (v.links || []).join('\n');
    f.tasks.value = (v.tasks || []).join('\n');
    f.visible.checked = v.visible !== false;
    frameEd.set(v.photo, v, initial(v.name));
    $('mTitle').textContent = m ? `تعديل: ${m.name}` : 'عضو جديد';
    $('mDelete').hidden = !m;
    $('mDlg').showModal();
  }
  $('addMember').onclick = () => openMember(null);
  $('mCancel').onclick = () => $('mDlg').close();
  $('mPick').onclick = () => $('mFile').click();
  $('mNoPhoto').onclick = () => { mPhoto = null; frameEd.set(null, null, initial($('mForm').name.value)); };
  $('mFile').onchange = async (e) => { const file = e.target.files[0]; if (!file) return; mPhoto = await resizeImage(file); frameEd.set(mPhoto, null, ''); e.target.value = ''; };
  $('mForm').onsubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    const data = {
      name: f.name.value.trim(), nameEn: f.nameEn.value.trim(), role: f.role.value.trim(), roleEn: f.roleEn.value.trim(),
      team: f.team.value.trim(), order: Number(f.order.value) || 0, bio: f.bio.value.trim(), bioEn: f.bioEn.value.trim(),
      whatsapp: f.whatsapp.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(),
      skills: csv(f.skills.value), links: lines(f.links.value), tasks: lines(f.tasks.value), visible: f.visible.checked,
    };
    if (mPhoto !== undefined) data.photo = mPhoto;
    Object.assign(data, frameEd.get());
    if (editing) Object.assign(editing, data);
    else state.team.push({ id: newId(), photo: null, ...data });
    $('mDlg').close(); persist('اتحفظ ✓'); renderMembers();
  };
  $('mDelete').onclick = () => {
    if (!editing || !confirm(`حذف ${editing.name}؟`)) return;
    state.team = state.team.filter((m) => m !== editing);
    $('mDlg').close(); persist('اتحذف'); renderMembers();
  };

  /* ---------- project editor ---------- */
  let pEditing = null, pPhoto;
  function openProject(p) {
    pEditing = p || null; pPhoto = undefined;
    const f = $('pForm'); f.reset();
    const v = p || { visible: true, order: state.projects.length };
    for (const k of ['title', 'titleEn', 'desc', 'descEn', 'link', 'order']) f[k].value = v[k] ?? '';
    f.tech.value = (v.tech || []).join(', ');
    f.visible.checked = v.visible !== false;
    setAvatar($('pAvatar'), v.image, initial(v.title));
    $('pDelete').hidden = !p;
    $('pDlg').showModal();
  }
  $('addProject').onclick = () => openProject(null);
  $('pCancel').onclick = () => $('pDlg').close();
  $('pPick').onclick = () => $('pFile').click();
  $('pNoPhoto').onclick = () => { pPhoto = null; setAvatar($('pAvatar'), null, initial($('pForm').title.value)); };
  $('pFile').onchange = async (e) => { const file = e.target.files[0]; if (!file) return; pPhoto = await resizeImage(file, 960, 0.8); setAvatar($('pAvatar'), pPhoto, ''); e.target.value = ''; };
  $('pForm').onsubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    const data = {
      title: f.title.value.trim(), titleEn: f.titleEn.value.trim(), desc: f.desc.value.trim(), descEn: f.descEn.value.trim(),
      tech: csv(f.tech.value), link: f.link.value.trim(), order: Number(f.order.value) || 0, visible: f.visible.checked,
    };
    if (pPhoto !== undefined) data.image = pPhoto;
    if (pEditing) Object.assign(pEditing, data); else state.projects.push({ id: newId(), ...data });
    $('pDlg').close(); persist('اتحفظ ✓'); renderProjects();
  };
  $('pDelete').onclick = () => {
    if (!pEditing || !confirm(`حذف ${pEditing.title}؟`)) return;
    state.projects = state.projects.filter((p) => p !== pEditing);
    $('pDlg').close(); persist('اتحذف'); renderProjects();
  };

  /* ---------- settings ---------- */
  function fillSettings() { for (const el of $('sForm').elements) if (el.name) el.value = state.settings[el.name] || ''; }
  $('sForm').onsubmit = (e) => {
    e.preventDefault();
    for (const el of e.target.elements) if (el.name) state.settings[el.name] = el.value.trim();
    persist('الإعدادات اتحفظت ✓');
  };

  /* ---------- data files ---------- */
  const snapshot = () => ({ ...clone(state), exportedAt: new Date().toISOString() });
  function downloadDataJs() {
    const js = '// Portfolio data. Generated by admin.html → "⬇ data/team-data.js".\n' +
      '// Replace this file with the downloaded one to publish your edits.\n' +
      'window.AMM_DATA = ' + JSON.stringify(snapshot()).replace(/<\/script/gi, '<\\/script') + ';\n';
    EX.download('team-data.js', new Blob([js], { type: 'text/javascript' }));
    toast('حط الملف مكان data/team-data.js');
  }
  $('dlData').onclick = downloadDataJs;
  $('dlData2').onclick = downloadDataJs;
  $('dlJson').onclick = () => EX.download('team.json', new Blob([JSON.stringify(snapshot())], { type: 'application/json' }));
  $('imJson').onclick = () => $('imFile').click();
  $('imFile').onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return; e.target.value = '';
    try {
      const d = JSON.parse(await file.text());
      if (!Array.isArray(d.team)) throw new Error('الملف مفيهوش team');
      if (state.team.length && !confirm(`هيستبدل ${state.team.length} عضو بـ ${d.team.length} من الملف. تكمل؟`)) return;
      state = { team: d.team.map((m) => ({ id: m.id || newId(), ...m })), projects: (d.projects && d.projects.length ? d.projects : state.projects).map((p) => ({ id: p.id || newId(), ...p })), settings: d.settings || {} };
      persist(`اتستورد ${state.team.length} عضو ✓`); renderAll();
    } catch (err) { alert('ملف غير صالح: ' + err.message); }
  };
  $('discard').onclick = () => {
    if (!confirm('ترجع للداتا اللي في data/team-data.js وتمسح التعديلات؟')) return;
    localStorage.removeItem(KEY); state = clone(base); state.team ||= []; state.projects ||= []; state.settings ||= {};
    renderAll(); updateDraftBar(); toast('رجعنا للملف');
  };

  /* ---------- poster ---------- */
  const opts = () => ({
    format: $('pfFormat').value, lang: $('pfLang').value, theme: $('pfTheme').value,
    team: $('pfTeam').value, title: $('pfTitle').value.trim(), site: location.protocol.startsWith('http') ? location.host : '',
  });
  function drawPoster() {
    const teams = [...new Set(state.team.map((m) => m.team).filter(Boolean))];
    const cur = $('pfTeam').value;
    $('pfTeam').innerHTML = '<option value="">الكل</option>' + teams.map((t) => `<option ${t === cur ? 'selected' : ''}>${esc(t)}</option>`).join('');
    return EX.drawPoster($('pfCanvas'), state.team, state.settings, opts());
  }
  $('pfDraw').onclick = drawPoster;
  ['pfFormat', 'pfLang', 'pfTheme', 'pfTeam'].forEach((id) => ($(id).onchange = drawPoster));
  $('pfPng').onclick = async () => EX.downloadPng(await drawPoster());
  $('pfPdf').onclick = async () => { try { await EX.downloadPdf(await drawPoster()); } catch (err) { alert(err.message); } };

  /* ---------- share ---------- */
  function fillShare() {
    $('s3').textContent = `<div id="amm-team" data-lang="ar" data-theme="dark"></div>
<script src="amm-portfolio-static/data/team-data.js"></script>
<script src="amm-portfolio-static/assets/helpers.js"></script>
<script src="amm-portfolio-static/embed.js"></script>`;
    $('s2').textContent = `<iframe src="amm-portfolio-static/index.html?embed=1" style="width:100%;height:900px;border:0" title="Our team"></iframe>`;
  }
  document.addEventListener('click', (e) => {
    const pre = e.target.closest('pre'); if (!pre) return;
    navigator.clipboard?.writeText(pre.textContent).then(() => toast('اتنسخ'));
  });

  renderAll(); updateDraftBar(); showTab('members');
})();
