// Shell de la aplicación: rutas hash, tema, directorio y navegación.
const CLAVE_TEMA = "uacj-tema";
const vista = document.querySelector("#vista");
const botonTema = document.querySelector("button[data-tema]");
const enlacesRuta = [...document.querySelectorAll("[data-ruta]")];
const enlaceSaltar = document.querySelector("[data-saltar]");
const metaTema = document.querySelector('meta[name="theme-color"]');

let config = {};
let catalogo = null;
let errorCatalogo = false;
let consulta = "";
let areaActiva = "Todas";
let programaMapa = null;
let consultaMapa = "";
let tipoMapa = "todas";
let rutaMapaActual = "";

function escaparHtml(texto) {
  return String(texto).replace(/[&<>"']/g, (caracter) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[caracter]);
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

function tiposDelPrograma(programa) {
  return new Set(programa.niveles.flatMap((nivel) => nivel.materias.map((materia) => materia.tipo)));
}

function materiasFiltradasDeNivel(nivel) {
  const busqueda = normalizar(consultaMapa);
  return nivel.materias.filter((materia) => {
    if (tipoMapa !== "todas" && materia.tipo !== tipoMapa) return false;
    return !busqueda || normalizar(materia.nombre).includes(busqueda);
  });
}

function materiasFiltradas(programa) {
  return programa.niveles.flatMap(materiasFiltradasDeNivel);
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
            Cada programa se organiza en cuatro niveles: Principiante, Intermedio,
            Avanzado y Optativas. Consulta sus materias y, cuando esté habilitada,
            la oferta de horarios del semestre.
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
            Las licenciaturas de la UACJ, con sus materias por nivel.
            Busca por nombre, área o instituto, o filtra por área del conocimiento.
          </p>
        </header>
        ${seccionDirectorio(false)}
      </div>
    </section>
  `;
}

function materiaBoton(materia) {
  return `
    <button class="materia" type="button" data-materia="${escaparHtml(materia.id)}" aria-haspopup="dialog" aria-label="Ver detalle de ${escaparHtml(materia.nombre)}">
      <span class="materia__nombre">${escaparHtml(materia.nombre)}</span>
      <span class="materia__flecha" aria-hidden="true">›</span>
    </button>
  `;
}

function columnaNivel(nivel, indice) {
  const filtradas = materiasFiltradasDeNivel(nivel);
  const total = nivel.materias.length;
  const filtroActivo = consultaMapa.trim() !== "" || tipoMapa !== "todas";
  const cuenta = filtroActivo ? `${filtradas.length} de ${total}` : String(total);
  return `
    <section class="nivel" aria-labelledby="nivel-${escaparHtml(nivel.id)}">
      <header class="nivel__cabecera">
        <p class="nivel__indice">Nivel ${String(indice + 1).padStart(2, "0")}</p>
        <h2 id="nivel-${escaparHtml(nivel.id)}">${escaparHtml(nivel.nombre)}</h2>
        <p class="nivel__cuenta">${cuenta} ${total === 1 ? "materia" : "materias"}</p>
      </header>
      <div class="nivel__materias">
        ${filtradas.length ? filtradas.map(materiaBoton).join("") : '<p class="nivel__vacio">Sin coincidencias.</p>'}
      </div>
    </section>
  `;
}

function columnasMapa(programa) {
  return programa.niveles.map(columnaNivel).join("");
}

function estadoVacioMapa() {
  const busqueda = consultaMapa.trim();
  const mensaje = busqueda
    ? `No encontramos materias que coincidan con “${escaparHtml(busqueda)}”.`
    : "No hay materias de ese tipo en este programa.";
  return `
    <div class="vacio mapa__vacio">
      <p class="vacio__titulo">Sin materias</p>
      <p>${mensaje}</p>
      <p>Prueba con otro nombre o quita el filtro.</p>
      <button class="boton boton--fantasma" type="button" data-limpiar-mapa>Limpiar búsqueda y filtros</button>
    </div>
  `;
}

function textoCuentaMapa(programa, cantidad) {
  const total = totalMaterias(programa);
  if (!consultaMapa.trim() && tipoMapa === "todas") {
    return `${textoMaterias(total)} en ${textoNiveles(programa.niveles.length)}`;
  }
  return `${cantidad} de ${textoMaterias(total)}`;
}

function actualizarMapa() {
  if (!programaMapa) return;

  const columnas = vista.querySelector("[data-mapa]");
  const vacio = vista.querySelector("[data-mapa-vacio]");
  const cuenta = vista.querySelector("[data-cuenta-mapa]");
  if (!columnas || !vacio || !cuenta) return;

  const filtradas = materiasFiltradas(programaMapa);
  cuenta.textContent = textoCuentaMapa(programaMapa, filtradas.length);

  if (filtradas.length) {
    columnas.innerHTML = columnasMapa(programaMapa);
    columnas.hidden = false;
    vacio.hidden = true;
    vacio.innerHTML = "";
  } else {
    columnas.innerHTML = "";
    columnas.hidden = true;
    vacio.hidden = false;
    vacio.innerHTML = estadoVacioMapa();
  }

  for (const boton of vista.querySelectorAll("[data-tipo-materia]")) {
    boton.setAttribute("aria-pressed", String(boton.dataset.tipoMateria === tipoMapa));
  }
}

function abrirDetalleMateria(id) {
  if (!programaMapa) return;
  const dialogo = vista.querySelector("[data-dialogo]");
  const contenido = dialogo?.querySelector("[data-detalle-materia]");
  const materia = programaMapa.niveles.flatMap((nivel) => nivel.materias).find((item) => item.id === id);
  if (!dialogo || !contenido || !materia) return;

  contenido.innerHTML = `
    <p class="dialogo__contexto">${escaparHtml(programaMapa.nombre)}</p>
    <h2 id="detalle-titulo">${escaparHtml(materia.nombre)}</h2>
    <dl class="detalle">
      <div><dt>Nivel</dt><dd>${escaparHtml(materia.nivel)}</dd></div>
      <div><dt>Tipo</dt><dd>${materia.tipo === "optativa" ? "Optativa" : "Obligatoria"}</dd></div>
      <div><dt>Área</dt><dd>${escaparHtml(programaMapa.area)}</dd></div>
    </dl>
    <p class="dialogo__nota">La fuente del catálogo no incluye créditos, clave ni prerrequisitos para esta materia.</p>
  `;
  dialogo.showModal();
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

  const total = totalMaterias(programa);
  const tipos = tiposDelPrograma(programa);
  const filtradas = materiasFiltradas(programa);
  const chips = [
    ["todas", "Todas"],
    ...(tipos.has("obligatoria") ? [["obligatoria", "Obligatorias"]] : []),
    ...(tipos.has("optativa") ? [["optativa", "Optativas"]] : []),
  ].map(([valor, etiqueta]) => `
    <button class="filtro" type="button" data-tipo-materia="${valor}" aria-pressed="${valor === tipoMapa}">
      ${etiqueta}
    </button>
  `).join("");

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
              <span>${textoNiveles(programa.niveles.length)}</span>
              <span>${textoMaterias(total)}</span>
            </p>
          </div>
          <a class="boton boton--fantasma" href="#/mapas">Volver a programas</a>
        </header>

        <div class="mapa__herramientas">
          <div class="buscador mapa__buscador" role="search">
            <label class="campo__etiqueta" for="buscar-materia">Buscar materia</label>
            <div class="campo">
              <svg class="campo__icono" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7"></circle>
                <path d="m20 20-3.5-3.5"></path>
              </svg>
              <input id="buscar-materia" type="search" name="buscar-materia" placeholder="Nombre de la materia" autocomplete="off" value="${escaparHtml(consultaMapa)}" data-buscar-materia>
            </div>
          </div>

          <div class="filtros mapa__filtros">
            <p class="filtros__etiqueta" id="filtros-tipo">Tipo de materia</p>
            <div class="filtros__lista" role="group" aria-labelledby="filtros-tipo">
              ${chips}
            </div>
          </div>
        </div>

        <p class="mapa__cuenta" data-cuenta-mapa aria-live="polite">${textoCuentaMapa(programa, filtradas.length)}</p>

        <div class="mapa__columnas" data-mapa role="region" aria-label="Materias por nivel" tabindex="0" ${filtradas.length ? "" : "hidden"}>${filtradas.length ? columnasMapa(programa) : ""}</div>
        <div data-mapa-vacio ${filtradas.length ? "hidden" : ""}>${filtradas.length ? "" : estadoVacioMapa()}</div>
      </div>

      <dialog class="dialogo" data-dialogo aria-labelledby="detalle-titulo">
        <div class="dialogo__interior">
          <button class="dialogo__cerrar" type="button" data-cerrar-dialogo aria-label="Cerrar detalle">×</button>
          <div data-detalle-materia></div>
        </div>
      </dialog>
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
      programa,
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
  const ruta = rutaActual();
  if (ruta !== rutaMapaActual) {
    consultaMapa = "";
    tipoMapa = "todas";
    rutaMapaActual = ruta;
  }

  const destino = resolverRuta(ruta);

  document.title = ruta === "/"
    ? "Mapas curriculares · UACJ"
    : `${destino.titulo} · UACJ`;

  vista.innerHTML = destino.html;
  programaMapa = destino.programa ?? null;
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

vista.addEventListener("input", (evento) => {
  if (evento.target.matches("[data-buscar]")) {
    consulta = evento.target.value;
    actualizarDirectorio();
    return;
  }

  if (evento.target.matches("[data-buscar-materia]")) {
    consultaMapa = evento.target.value;
    actualizarMapa();
  }
});

vista.addEventListener("click", async (evento) => {
  const filtro = evento.target.closest("[data-area]");
  if (filtro) {
    areaActiva = filtro.dataset.area;
    actualizarDirectorio();
    return;
  }

  const filtroTipo = evento.target.closest("[data-tipo-materia]");
  if (filtroTipo) {
    tipoMapa = filtroTipo.dataset.tipoMateria;
    actualizarMapa();
    return;
  }

  if (evento.target.closest("[data-limpiar]")) {
    limpiarFiltros();
    return;
  }

  if (evento.target.closest("[data-limpiar-mapa]")) {
    consultaMapa = "";
    tipoMapa = "todas";
    const entrada = vista.querySelector("[data-buscar-materia]");
    if (entrada) entrada.value = "";
    actualizarMapa();
    entrada?.focus();
    return;
  }

  const materia = evento.target.closest("[data-materia]");
  if (materia) {
    abrirDetalleMateria(materia.dataset.materia);
    return;
  }

  if (evento.target.closest("[data-cerrar-dialogo]")) {
    evento.target.closest("[data-dialogo]")?.close();
    return;
  }

  const dialogo = evento.target.closest("[data-dialogo]");
  if (dialogo && !evento.target.closest(".dialogo__interior")) {
    dialogo.close();
    return;
  }

  if (evento.target.closest("[data-reintentar]")) {
    await leerCatalogo();
    navegar();
  }
});

window.addEventListener("hashchange", navegar);

const [configLeida] = await Promise.all([leerConfig(), leerCatalogo()]);
config = configLeida;

const enlaceHorario = document.querySelector('[data-ruta="/horario"]');
if (enlaceHorario) enlaceHorario.hidden = config.horario !== true;

if (!location.hash) history.replaceState(null, "", "#/");
actualizarBotonTema();
navegar();
