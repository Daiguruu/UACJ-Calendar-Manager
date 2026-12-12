// Shell de la aplicación: rutas hash, tema, directorio y vista de mapa curricular.
const CLAVE_TEMA = "uacj-tema";
const vista = document.querySelector("#vista");
const botonTema = document.querySelector("button[data-tema]");
const enlacesRuta = [...document.querySelectorAll("[data-ruta]")];
const enlaceSaltar = document.querySelector("[data-saltar]");
const metaTema = document.querySelector('meta[name="theme-color"]');

const ROM = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const FAM = {
  mat: ["Matemáticas", "#dc2626", "calculate"],
  fis: ["Física", "#2563eb", "bolt"],
  qui: ["Química", "#ca8a04", "science"],
  comp: ["Computación", "#7c3aed", "code"],
  eco: ["Económico-administrativas", "#16a34a", "payments"],
  hum: ["Competencias", "#0d9488", "groups"],
  ing: ["Inglés", "#ea580c", "translate"],
  prac: ["Práctica y titulación", "#475569", "work"],
  soc: ["Sociales y derecho", "#b45309", "gavel"],
  sal: ["Salud", "#e11d48", "health_and_safety"],
  dis: ["Diseño y arte", "#db2777", "palette"],
  gen: ["Otras", "#64748b", "menu_book"],
};
const semNom = (s) => (s >= 13 ? "Opt." : ROM[s] || s);

let config = {};
let catalogo = null;
let errorCatalogo = false;
let consulta = "";
let areaActiva = "Todas";

// Estado de la vista del mapa curricular
let D = [];
let TOT = 0;
let KEY = "";
let LV = [];
let by = {};
let cons = {};
let S = { st: {}, g: {}, cnt: true, f: "all", q: "", pin: null, hv: null, fam: null };
let mapaEnVista = false;

function escaparHtml(texto) {
  return String(texto).replace(/[&<>"']/g, (caracter) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[caracter]));
}

function normalizar(texto) {
  return String(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function totalMaterias(programa) {
  return programa.niveles.reduce((total, nivel) => total + nivel.materias.length, 0);
}

function textoMaterias(cantidad) {
  return `${cantidad} ${cantidad === 1 ? "materia" : "materias"}`;
}

function textoNiveles(cantidad) {
  return `${cantidad} ${cantidad === 1 ? "nivel" : "niveles"}`;
}

function programaDeRuta(ruta) {
  if (!/^\/mapa\/[^/]+$/.test(ruta)) return null;
  let id = ruta.slice("/mapa/".length);
  try {
    id = decodeURIComponent(id);
  } catch {
    // Si el id viene mal codificado, se trata como inexistente.
  }
  return catalogo?.programas.find((item) => item.id === id) ?? null;
}

function areasDelCatalogo() {
  return catalogo ? [...new Set(catalogo.programas.map((programa) => programa.area))] : [];
}

function programasFiltrados() {
  if (!catalogo) return [];
  const busqueda = normalizar(consulta);
  return catalogo.programas.filter((programa) => {
    if (areaActiva !== "Todas" && programa.area !== areaActiva) return false;
    if (!busqueda) return true;
    return normalizar(`${programa.nombre} ${programa.area} ${programa.instituto}`).includes(busqueda);
  });
}

function textoCuenta(cantidad) {
  if (!catalogo) return "";
  const total = catalogo.programas.length;
  if (cantidad === total) return `${cantidad} ${cantidad === 1 ? "programa" : "programas"}`;
  return `${cantidad} de ${total} programas`;
}

function estadoVacio() {
  const busqueda = consulta.trim();
  const mensaje = busqueda
    ? `No encontramos programas que coincidan con “${escaparHtml(busqueda)}”.`
    : "No hay programas con estos filtros.";
  return `
    <div class="vacio">
      <p class="vacio__titulo">Sin resultados</p>
      <p>${mensaje}</p>
      <p>Prueba con otro nombre o quita los filtros.</p>
      <button class="boton boton--fantasma" type="button" data-limpiar>Limpiar búsqueda y filtros</button>
    </div>
  `;
}

function tarjetaPrograma(programa) {
  const total = totalMaterias(programa);
  return `
    <a class="tarjeta" href="#/mapa/${encodeURIComponent(programa.id)}" data-instituto="${escaparHtml(programa.instituto)}">
      <span class="tarjeta__cabecera">
        <span class="tarjeta__etiqueta">${escaparHtml(programa.instituto)}</span>
        <span class="tarjeta__area">${escaparHtml(programa.area)}</span>
      </span>
      <span class="tarjeta__nombre">${escaparHtml(programa.nombre)}</span>
      <span class="tarjeta__pie">
        <span>${total} ${total === 1 ? "materia" : "materias"}</span>
        <span class="tarjeta__accion">Ver mapa</span>
      </span>
    </a>
  `;
}

function seccionDirectorio(conTitulo = true) {
  if (errorCatalogo) {
    return `
      <div class="aviso" role="alert">
        <strong>No se pudo cargar el directorio.</strong>
        <p>Revisa tu conexión y que el sitio se esté sirviendo con un servidor local, no abriendo <code>index.html</code> directamente.</p>
        <button class="boton boton--fantasma" type="button" data-reintentar>Reintentar</button>
      </div>
    `;
  }

  if (!catalogo) return '<p class="cargando">Cargando el catálogo…</p>';

  const areas = areasDelCatalogo();
  if (areaActiva !== "Todas" && !areas.includes(areaActiva)) areaActiva = "Todas";
  const filtrados = programasFiltrados();
  const chips = ["Todas", ...areas].map((area) => `
    <button class="filtro" type="button" data-area="${escaparHtml(area)}" aria-pressed="${area === areaActiva}">
      ${escaparHtml(area)}
    </button>
  `).join("");
  const encabezado = conTitulo
    ? `<div class="directorio__encabezado">
         <h2>Directorio de programas</h2>
         <p class="directorio__intro">Busca por nombre, área o instituto, o filtra por área del conocimiento.</p>
       </div>`
    : "";

  return `
    ${encabezado}
    <div class="buscador" role="search">
      <label class="campo__etiqueta" for="buscar-programa">Buscar programa</label>
      <div class="campo">
        <svg class="campo__icono" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7"></circle>
          <path d="m20 20-3.5-3.5"></path>
        </svg>
        <input id="buscar-programa" type="search" name="buscar" placeholder="Nombre, área o instituto" autocomplete="off" value="${escaparHtml(consulta)}" data-buscar>
      </div>
    </div>
    <div class="filtros">
      <p class="filtros__etiqueta" id="filtros-etiqueta">Área del conocimiento</p>
      <div class="filtros__lista" role="group" aria-labelledby="filtros-etiqueta">
        ${chips}
      </div>
    </div>
    <p class="directorio__cuenta" data-cuenta aria-live="polite">${textoCuenta(filtrados.length)}</p>
    <div class="rejilla" data-lista>${filtrados.map(tarjetaPrograma).join("") || estadoVacio()}</div>
  `;
}

function actualizarDirectorio() {
  if (!catalogo) return;
  const lista = vista.querySelector("[data-lista]");
  const cuenta = vista.querySelector("[data-cuenta]");
  if (!lista || !cuenta) return;

  const filtrados = programasFiltrados();
  lista.innerHTML = filtrados.map(tarjetaPrograma).join("") || estadoVacio();
  cuenta.textContent = textoCuenta(filtrados.length);

  for (const boton of vista.querySelectorAll("[data-area]")) {
    boton.setAttribute("aria-pressed", String(boton.dataset.area === areaActiva));
  }
}

function limpiarFiltros() {
  consulta = "";
  areaActiva = "Todas";
  const entrada = vista.querySelector("[data-buscar]");
  if (entrada) entrada.value = "";
  actualizarDirectorio();
  entrada?.focus();
}

function vistaInicio() {
  const accionHorario = config.horario === true
    ? '<a class="boton boton--fantasma" href="#/horario">Ver horarios</a>'
    : "";
  const resumen = catalogo?.resumen;
  const cifras = resumen
    ? `<dl class="portada__cifras" aria-label="Resumen del catálogo">
         <div><dt>licenciaturas</dt><dd>${resumen.programas}</dd></div>
         <div><dt>áreas del conocimiento</dt><dd>${resumen.areas}</dd></div>
         <div><dt>materias</dt><dd>${resumen.materias.toLocaleString("es-MX")}</dd></div>
       </dl>`
    : "";

  return `
    <section class="portada">
      <div class="contenedor portada__interior">
        <div class="portada__texto">
          <p class="portada__razon">Universidad Autónoma de Ciudad Juárez</p>
          <h1>Mapas curriculares de las licenciaturas</h1>
          <p class="entrada">
            Cada programa se organiza en niveles y materias. Consulta tus créditos,
            prerrequisitos, calificaciones y avance desde la retícula del mapa.
          </p>
          <div class="acciones">
            <a class="boton" href="#/mapas">Explorar los programas</a>
            ${accionHorario}
          </div>
        </div>

        <div class="portada__panel">
          <img class="portada__mosaico" src="assets/marca/mosaico.svg" alt="" width="600" height="600">
          <div class="portada__escudo">
            <img src="assets/marca/escudo.webp" alt="" width="240" height="240">
          </div>
          ${cifras}
        </div>
      </div>
    </section>

    <section class="seccion seccion--directorio">
      <div class="contenedor">
        ${seccionDirectorio()}
      </div>
    </section>
  `;
}

function vistaProgramas() {
  return `
    <section class="seccion seccion--directorio">
      <div class="contenedor">
        <header class="pagina__cabecera">
          <h1>Programas</h1>
          <p class="entrada">
            Las licenciaturas de la UACJ, con su mapa curricular interactivo.
            Busca por nombre, área o instituto, o filtra por área del conocimiento.
          </p>
        </header>
        ${seccionDirectorio(false)}
      </div>
    </section>
  `;
}

// --- Lógica de la vista del mapa curricular ---
function fam(c) {
  const m = by[c];
  if (m?.fam && FAM[m.fam]) return m.fam;
  const t = normalizar(m?.n || "");
  const es = (re) => re.test(t);
  if (es(/\bingles\b|idioma/)) return "ing";
  if (es(/competencias|desarrollo humano|ciudadania/)) return "hum";
  if (es(/servicio social|practicas|titulacion|residencia|estancia/)) return "prac";
  if (es(/calculo|algebra|probabilidad|estadistic|ecuaciones|analisis numerico|matematic|geometria|trigonometr|sistemas lineales|electromagnetic/)) return "mat";
  if (es(/fisica|mecanica|termodinamica/)) return "fis";
  if (es(/quimica/)) return "qui";
  if (es(/program|computa|sistemas|software|redes|datos|algoritm|informatica|digital|cibern|electronic|circuitos|tecnolog/)) return "comp";
  if (es(/contabilidad|costos|econom|empresarial|finanzas|administra|mercadotecnia|negocios/)) return "eco";
  if (es(/derecho|legal|juridic|sociolog|politic|historia|filosof|psicolog|antropolog|comunicacion/)) return "soc";
  if (es(/anatomia|fisiologia|salud|clinic|medic|enfermeria|nutricion|farmaco|patologia|odontolog|biolog/)) return "sal";
  if (es(/diseno|arte|arquitect|dibujo|taller|expresion/)) return "dis";
  return "gen";
}

function prepararDatosMapa(programa) {
  KEY = `mapa_uacj_${programa.id}_v1`;
  D = [];
  LV = [];

  const niveles = programa.niveles || [];
  const items = [];
  niveles.forEach((nivel, idx) => {
    const esOpt = /optativ/i.test(nivel.nombre || "");
    (nivel.materias || []).forEach((m, j) => {
      const clave = String(m.clave || m.codigo || `${String(programa.id).slice(0, 3).toUpperCase()}-${idx + 1}${String(j + 1).padStart(2, "0")}`);
      items.push({
        clave,
        nombre: String(m.nombre || clave),
        cr: Number(m.creditos ?? m.cr ?? 8) || 8,
        sem: Number(m.semestre ?? m.sem ?? 0) || 0,
        req: (Array.isArray(m.prerrequisitos) ? m.prerrequisitos : Array.isArray(m.req) ? m.req : []).map(String),
        min: Number(m.minCreditos ?? m.min ?? 0) || 0,
        fam: m.familia || null,
        idx,
        opt: esOpt || m.tipo === "optativa",
      });
    });
  });

  // Semestres: se respetan los del catálogo; si faltan, se reparten DENTRO de cada nivel
  // (3 semestres por nivel) para que cada materia quede en la sección de su propio nivel.
  const regulares = items.filter((i) => !i.opt);
  const conSem = regulares.length > 0 && regulares.every((i) => i.sem > 0);
  const nivelesReg = [...new Set(regulares.map((i) => i.idx))];
  nivelesReg.forEach((nv, p) => {
    const lista = regulares.filter((i) => i.idx === nv);
    lista.forEach((it, j) => {
      if (!conSem) it.sem = Math.min(12, p * 3 + 1 + Math.min(2, Math.floor((j * 3) / lista.length)));
    });
  });
  items.forEach((it) => {
    it.sem = it.opt ? 13 : Math.min(12, Math.max(1, it.sem));
    const fila = [it.clave, it.nombre, it.cr, it.sem, it.req, it.min];
    fila.fam = it.fam;
    D.push(fila);
  });

  niveles.forEach((nivel, idx) => {
    const sems = items.filter((i) => i.idx === idx).map((i) => i.sem);
    if (sems.length) LV.push([nivel.nombre || `Nivel ${idx + 1}`, Math.min(...sems), Math.max(...sems)]);
  });

  TOT = Number(programa.creditosTotales ?? programa.totalCreditos)
    || D.filter((d) => d[3] < 13).reduce((a, d) => a + d[2], 0)
    || 1;

  by = Object.fromEntries(D.map((d) => [d[0], { c: d[0], n: d[1], cr: d[2], s: d[3], req: d[4], min: d[5], fam: d.fam }]));
  cons = {};
  D.forEach((d) => d[4].forEach((r) => {
    cons[r] = cons[r] || [];
    cons[r].push(d[0]);
  }));

  S = { st: {}, g: {}, cnt: true, f: "all", q: "", pin: null, hv: null, fam: null };
  try {
    const x = JSON.parse(localStorage.getItem(KEY) || "null");
    if (x) S = Object.assign(S, { st: x.st || {}, g: x.g || {}, cnt: x.cnt !== false });
  } catch {
    // Ignorar errores de storage
  }
}

function saveMapa() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ st: S.st, g: S.g, cnt: S.cnt }));
  } catch {
    // Ignorar errores de storage
  }
}

const stt = (c) => S.st[c] || "pending";
const earned = () => D.reduce((a, d) => a + (stt(d[0]) === "approved" ? d[2] : 0), 0);

function statusMat(c) {
  const s = stt(c);
  if (s !== "pending") return s;
  const m = by[c];
  if (!m) return "available";
  const e = earned() + (S.cnt ? D.reduce((a, d) => a + (stt(d[0]) === "enrolled" ? d[2] : 0), 0) : 0);
  return m.req.every((r) => stt(r) === "approved" || (S.cnt && stt(r) === "enrolled")) && e >= m.min
    ? "available"
    : "blocked";
}

function whyMat(c) {
  const m = by[c];
  if (!m) return "";
  const f = m.req.filter((r) => stt(r) !== "approved" && !(S.cnt && stt(r) === "enrolled"));
  const t = [];
  if (f.length) t.push(`Falta: ${f.join(", ")}`);
  if (earned() < m.min) t.push(`Mín. ${m.min} cr.`);
  return t.length ? t.join(" · ") : (m.req.length ? `Req: ${m.req.join(", ")}` : "Sin prerrequisitos");
}

function cardMapa(c) {
  const m = by[c];
  const g = S.g[c];
  const t = stt(c);
  const fKey = fam(c);
  const fColor = FAM[fKey][1];
  const fIcon = FAM[fKey][2];
  const o = (v, l) => `<option value="${v}"${t === v ? " selected" : ""}>${l}</option>`;

  return `
    <article class="c ${statusMat(c)}" id="k${escaparHtml(c)}" data-c="${escaparHtml(c)}" style="--fc:${fColor}">
      <div class="face">
        <div class="t">
          <span class="tc"><span class="ic">${fIcon}</span>${escaparHtml(c)}</span>
          <span class="pill">${m.cr} cr</span>
        </div>
        <h3>${escaparHtml(m.n)}</h3>
      </div>
      <div class="more">
        <div class="rq">${escaparHtml(whyMat(c))}</div>
        <div class="row">
          <select data-st="${escaparHtml(c)}">${o("pending", "Pendiente")}${o("enrolled", "Cursando")}${o("approved", "Aprobada")}</select>
          <input type="number" step="0.1" min="0" max="10" placeholder="0 - 10" data-g="${escaparHtml(c)}" value="${g == null ? "" : Number(g).toFixed(1)}">
        </div>
      </div>
    </article>
  `;
}

function statsMapa() {
  const ap = D.filter((d) => stt(d[0]) === "approved");
  const en = D.filter((d) => stt(d[0]) === "enrolled");
  const gr = ap.filter((d) => S.g[d[0]] != null);
  const f = (v) => v.toFixed(2);

  const kavg = vista.querySelector("#kavg");
  const kw = vista.querySelector("#kw");
  const kpct = vista.querySelector("#kpct");
  const kcr = vista.querySelector("#kcr");
  const kbar = vista.querySelector("#kbar");
  const hbar = vista.querySelector("#hbar");
  const kap = vista.querySelector("#kap");
  const ken = vista.querySelector("#ken");
  const kav = vista.querySelector("#kav");
  if (!kavg) return;

  kavg.textContent = gr.length ? f(gr.reduce((a, d) => a + S.g[d[0]], 0) / gr.length) : "—";
  const w = gr.reduce((a, d) => a + d[2], 0);
  kw.textContent = `Ponderado: ${w ? f(gr.reduce((a, d) => a + S.g[d[0]] * d[2], 0) / w) : "—"}`;

  const e = earned();
  const pe = en.reduce((a, d) => a + d[2], 0);
  const p = Math.min(100, (e / TOT) * 100);
  kpct.textContent = `${Math.round(p)}%`;
  kcr.textContent = `${e} / ${TOT} cr.${pe ? ` (+${pe} cursando)` : ""}`;
  kbar.style.width = `${p}%`;
  hbar.style.width = `${p}%`;
  kap.textContent = String(ap.length);
  ken.textContent = String(en.length);
  kav.textContent = String(D.filter((d) => statusMat(d[0]) === "available").length);
}

function gradesMapa() {
  const gpan = vista.querySelector("#gpan");
  if (!gpan) return;
  const L = D.filter((d) => stt(d[0]) === "approved");
  gpan.innerHTML = `<h4>Materias aprobadas (${L.length})</h4>` + (
    L.length
      ? L.map((d) => `<label class="gi"><span>${escaparHtml(d[1])} <small>Sem. ${escaparHtml(semNom(d[3]))}</small></span><input type="number" step="0.1" min="0" max="10" placeholder="0 - 10" data-gp="${escaparHtml(d[0])}" value="${S.g[d[0]] == null ? "" : Number(S.g[d[0]]).toFixed(1)}"></label>`).join("")
      : '<div class="gi">Aún no hay materias aprobadas.</div>'
  );
}

function filtMapa() {
  const q = S.q.toLowerCase();
  vista.querySelectorAll(".c").forEach((el) => {
    const m = by[el.dataset.c];
    const matchSt = el.className.match(/approved|enrolled|available|blocked/);
    const s = matchSt ? matchSt[0] : "blocked";
    el.style.display = ((S.f === "all" || S.f === s) && (!S.fam || fam(el.dataset.c) === S.fam) && (!q || (m.n + m.c).toLowerCase().includes(q)))
      ? ""
      : "none";
  });
  wiresMapa(S.hv || S.pin);
}

function wiresMapa(p) {
  const sv = vista.querySelector("#wires");
  const wrap = vista.querySelector("#wrap");
  if (!sv || !wrap) return;
  sv.innerHTML = "";
  if (!p || !by[p]) return;

  const W = wrap.getBoundingClientRect();
  sv.setAttribute("width", String(W.width));
  sv.setAttribute("height", String(W.height));

  const R = (c) => {
    const k = vista.querySelector(`[data-c="${CSS.escape(c)}"]`);
    if (!k || k.style.display === "none") return null;
    const r = k.firstElementChild.getBoundingClientRect();
    return { l: r.left - W.left, r: r.right - W.left, y: r.top - W.top + r.height / 2 };
  };

  let h = "";
  const seen = {};
  const link = (a, b) => {
    const A = R(a);
    const B = R(b);
    if (!A || !B) return;
    const col = FAM[fam(a)][1];
    const sx = A.r + 6;
    const mx = B.l - 6;
    const dy = Math.abs(B.y - A.y);
    const L = Math.max(1, (mx - A.r) + dy + (B.l - mx));
    const P = [[A.r, A.y], [mx, A.y], [mx, B.y], [B.l, B.y]].filter((q, i, z) => !i || q[0] !== z[i - 1][0] || q[1] !== z[i - 1][1]);
    h += `<path class="w" stroke="${col}" style="stroke-dasharray:${L};stroke-dashoffset:${L}" d="M${P.map((q) => q.join(" ")).join("L")}"/>`;
    [[sx, A.y, sx - A.r], [mx, A.y, mx - A.r], [mx, B.y, mx - A.r + dy]].forEach((n) => {
      const k = `${n[0]}_${n[1]}${col}`;
      if (seen[k]) return;
      seen[k] = 1;
      h += `<rect class="nd" fill="${col}" stroke="#fff" stroke-width="1.5" x="${n[0] - 4.5}" y="${n[1] - 4.5}" width="9" height="9" rx="2" style="animation-delay:${((n[2] / L) * 0.5).toFixed(2)}s"/>`;
    });
    h += `<path class="nd" fill="${col}" d="M${B.l} ${B.y}l-8 -5v10z" style="animation-delay:0.5s"/>`;
  };

  (by[p].req || []).forEach((r) => link(r, p));
  (cons[p] || []).forEach((q) => link(p, q));
  sv.innerHTML = h;
}

function viewMapa() {
  const p = S.hv || S.pin;
  const els = vista.querySelectorAll(".c");
  els.forEach((el) => {
    el.classList.remove("dim", "pre", "con", "me");
    el.classList.toggle("pinned", el.dataset.c === S.pin);
  });
  if (p && by[p]) {
    const pre = new Set(by[p].req || []);
    const co = new Set(cons[p] || []);
    els.forEach((el) => {
      const c = el.dataset.c;
      el.classList.add(c === p ? "me" : pre.has(c) ? "pre" : co.has(c) ? "con" : "dim");
    });
  }
  wiresMapa(p);
}

function famsUI() {
  const famsEl = vista.querySelector("#fams");
  if (!famsEl) return;
  famsEl.innerHTML = Object.entries(FAM)
    .filter(([k]) => D.some((d) => fam(d[0]) === k))
    .map(([k, v]) => `<button type="button" class="fam${S.fam === k ? " on" : ""}" data-fam="${k}" style="--fc:${v[1]}"><span class="ic">${v[2]}</span>${escaparHtml(v[0])}</button>`)
    .join("");
}

function renderMapa() {
  const lvEl = vista.querySelector("#lv");
  if (!lvEl) return;

  lvEl.innerHTML = LV.map(([nm, a, b], idx) => {
    const cr = D.filter((d) => d[3] >= a && d[3] <= b).reduce((x, d) => x + d[2], 0);
    const sems = [];
    for (let s = a; s <= b; s += 1) {
      const L = D.filter((d) => d[3] === s);
      if (!L.length) continue;
      const semLabel = semNom(s);
      sems.push(`
        <div class="sem">
          <div class="sh">
            <div><b>${s >= 13 ? "Optativas" : `Semestre ${escaparHtml(semLabel)}`}</b><small>${L.length} materias · ${L.reduce((x, d) => x + d[2], 0)} cr.</small></div>
            <button type="button" data-sem="${s}">${L.every((d) => stt(d[0]) === "approved") ? "✗ Quitar" : "✓ Listo"}</button>
          </div>
          <div class="sem-mats">
            ${L.map((d) => cardMapa(d[0])).join("")}
          </div>
        </div>
      `);
    }
    const lvlCls = `l${Math.min(3, (idx % 3) + 1)}`;
    const rangoSem = a >= 13 ? "Libre elección" : a === b ? `Semestre ${ROM[a] || a}` : `Semestres ${ROM[a] || a} – ${ROM[b] || b}`;
    return `
      <section class="lvl ${lvlCls}">
        <h2><span>${escaparHtml(nm)}</span><span>${escaparHtml(rangoSem)} · ${cr} Cr.</span></h2>
        <div class="sems">${sems.join("")}</div>
      </section>
    `;
  }).join("");

  statsMapa();
  gradesMapa();
  filtMapa();
  viewMapa();
}

function vistaMapa(programa) {
  if (!programa) {
    return `
      <section class="contenedor seccion">
        <h1>No encontramos ese programa</h1>
        <p class="entrada">El programa que buscas no está en el catálogo o cambió de lugar.</p>
        <a class="boton" href="#/mapas">Volver a programas</a>
      </section>
    `;
  }

  prepararDatosMapa(programa);
  const total = D.length;

  return `
    <section class="seccion seccion--mapa" data-instituto="${escaparHtml(programa.instituto)}">
      <div class="contenedor">
        <nav class="migas" aria-label="Ruta de navegación">
          <a href="#/mapas">Programas</a>
          <span aria-hidden="true">/</span>
          <span>${escaparHtml(programa.instituto)}</span>
        </nav>

        <header class="mapa__cabecera">
          <div>
            <p class="mapa__sello">
              <span class="mapa__instituto">${escaparHtml(programa.instituto)}</span>
              <span>${escaparHtml(programa.area)}</span>
            </p>
            <h1>${escaparHtml(programa.nombre)}</h1>
            <p class="mapa__meta">
              <span>${textoNiveles(LV.length)}</span>
              <span>${textoMaterias(total)}</span>
            </p>
          </div>
          <a class="boton boton--fantasma" href="#/mapas">Volver a programas</a>
        </header>

        <div class="mc-barra-controles">
          <div class="ctl">
            <div class="gd" id="gd">
              <button type="button" id="gbtn">Calificaciones ▾</button>
              <div class="gpan" id="gpan"></div>
            </div>
            <label><input type="checkbox" id="cnt" ${S.cnt ? "checked" : ""}> Contar “Cursando”</label>
            <button type="button" id="rst">Reiniciar</button>
          </div>
        </div>

        <section class="stats" id="stats">
          <div class="hd2" tabindex="0" id="hd2">📊 Resumen del avance ▾<i><b id="hbar"></b></i></div>
          <div class="dd">
            <div class="kpi"><small>Promedio general</small><b id="kavg">—</b> <span id="kw">Ponderado: —</span></div>
            <div class="kpi"><small>Créditos</small><b id="kpct">0%</b> <span id="kcr"></span><div class="bar"><i id="kbar"></i></div></div>
            <div class="kpi"><small>Materias</small><b id="kap">0</b> <span>aprobadas · <span id="ken">0</span> cursando · <span id="kav">0</span> disponibles</span></div>
          </div>
        </section>

        <div class="tools">
          <input id="q" placeholder="Buscar materia o clave…">
          <button type="button" data-f="all" class="on">Todas</button>
          <button type="button" data-f="available">Disponibles</button>
          <button type="button" data-f="approved">Aprobadas</button>
          <button type="button" data-f="enrolled">Cursando</button>
          <button type="button" data-f="blocked">Bloqueadas</button>
        </div>

        <div class="fams" id="fams"></div>

        <div class="map">
          <div class="wrap" id="wrap">
            <div class="lvls" id="lv"></div>
            <svg class="wires" id="wires"></svg>
          </div>
        </div>
      </div>
    </section>
  `;
}

function vistaHorario() {
  return `
    <section class="contenedor seccion">
      <h1>Armador de horario</h1>
      <p class="entrada">
        La selección de grupos, la revisión de choques y el calendario semanal
        se integrarán en la siguiente etapa.
      </p>
      <div class="aviso">
        <strong>Sección en preparación.</strong>
        <p>La bandera de configuración del sitio ya controla la visibilidad de esta sección.</p>
      </div>
      <a class="boton boton--fantasma" href="#/">Volver al inicio</a>
    </section>
  `;
}

function vistaHorarioNoDisponible() {
  return `
    <section class="contenedor seccion">
      <h1>Horario no disponible</h1>
      <p class="entrada">Esta sección no está habilitada en esta versión del sitio.</p>
      <a class="boton boton--fantasma" href="#/">Volver al inicio</a>
    </section>
  `;
}

function vistaNoEncontrada() {
  return `
    <section class="contenedor seccion">
      <h1>No encontramos esa página</h1>
      <p class="entrada">La dirección que abriste no existe o cambió de lugar.</p>
      <a class="boton" href="#/">Ir al inicio</a>
    </section>
  `;
}

function rutaActual() {
  const hash = location.hash.slice(1);
  if (!hash || !hash.startsWith("/")) return "/";
  return hash.length > 1 ? hash.replace(/\/+$/, "") : "/";
}

function resolverRuta(ruta) {
  if (ruta === "/") {
    return { titulo: "Inicio", html: vistaInicio() };
  }

  if (ruta === "/mapas") {
    return { titulo: "Programas", html: vistaProgramas() };
  }

  if (/^\/mapa\/[^/]+$/.test(ruta)) {
    const programa = programaDeRuta(ruta);
    return {
      titulo: programa ? programa.nombre : "Programa no encontrado",
      html: vistaMapa(programa),
      esMapa: Boolean(programa),
    };
  }

  if (ruta === "/horario") {
    if (config.horario === true) {
      return { titulo: "Horario", html: vistaHorario() };
    }
    return { titulo: "Horario no disponible", html: vistaHorarioNoDisponible() };
  }

  return { titulo: "Página no encontrada", html: vistaNoEncontrada() };
}

function marcarNavegacion(ruta) {
  for (const enlace of enlacesRuta) {
    const objetivo = enlace.dataset.ruta;
    const activo = objetivo === "/"
      ? ruta === "/"
      : ruta === objetivo
        || ruta.startsWith(`${objetivo}/`)
        || (objetivo === "/mapas" && ruta.startsWith("/mapa/"));

    if (activo) {
      enlace.setAttribute("aria-current", "page");
    } else {
      enlace.removeAttribute("aria-current");
    }
  }
}

function navegar() {
  mapaEnVista = false;
  const ruta = rutaActual();
  const destino = resolverRuta(ruta);

  document.title = ruta === "/"
    ? "Mapas curriculares · UACJ"
    : `${destino.titulo} · UACJ`;

  vista.innerHTML = destino.html;
  if (destino.esMapa) {
    mapaEnVista = true;
    renderMapa();
    famsUI();
  }

  marcarNavegacion(ruta);
  vista.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "auto" });
}

async function leerConfig() {
  try {
    const respuesta = await fetch("config.json", { cache: "no-store" });
    if (!respuesta.ok) return {};
    const datos = await respuesta.json();
    return datos && typeof datos === "object" ? datos : {};
  } catch {
    return {};
  }
}

async function leerCatalogo() {
  try {
    const respuesta = await fetch("datos/catalogo.json", { cache: "no-cache" });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const datos = await respuesta.json();
    if (!datos || !Array.isArray(datos.programas)) throw new Error("Formato inesperado");
    catalogo = datos;
    errorCatalogo = false;
  } catch {
    catalogo = null;
    errorCatalogo = true;
  }
}

function actualizarBotonTema() {
  const oscuro = document.documentElement.dataset.tema === "oscuro";
  botonTema.setAttribute("aria-pressed", String(oscuro));
  botonTema.setAttribute("aria-label", oscuro ? "Cambiar a tema claro" : "Cambiar a tema oscuro");
  if (metaTema) metaTema.content = oscuro ? "#131416" : "#FFFFFF";
}

botonTema.addEventListener("click", () => {
  const nuevo = document.documentElement.dataset.tema === "oscuro" ? "claro" : "oscuro";
  document.documentElement.dataset.tema = nuevo;
  localStorage.setItem(CLAVE_TEMA, nuevo);
  actualizarBotonTema();
  if (mapaEnVista) wiresMapa(S.hv || S.pin);
});

if (!localStorage.getItem(CLAVE_TEMA)) {
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (evento) => {
    if (localStorage.getItem(CLAVE_TEMA)) return;
    document.documentElement.dataset.tema = evento.matches ? "oscuro" : "claro";
    actualizarBotonTema();
  });
}

enlaceSaltar.addEventListener("click", (evento) => {
  evento.preventDefault();
  vista.focus();
});

vista.addEventListener("mouseover", (evento) => {
  if (!mapaEnVista) return;
  const c = evento.target.closest(".c");
  const k = c ? c.dataset.c : null;
  if (k !== S.hv) {
    S.hv = k;
    viewMapa();
  }
});

vista.addEventListener("input", (evento) => {
  const t = evento.target;
  if (t.matches("[data-buscar]")) {
    consulta = t.value;
    actualizarDirectorio();
    return;
  }

  if (!mapaEnVista) return;

  if (t.dataset.gp) {
    const v = parseFloat(t.value);
    const c = t.dataset.gp;
    if (Number.isNaN(v)) delete S.g[c];
    else S.g[c] = Math.min(10, Math.max(0, v));
    const ci = vista.querySelector(`[data-g="${CSS.escape(c)}"]`);
    if (ci) ci.value = Number.isNaN(v) ? "" : String(S.g[c]);
    saveMapa();
    statsMapa();
  } else if (t.id === "q") {
    S.q = t.value;
    filtMapa();
  }
});

vista.addEventListener("change", (evento) => {
  if (!mapaEnVista) return;
  const t = evento.target;
  if (t.dataset.st) {
    S.st[t.dataset.st] = t.value;
    if (t.value === "pending") delete S.st[t.dataset.st];
    saveMapa();
    renderMapa();
  } else if (t.dataset.g) {
    const v = parseFloat(t.value);
    const c = t.dataset.g;
    if (Number.isNaN(v)) delete S.g[c];
    else {
      S.g[c] = Math.min(10, Math.max(0, v));
      S.st[c] = "approved";
    }
    saveMapa();
    renderMapa();
  } else if (t.id === "cnt") {
    S.cnt = t.checked;
    saveMapa();
    renderMapa();
  }
});

vista.addEventListener("click", async (evento) => {
  const t = evento.target;

  const filtro = t.closest("[data-area]");
  if (filtro) {
    areaActiva = filtro.dataset.area;
    actualizarDirectorio();
    return;
  }

  if (t.closest("[data-limpiar]")) {
    limpiarFiltros();
    return;
  }

  if (t.closest("[data-reintentar]")) {
    await leerCatalogo();
    navegar();
    return;
  }

  if (!mapaEnVista) return;

  const gd = vista.querySelector("#gd");
  if (gd && !t.closest("#gd")) gd.classList.remove("open");
  if (t.id === "gbtn" && gd) {
    gd.classList.toggle("open");
    return;
  }
  if (t.closest("#hd2")) {
    vista.querySelector("#stats")?.classList.toggle("open");
    return;
  }
  if (t.dataset.sem) {
    const s = Number(t.dataset.sem);
    const L = D.filter((d) => d[3] === s);
    const all = L.every((d) => stt(d[0]) === "approved");
    L.forEach((d) => (all ? delete S.st[d[0]] : (S.st[d[0]] = "approved")));
    saveMapa();
    renderMapa();
    return;
  }
  const fb = t.closest("[data-fam]");
  if (fb) {
    S.fam = S.fam === fb.dataset.fam ? null : fb.dataset.fam;
    famsUI();
    filtMapa();
    return;
  }
  if (t.dataset.f) {
    S.f = t.dataset.f;
    vista.querySelectorAll("[data-f]").forEach((b) => b.classList.toggle("on", b === t));
    filtMapa();
    return;
  }
  if (t.id === "rst") {
    if (t.dataset.arm) {
      S.st = {};
      S.g = {};
      S.pin = null;
      saveMapa();
      t.textContent = "Reiniciar";
      delete t.dataset.arm;
      renderMapa();
      return;
    }
    t.dataset.arm = "1";
    t.textContent = "¿Seguro? Toca otra vez";
    return;
  }
  const f = t.closest(".face");
  if (f) {
    const c = f.parentNode.dataset.c;
    S.pin = S.pin === c ? null : c;
    viewMapa();
  }
});

window.addEventListener("resize", () => {
  if (mapaEnVista) wiresMapa(S.hv || S.pin);
});

window.addEventListener("hashchange", navegar);

const [configLeida] = await Promise.all([leerConfig(), leerCatalogo()]);
config = configLeida;

const enlaceHorario = document.querySelector('[data-ruta="/horario"]');
if (enlaceHorario) enlaceHorario.hidden = config.horario !== true;

if (!location.hash) history.replaceState(null, "", "#/");
actualizarBotonTema();
navegar();

document.fonts?.load('20px "Material Symbols Outlined"', "calculate")
  .then((f) => {
    if (f.length) document.body.classList.add("icf");
  })
  .catch(() => {});