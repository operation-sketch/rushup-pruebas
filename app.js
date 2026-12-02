// Rush Up · comportamiento del modelo. Todo es mejora progresiva: sin JavaScript el sitio se lee y los botones de WhatsApp funcionan.
document.documentElement.classList.add('con-js');
const NUMERO = document.querySelector('[data-wa]').dataset.wa;
const wa = texto => `https://wa.me/${NUMERO}?text=${encodeURIComponent(texto)}`;
const dinero = n => '$' + n.toFixed(2).replace('.', ',');
const conMovimiento = matchMedia('(prefers-reduced-motion: no-preference)').matches;

// ---------- Entradas: cada pieza aparece cuando llega a la pantalla ----------
// Las que llegan juntas entran escalonadas. Sin movimiento, todo queda visible desde el principio.
{
  const piezas = [...document.querySelectorAll('[data-entra], [data-escalona] > *')];
  if (conMovimiento && 'IntersectionObserver' in window) {
    const vigia = new IntersectionObserver(entradas => {
      let turno = 0;
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        e.target.style.setProperty('--i', turno++);
        e.target.classList.add('visto');
        vigia.unobserve(e.target);
      }
    }, { threshold: 0 });
    piezas.forEach(el => vigia.observe(el));
  } else piezas.forEach(el => el.classList.add('visto'));
}
// ---------- Botón flotante: se aparta donde la página ya trae sus propios botones de WhatsApp ----------
{
  const flotante = document.querySelector('.wa-flotante'), zonas = document.querySelectorAll('[data-aparta-flotante]');
  if (flotante && zonas.length && 'IntersectionObserver' in window) {
    const debajo = new Set();
    // Solo cuenta la franja de abajo de la pantalla, que es donde vive el botón.
    const vigia = new IntersectionObserver(entradas => {
      for (const e of entradas) e.isIntersecting ? debajo.add(e.target) : debajo.delete(e.target);
      flotante.classList.toggle('wa-flotante--fuera', debajo.size > 0);
    }, { rootMargin: '-82% 0px 0px 0px' });
    zonas.forEach(z => vigia.observe(z));
  }
}
// Reinicia una animación CSS de un solo golpe (cambio de sabor, de cantidad).
const golpe = (el, clase) => { if (!el || !conMovimiento) return; el.classList.remove(clase); void el.offsetWidth; el.classList.add(clase); };

// ---------- Canasta: varios productos en un solo pedido por WhatsApp ----------
// Vive en el navegador de cada persona (localStorage). Si el navegador no deja guardar, funciona igual mientras dure la página.
const canasta = (() => {
  const dialogo = document.querySelector('[data-canasta]'), abre = document.querySelector('.abre-canasta');
  if (!dialogo || !abre || typeof dialogo.showModal !== 'function') return null;
  const CLAVE = 'rushup-canasta-v1', TOPE = 12;
  // La canasta se pinta en dos sitios: la hoja que se abre desde la cabecera y, en canasta.html, la propia página.
  const pagina = document.querySelector('[data-canasta-pagina]');
  const vistas = [dialogo, pagina].filter(Boolean).map(raiz => ({ raiz, lista: raiz.querySelector('[data-canasta-lista]'), vacia: raiz.querySelector('[data-canasta-vacia]'), pie: raiz.querySelector('[data-canasta-pie]'),
    total: raiz.querySelector('[data-canasta-total]'), pedir: raiz.querySelector('[data-canasta-pedir]'), vaciar: raiz.querySelector('[data-canasta-vaciar]'),
    reposo: raiz === dialogo ? dialogo.querySelector('.canasta__cabeza button') : raiz }));
  const plantilla = dialogo.querySelector('[data-canasta-plantilla]'), cuenta = abre.querySelector('[data-canasta-n]');
  const oyentes = [];
  const valida = l => l && typeof l.id === 'string' && /^[a-z0-9-]+$/.test(l.slug) && typeof l.nombre === 'string' && (typeof l.detalle === 'string' || (typeof l.sabor === 'string' && typeof l.tam === 'string')) && (!l.ancla || /^[a-z0-9-]+$/.test(l.ancla))
    && Number.isFinite(l.precio) && l.precio >= 0 && Number.isInteger(l.n) && l.n > 0 && l.n <= TOPE && (!l.foto || /^marca\/[\w.-]+$/.test(l.foto));
  const leer = () => { try { const d = JSON.parse(localStorage.getItem(CLAVE)); return Array.isArray(d) ? d.filter(valida) : []; } catch { return []; } };
  let lineas = leer();
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(lineas)); } catch { /* sin permiso para guardar: sigue en memoria */ } };
  const unidades = () => lineas.reduce((s, l) => s + l.n, 0);
  const importe = () => lineas.reduce((s, l) => s + l.n * l.precio, 0);
  const mensaje = () => `Hola Rush Up, quiero pedir:\n${lineas.map(l => `- ${l.n} x ${l.nombre}${l.detalle ? ` (${l.detalle})` : `, ${l.sabor}, ${l.tam}`}: ${dinero(l.n * l.precio)}`).join('\n')}\nTotal: ${dinero(importe())}`;
  const fila = l => {
    const li = plantilla.content.firstElementChild.cloneNode(true);
    li.dataset.id = l.id;
    const foto = li.querySelector('.linea__foto'), im = foto.querySelector('img');
    foto.dataset.color = l.color || 'lila';
    if (l.foto) im.src = l.foto; else im.remove();
    const a = li.querySelector('.linea__nombre'); a.textContent = l.nombre; a.href = `${l.slug}.html${l.ancla ? '#' + l.ancla : ''}`;
    const detalle = l.detalle || `${l.sabor} · ${l.tam}`;
    li.querySelector('.linea__detalle').textContent = detalle;
    const importeLinea = li.querySelector('.linea__precio'); importeLinea.textContent = dinero(l.n * l.precio);
    if (l.n > 1) { const unidad = document.createElement('small'); unidad.textContent = `${l.n} × ${dinero(l.precio)}`; importeLinea.append(unidad); }
    li.querySelector('output').textContent = l.n;
    const cual = l.detalle ? l.nombre : `${l.nombre}, ${l.sabor}`;
    const menos = li.querySelector('[data-menos]'), mas = li.querySelector('[data-mas]');
    menos.setAttribute('aria-label', `Quitar uno de ${cual}`); menos.disabled = l.n <= 1;
    mas.setAttribute('aria-label', `Agregar uno de ${cual}`); mas.disabled = l.n >= TOPE;
    li.querySelector('[data-quitar]').setAttribute('aria-label', `Quitar ${cual} de la canasta`);
    return li;
  };
  const pintar = () => {
    const n = unidades();
    cuenta.textContent = n; cuenta.hidden = n === 0;
    abre.setAttribute('aria-label', n ? `Abrir la canasta: ${n} ${n === 1 ? 'producto' : 'productos'}` : 'Abrir la canasta, está vacía');
    for (const v of vistas) {
      v.lista.replaceChildren(...lineas.map(fila));
      v.vacia.hidden = n > 0; v.pie.hidden = n === 0;
      v.total.textContent = dinero(importe());
      if (n) v.pedir.href = wa(mensaje());
      v.vaciar.textContent = 'Vaciar la canasta'; delete v.vaciar.dataset.seguro;
    }
    oyentes.forEach(f => f(n));
  };
  const cambiar = () => { guardar(); pintar(); };
  for (const v of vistas) {
    v.lista.addEventListener('click', e => {
      const boton = e.target.closest('button'), li = e.target.closest('.linea');
      if (!boton || !li) return;
      const i = lineas.findIndex(l => l.id === li.dataset.id);
      if (i < 0) return;
      const tipo = 'menos' in boton.dataset ? 'menos' : 'mas' in boton.dataset ? 'mas' : 'quitar';
      if (tipo === 'quitar') lineas.splice(i, 1); else lineas[i].n = Math.min(TOPE, Math.max(1, lineas[i].n + (tipo === 'mas' ? 1 : -1)));
      cambiar();
      // Al repintar se pierde el foco: vuelve al mismo botón, o al que quede más cerca.
      const misma = [...v.lista.children].find(x => x.dataset.id === li.dataset.id);
      const destino = misma ? [misma.querySelector(`[data-${tipo}]`), misma.querySelector('[data-mas]'), misma.querySelector('[data-quitar]')].find(x => x && !x.disabled)
        : (v.lista.children[Math.min(i, v.lista.children.length - 1)]?.querySelector('[data-quitar]') || v.reposo);
      destino?.focus();
    });
    // Vaciar pide un segundo toque: borra todo de una vez.
    v.vaciar.addEventListener('click', () => {
      if (!('seguro' in v.vaciar.dataset)) { v.vaciar.dataset.seguro = ''; v.vaciar.textContent = '¿Vaciar todo? Toca otra vez para confirmar'; return; }
      lineas = []; cambiar(); v.reposo.focus();
    });
  }
  // En su propia página no hace falta abrir la hoja: el botón de la cabecera lleva a la canasta que ya está a la vista.
  const abrir = () => {
    pintar();
    if (pagina) { pagina.scrollIntoView({ block: 'start', behavior: conMovimiento ? 'smooth' : 'auto' }); pagina.focus({ preventScroll: true }); }
    else if (!dialogo.open) dialogo.showModal();
  };
  document.addEventListener('click', e => { if (e.target.closest('[data-abre-canasta]')) abrir(); });
  // Tocar fuera la cierra. Donde el navegador ya lo hace solo (closedby="any") no hace falta.
  if (!('closedBy' in HTMLDialogElement.prototype)) dialogo.addEventListener('click', e => { if (e.target === dialogo) dialogo.close(); });
  // Otra pestaña, o volver atrás a una página guardada: se vuelve a leer lo guardado.
  addEventListener('storage', e => { if (e.key === CLAVE) { lineas = leer(); pintar(); } });
  addEventListener('pageshow', e => { if (e.persisted) { lineas = leer(); pintar(); } });
  abre.hidden = false;
  pintar();
  return {
    unidades,
    alCambiar: f => oyentes.push(f),
    cuantos: id => lineas.find(x => x.id === id)?.n || 0,
    // Deja una línea en la cantidad pedida; con cero la quita.
    fijar(id, n) {
      const i = lineas.findIndex(x => x.id === id);
      if (i < 0) return;
      if (n <= 0) lineas.splice(i, 1); else lineas[i].n = Math.min(TOPE, n);
      cambiar();
    },
    agregar(l) {
      const ya = lineas.find(x => x.id === l.id);
      if (ya) ya.n = Math.min(TOPE, ya.n + l.n); else lineas.push({ ...l, n: Math.min(TOPE, l.n) });
      cambiar(); golpe(abre, 'late');
    },
  };
})();

// ---------- Tarjetas: agregar a la canasta sin entrar a la ficha ----------
// Un "+" sobre la foto. Con un solo sabor agrega y pasa a "− 1 +"; con varios abre una lista corta para elegir sabor y cuántos.
if (canasta) {
  const conLista = 'popover' in HTMLElement.prototype;
  for (const caja of document.querySelectorAll('[data-rapido]')) {
    const { slug, producto, color } = caja.dataset, precio = Number(caja.dataset.precio);
    const lineas = [...caja.querySelectorAll('[data-rapido-linea]')], total = caja.querySelector('[data-rapido-total]'), abre = caja.querySelector('[data-rapido-abre]');
    if (abre && !conLista) continue;   // sin lista emergente, esa tarjeta sigue llevando a la ficha
    const idDe = l => `${slug}|${l.dataset.sabor}`;
    const pintar = () => {
      let suma = 0;
      for (const l of lineas) {
        const n = canasta.cuantos(idDe(l)), cual = `${producto}, ${l.dataset.sabor}`, cuantos = l.querySelector('[data-rapido-cuantos]');
        suma += n;
        l.querySelector('[data-rapido-agregar]').hidden = n > 0; cuantos.hidden = n === 0;
        cuantos.querySelector('output').textContent = n;
        cuantos.querySelector('[data-menos]').setAttribute('aria-label', n > 1 ? `Quitar uno de ${cual}` : `Quitar ${cual} de la canasta`);
        const mas = cuantos.querySelector('[data-mas]'); mas.setAttribute('aria-label', `Agregar uno de ${cual}`); mas.disabled = n >= 12;
      }
      if (total) { total.textContent = suma; total.hidden = suma === 0; }
      caja.classList.toggle('producto__rapido--lleva', suma > 0);
    };
    for (const l of lineas) {
      const agregar = l.querySelector('[data-rapido-agregar]'), mas = l.querySelector('[data-mas]'), menos = l.querySelector('[data-menos]'), pastilla = l.querySelector('.cantidad');
      agregar.addEventListener('click', () => {
        canasta.agregar({ id: idDe(l), slug, nombre: producto, sabor: l.dataset.sabor, tam: l.dataset.tam, precio, foto: l.dataset.foto, color, n: 1 });
        mas.focus(); golpe(pastilla, 'late');
      });
      mas.addEventListener('click', () => { canasta.fijar(idDe(l), canasta.cuantos(idDe(l)) + 1); golpe(pastilla, 'late'); });
      menos.addEventListener('click', () => { const queda = canasta.cuantos(idDe(l)) - 1; canasta.fijar(idDe(l), queda); if (queda <= 0) agregar.focus(); else golpe(pastilla, 'late'); });
    }
    canasta.alCambiar(pintar);
    caja.hidden = false;
    pintar();
  }
}

// ---------- Ficha: estado, sabor, cantidad, pedido y canasta ----------
// Estados: disponible (se pide o va a la canasta), agotado (se pide aviso de vuelta) y camino (todavía no llegó).
// El estado puede ser del producto entero o de un solo sabor.
// Para ver cómo queda un agotado sin tocar los datos: ?ver=agotado o ?ver=sabor-agotado al final de la dirección de la ficha.
const pedido = document.querySelector('[data-pedido]');
if (pedido) {
  const raiz = document.querySelector('[data-estado]');
  const { slug, producto, color } = pedido.dataset, precio = Number(pedido.dataset.precio);
  const cantidad = pedido.querySelector('input[name="cantidad"]'), sabores = [...pedido.querySelectorAll('input[name="sabor"]')];
  const fotoPrincipal = document.querySelector('[data-foto-principal]');
  const tamanoTexto = pedido.querySelector('[data-tamano-texto]'), gramosTexto = document.querySelector('[data-gramos-texto]'), porcionesTexto = document.querySelector('[data-porciones-texto]');
  const textoBarra = document.querySelector('[data-pedir-texto]'), nota = pedido.querySelector('[data-sabor-nota]'), cinta = document.querySelector('[data-cinta]');
  const etiqueta = pedido.querySelector('[data-estado-etiqueta]'), avisoTitulo = pedido.querySelector('[data-aviso-titulo]'), avisoTexto = pedido.querySelector('[data-aviso-texto]');
  let base = raiz.dataset.estado;
  const ver = new URLSearchParams(location.search).get('ver');
  if (ver === 'agotado') base = 'agotado';
  if (ver === 'sabor-agotado' && sabores.length > 1) {
    const s = sabores.filter(x => !x.dataset.estado).pop() || sabores[sabores.length - 1];
    s.dataset.estado = 'agotado'; s.checked = true;
    if (!s.nextElementSibling.querySelector('small')) s.nextElementSibling.insertAdjacentHTML('beforeend', '<small>Agotado</small>');
  }
  if (ver === 'agotado' || (ver === 'sabor-agotado' && sabores.length > 1)) document.querySelector('[data-aviso-prueba]').hidden = false;
  const elegir = () => pedido.querySelector('input[name="sabor"]:checked');
  const cuantos = () => cantidad ? Math.min(12, Math.max(1, parseInt(cantidad.value, 10) || 1)) : 1;
  const TEXTOS = {
    agotado: { etiqueta: 'Agotado', sabor: 'Sabor agotado', cinta: 'Agotado', boton: 'Avísame cuando vuelva', verbo: 'vuelva', titulo: 'Se agotó.', tituloSabor: 'Este sabor se agotó.', texto: 'Toca el botón y te escribimos por WhatsApp apenas vuelva.', textoSabor: 'Elige otro, o toca el botón y te escribimos por WhatsApp apenas vuelva.' },
    camino: { etiqueta: 'En camino', sabor: 'Sabor en camino', cinta: 'En camino', boton: 'Avísame cuando llegue', verbo: 'llegue', titulo: 'Todavía no ha llegado.', tituloSabor: 'Este sabor todavía no ha llegado.', texto: 'Toca el botón y te escribimos por WhatsApp apenas esté, con el precio.', textoSabor: 'Elige otro, o toca el botón y te escribimos por WhatsApp apenas esté.' },
  };
  const actualizar = () => {
    const elegido = elegir(), n = cuantos();
    if (cantidad) cantidad.value = n;
    const propio = base === 'disponible' ? (elegido.dataset.estado || '') : '', estado = base !== 'disponible' ? base : (propio || 'disponible'), t = TEXTOS[estado];
    raiz.dataset.estado = estado;
    etiqueta.textContent = !t ? 'Disponible' : propio ? t.sabor : t.etiqueta;
    etiqueta.classList.toggle('etiqueta--agotado', estado === 'agotado');
    etiqueta.classList.toggle('etiqueta--pronto', estado === 'camino');
    if (t) {
      if (cinta) cinta.textContent = t.cinta;
      avisoTitulo.textContent = propio ? t.tituloSabor : t.titulo;
      avisoTexto.textContent = propio ? t.textoSabor : t.texto;
      for (const el of document.querySelectorAll('[data-avisar-texto]')) el.textContent = t.boton;
      const avisar = wa(`Hola Rush Up, avísenme cuando ${t.verbo} ${producto}${sabores.length > 1 ? ` (${elegido.value})` : ''}.`);
      for (const boton of document.querySelectorAll('[data-avisar]')) boton.href = avisar;
    }
    if (fotoPrincipal && elegido.dataset.foto && !fotoPrincipal.src.endsWith(elegido.dataset.foto)) {
      fotoPrincipal.src = elegido.dataset.foto;
      fotoPrincipal.alt = `${producto}, ${elegido.value}`;
      golpe(fotoPrincipal, 'cambia');
    }
    if (tamanoTexto) tamanoTexto.textContent = elegido.dataset.tam;
    if (gramosTexto) gramosTexto.textContent = elegido.dataset.gramos;
    if (porcionesTexto && elegido.dataset.porciones) porcionesTexto.textContent = elegido.dataset.porciones;
    if (nota) { nota.textContent = elegido.dataset.nota || ''; nota.hidden = !elegido.dataset.nota; }
    if (textoBarra && precio) textoBarra.textContent = `Pedir ${n > 1 ? n + ' ' : ''}por WhatsApp, ${dinero(precio * n)}`;
    const pedir = wa(`Hola Rush Up, quiero pedir: ${producto} (${elegido.dataset.tam}). Sabor: ${elegido.value}. Cantidad: ${n}.`);
    for (const boton of document.querySelectorAll('[data-pedir]')) boton.href = pedir;
  };
  pedido.addEventListener('change', actualizar);
  for (const boton of pedido.querySelectorAll('[data-paso]')) {
    boton.addEventListener('click', () => { cantidad.value = (parseInt(cantidad.value, 10) || 1) + Number(boton.dataset.paso); actualizar(); golpe(pedido.querySelector('.cantidad'), 'late'); });
  }
  const agregar = pedido.querySelector('[data-agregar]'), enCanasta = pedido.querySelector('[data-en-canasta]'), enCanastaTexto = pedido.querySelector('[data-en-canasta-texto]');
  if (canasta && agregar) {
    agregar.hidden = false;
    const contar = n => { enCanasta.hidden = n === 0; enCanastaTexto.textContent = `Tienes ${n} ${n === 1 ? 'producto' : 'productos'} en la canasta.`; };
    canasta.alCambiar(contar); contar(canasta.unidades());
    agregar.addEventListener('click', () => {
      const elegido = elegir();
      if (raiz.dataset.estado !== 'disponible') return;
      canasta.agregar({ id: `${slug}|${elegido.value}`, slug, nombre: producto, sabor: elegido.value, tam: elegido.dataset.tam, precio, foto: elegido.dataset.foto, color, n: cuantos() });
      golpe(agregar, 'late');
    });
  }
  actualizar();
}

// ---------- Combos: cuando están disponibles se piden o van a la canasta ----------
// Hoy salen como "próximamente". Para ver cómo quedan disponibles sin tocar los datos: combos.html?ver=disponible
{
  const combos = [...document.querySelectorAll('[data-combo]')], prueba = document.querySelector('.aviso-prueba--combos');
  if (prueba && new URLSearchParams(location.search).get('ver') === 'disponible') { combos.forEach(c => { c.dataset.estado = 'disponible'; }); prueba.hidden = false; }
  for (const c of combos) {
    const boton = c.querySelector('[data-agregar-combo]'), agregado = c.querySelector('[data-combo-agregado]');
    if (!canasta || !boton) continue;
    boton.hidden = false;
    boton.addEventListener('click', () => {
      canasta.agregar({ id: `combo|${c.id}`, slug: 'combos', ancla: c.id, nombre: c.dataset.nombre, detalle: c.dataset.incluye, precio: Number(c.dataset.precio), foto: c.dataset.foto, color: c.dataset.color, n: 1 });
      agregado.hidden = false; golpe(boton, 'late');
    });
  }
}

// ---------- Barra fija de la ficha: se retira mientras el botón principal está a la vista (en cualquier estado) ----------
{
  const barra = document.querySelector('.barra-pedido'), principal = document.querySelector('[data-accion-principal]');
  if (barra && principal && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => barra.classList.toggle('barra-pedido--fuera', e.isIntersecting)).observe(principal);
}

// ---------- Cifras de la ficha: cuentan hasta su valor al llegar a la pantalla ----------
if (conMovimiento && 'IntersectionObserver' in window) {
  const contar = el => {
    const final = el.textContent, partes = final.match(/^(\D*)(\d+(?:,\d+)?)(.*)$/);
    if (!partes) return;
    const [, antes, numero, despues] = partes, decimales = (numero.split(',')[1] || '').length, fin = parseFloat(numero.replace(',', '.')), t0 = performance.now();
    const paso = t => {
      const k = Math.min(1, (t - t0) / 900);
      el.textContent = k < 1 ? antes + (fin * (1 - (1 - k) ** 3)).toFixed(decimales).replace('.', ',') + despues : final;
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };
  const vigia = new IntersectionObserver(entradas => { for (const e of entradas) if (e.isIntersecting) { vigia.unobserve(e.target); contar(e.target); } }, { threshold: 0.6 });
  document.querySelectorAll('[data-cuenta]').forEach(el => vigia.observe(el));
}

// ---------- Catálogo: filtros por objetivo, categoría y marca ----------
// Los filtros viajan en la dirección (?objetivo=musculo&marca=Dymatize), así un enlace filtrado se puede compartir.
const filtros = document.querySelector('[data-filtros]');
if (filtros) {
  const GRUPOS = ['objetivo', 'categoria', 'marca'];
  const tarjetas = [...document.querySelectorAll('[data-rejilla] > .producto')];
  const resultado = document.querySelector('[data-resultado]');
  const limpiar = document.querySelector('[data-limpiar]'), vacio = document.querySelector('[data-vacio]');
  const marcados = nombre => [...filtros.querySelectorAll(`input[name="${nombre}"]:checked`)].map(i => i.value);
  const cuenta = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const grupos = [...document.querySelectorAll('[data-grupo]')];
  const aplicar = () => {
    const [obj, cat, mar] = GRUPOS.map(marcados);
    let disponibles = 0, enCamino = 0;
    for (const t of tarjetas) {
      const ve = (!obj.length || obj.some(o => t.dataset.objetivos.split(' ').includes(o)))
        && (!cat.length || cat.includes(t.dataset.categoria))
        && (!mar.length || mar.includes(t.dataset.marca));
      t.hidden = !ve;
      if (ve) t.matches('.producto--pronto, .producto--camino') ? enCamino++ : disponibles++;
    }
    const hayFiltros = obj.length + cat.length + mar.length > 0;
    resultado.textContent = `${cuenta(disponibles, 'disponible', 'disponibles')} y ${enCamino} en camino`;
    vacio.hidden = disponibles + enCamino > 0;
    for (const g of grupos) g.hidden = !g.querySelector('.producto:not([hidden])');
    limpiar.hidden = !hayFiltros;
    const direccion = new URLSearchParams();
    GRUPOS.forEach((g, i) => [obj, cat, mar][i].forEach(v => direccion.append(g, v)));
    try { history.replaceState(null, '', direccion.size ? '?' + direccion : location.pathname); } catch { /* vista previa sin historial */ }
  };
  // Al filtrar, las tarjetas se reacomodan con una transición si el navegador la tiene.
  const filtrar = () => {
    if (!conMovimiento || !document.startViewTransition) return aplicar();
    tarjetas.forEach((t, i) => { t.style.viewTransitionName = 'tarjeta-' + i; });
    document.startViewTransition(aplicar).finished.finally(() => tarjetas.forEach(t => { t.style.viewTransitionName = ''; }));
  };
  const inicial = new URLSearchParams(location.search);
  for (const g of GRUPOS) for (const v of inicial.getAll(g)) {
    const caja = [...filtros.querySelectorAll(`input[name="${g}"]`)].find(i => i.value === v);
    if (caja) caja.checked = true;
  }
  // Categoría y marca van plegadas para que los productos se vean sin bajar; se abren solas si la dirección trae esos filtros.
  const mas = filtros.querySelector('[data-mas-filtros]');
  if (mas.querySelector('input:checked')) mas.open = true;
  filtros.addEventListener('change', filtrar);
  limpiar.addEventListener('click', () => { for (const i of filtros.querySelectorAll('input:checked')) i.checked = false; filtrar(); filtros.querySelector('input').focus(); });
  for (const t of tarjetas) t.classList.add('visto'); // el filtro ya las mueve: no esperan al scroll
  aplicar();
}

// ---------- Asesor: cuatro preguntas y una recomendación con su porqué ----------
const asesor = document.querySelector('[data-asesor]');
if (asesor) {
  const datos = JSON.parse(document.getElementById('catalogo').textContent);
  const pasos = [...asesor.querySelectorAll('[data-pregunta]')];
  const progreso = asesor.querySelector('progress'), avance = asesor.querySelector('[data-avance]');
  const sellos = [...asesor.querySelectorAll('.sellos li')];
  const controles = asesor.querySelector('[data-controles]'), receta = asesor.querySelector('[data-receta]');
  const atras = asesor.querySelector('[data-atras]'), siguiente = asesor.querySelector('[data-siguiente]');
  let actual = 0, listo = false;
  const elegido = nombre => asesor.querySelector(`input[name="${nombre}"]:checked`);
  const textoDe = nombre => elegido(nombre).nextElementSibling.querySelector('b').textContent.trim().toLowerCase();
  const QUIERES = { musculo: 'ganar músculo', definir: 'definir', energia: 'más energía', recuperacion: 'recuperarte mejor' };
  const meta = () => QUIERES[elegido('objetivo').value];
  const producto = slug => datos.productos.find(p => p.slug === slug);
  const combo = id => datos.combos.find(c => c.id === id);
  // Los combos salen cuando llegue la creatina: mientras tanto se recomienda su proteína, que sí hay hoy, y se ofrece avisar.
  const conCombo = (id, porque) => ({ tipo: 'producto', item: producto(combo(id).base), combo: combo(id), porque });

  function recomendar() {
    const objetivo = elegido('objetivo').value, cuidado = elegido('cuidado').value, presupuesto = elegido('presupuesto').value;
    const sinCafeina = cuidado === 'cafeina' || cuidado === 'ambas', sinLactosa = cuidado === 'lactosa' || cuidado === 'ambas';
    if (objetivo === 'energia') {
      if (sinCafeina) return { tipo: 'hablar', porque: 'buscas más energía pero eres sensible a la cafeína, y nuestro pre-entreno la trae' };
      return { tipo: 'producto', item: producto('c4-sport-ripped'), porque: 'quieres más energía para entrenar' };
    }
    const prefiereAislada = sinLactosa || objetivo === 'definir';
    if (presupuesto === 'alto') return conCombo('combo-iso', `quieres ${meta()} y tu presupuesto alcanza para la proteína más limpia`);
    if (presupuesto === 'medio') {
      return prefiereAislada
        ? { tipo: 'producto', item: producto('dymatize-iso-100'), porque: sinLactosa ? 'la lactosa te cae mal y la aislada casi no trae' : 'quieres definir y la aislada trae menos grasa y azúcar' }
        : conCombo('combo-gold', `quieres ${meta()} y es la proteína que mejor rinde para tu presupuesto`);
    }
    if (prefiereAislada) return { tipo: 'hablar', porque: 'la proteína aislada que te conviene pasa un poco de tu presupuesto, y preferimos buscarte una opción contigo' };
    return { tipo: 'producto', item: producto('on-gold-standard'), porque: `quieres ${meta()} y es la opción que entra en tu presupuesto` };
  }

  // La experiencia no cambia el producto: cambia cómo empezar a usarlo.
  function comoEmpezar(slug) {
    const experiencia = elegido('experiencia').value;
    if (slug === 'c4-sport-ripped') {
      return experiencia === 'empezando'
        ? 'Como estás empezando, prueba primero con media porción para ver cómo te cae la cafeína.'
        : 'Tómalo de 20 a 30 minutos antes de entrenar, y no de noche.';
    }
    return {
      empezando: 'Como estás empezando, con una toma al día te basta. Lo que más pesa es entrenar y comer bien.',
      constante: 'Como entrenas con constancia, tómala después de entrenar o cuando te falte proteína en el día.',
      avanzado: 'Con tu experiencia ya sabes cuánta proteína te falta al día: úsala para completarla.',
    }[experiencia];
  }

  function mostrarReceta() {
    const r = recomendar();
    const respuestas = `Objetivo: ${textoDe('objetivo')}. Entreno: ${textoDe('experiencia')}. Cuidar: ${textoDe('cuidado')}. Presupuesto: ${textoDe('presupuesto')}.`;
    receta.replaceChildren();
    const poner = (etiqueta, clase, texto, padre = cuerpo) => { const el = document.createElement(etiqueta); el.className = clase; el.textContent = texto; padre.append(el); return el; };
    const imagen = (clase, src, alt, padre) => { const el = poner('img', clase, '', padre); el.src = src; el.alt = alt; return el; };
    // A la izquierda, lo que te llevas; a la derecha, por qué.
    const visual = poner('div', r.tipo === 'hablar' ? 'receta__visual receta__visual--hablar' : `receta__visual vitrina vitrina--${r.item.color}`, '', receta);
    const cuerpo = poner('div', 'receta__texto', '', receta);
    if (r.tipo === 'hablar') {
      imagen('', 'marca/sticker-5.svg', '', visual);
      poner('h2', 'titulo titulo--m', 'Esto lo vemos contigo');
      poner('p', '', `Dijiste que ${r.porque}. Escríbenos y te asesoramos sin compromiso.`);
    } else {
      imagen('vitrina__foto', 'marca/' + r.item.foto, r.item.nombre, visual);
      imagen('receta__pega', 'marca/sticker-1.svg', '', visual);
      poner('span', 'marcador marcador--lila apoyo', 'Te recomendamos');
      poner('h2', 'titulo titulo--l', r.item.nombre);
      poner('p', 'precio precio--xl', dinero(r.item.precio));
      poner('p', '', `Te lo recomendamos porque dijiste que ${r.porque}.`);
      poner('p', '', comoEmpezar(r.item.slug));
    }
    const acciones = poner('div', 'receta__acciones', '');
    const boton = poner('a', 'boton boton--lima', r.tipo === 'hablar' ? 'Hablar con un asesor' : 'Pedir por WhatsApp', acciones);
    boton.href = wa(r.tipo === 'hablar' ? `Hola Rush Up, hice el asesor de la web y quiero ayuda para elegir. ${respuestas}` : `Hola Rush Up, hice el asesor de la web y quiero pedir: ${r.item.nombre} (${dinero(r.item.precio)}). ${respuestas}`);
    if (r.tipo === 'producto') poner('a', 'boton boton--linea', 'Ver la ficha', acciones).href = r.item.slug + '.html';
    else poner('a', 'boton boton--linea', 'Ver el catálogo', acciones).href = 'suplementos.html';
    if (r.combo) {
      const nota = poner('p', 'receta__combo suave', `Próximamente: ${r.combo.nombre} (${r.combo.incluye.join(' + ')}) por ${dinero(r.combo.precio)}. `);
      poner('a', '', 'Avísame cuando salga', nota).href = wa(`Hola Rush Up, avísenme cuando esté disponible el ${r.combo.nombre} de ${dinero(r.combo.precio)}.`);
    }
    poner('p', 'suave', 'Es una orientación. Antes de cerrar el pedido lo confirmamos contigo.');
    poner('button', 'enlace enlace--boton', 'Empezar de nuevo').addEventListener('click', reiniciar);
    listo = true;
    pintar();
    receta.hidden = false;
    receta.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function reiniciar() {
    for (const i of asesor.querySelectorAll('input:checked')) i.checked = false;
    actual = 0; listo = false; receta.hidden = true;
    pintar();
    pasos[0].querySelector('input').focus();
  }

  function pintar() {
    pasos.forEach((p, i) => { p.hidden = listo || i !== actual; });
    controles.hidden = listo;
    progreso.value = listo ? pasos.length : actual + (elegido(pasos[actual].querySelector('input').name) ? 1 : 0);
    sellos.forEach((s, i) => s.classList.toggle('puesto', i < progreso.value));
    avance.textContent = listo ? 'Tu recomendación' : `Pregunta ${actual + 1} de ${pasos.length}`;
    atras.hidden = actual === 0;
    siguiente.textContent = actual === pasos.length - 1 ? 'Ver mi recomendación' : 'Siguiente';
    siguiente.disabled = !elegido(pasos[actual].querySelector('input').name);
  }
  asesor.addEventListener('change', pintar);
  atras.addEventListener('click', () => { actual = Math.max(0, actual - 1); pintar(); });
  siguiente.addEventListener('click', () => { if (actual < pasos.length - 1) { actual++; pintar(); pasos[actual].querySelector('input').focus({ preventScroll: true }); } else mostrarReceta(); });
  pintar();
}
