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

// ---------- Ficha: el mensaje de WhatsApp sigue al sabor y la cantidad ----------
const pedido = document.querySelector('[data-pedido]');
if (pedido) {
  const cantidad = pedido.querySelector('input[name="cantidad"]');
  const fotoPrincipal = document.querySelector('[data-foto-principal]');
  const tamanoTexto = pedido.querySelector('[data-tamano-texto]');
  const textoBarra = document.querySelector('[data-pedir-texto]');
  const precio = Number(pedido.dataset.precio);
  const actualizar = () => {
    const elegido = pedido.querySelector('input[name="sabor"]:checked');
    const n = Math.min(12, Math.max(1, parseInt(cantidad.value, 10) || 1));
    cantidad.value = n;
    if (fotoPrincipal && elegido.dataset.foto && !fotoPrincipal.src.endsWith(elegido.dataset.foto)) {
      fotoPrincipal.src = elegido.dataset.foto;
      fotoPrincipal.alt = `${pedido.dataset.nombre}, ${elegido.value}`;
      golpe(fotoPrincipal, 'cambia');
    }
    if (tamanoTexto) tamanoTexto.textContent = elegido.dataset.tam;
    if (textoBarra) textoBarra.textContent = `Pedir ${n > 1 ? n + ' ' : ''}por WhatsApp, ${dinero(precio * n)}`;
    const texto = `Hola Rush Up, quiero pedir: ${pedido.dataset.producto} (${elegido.dataset.tam}). Sabor: ${elegido.value}. Cantidad: ${n}.`;
    for (const boton of document.querySelectorAll('[data-pedir]')) boton.href = wa(texto);
  };
  const barra = document.querySelector('.barra-pedido'), principal = pedido.querySelector('[data-pedir]');
  if (barra && principal && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => barra.classList.toggle('barra-pedido--fuera', e.isIntersecting)).observe(principal);
  pedido.addEventListener('change', actualizar);
  for (const boton of pedido.querySelectorAll('[data-paso]')) {
    boton.addEventListener('click', () => { cantidad.value = (parseInt(cantidad.value, 10) || 1) + Number(boton.dataset.paso); actualizar(); golpe(pedido.querySelector('.cantidad'), 'late'); });
  }
  actualizar();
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
      if (ve) t.classList.contains('producto--pronto') ? enCamino++ : disponibles++;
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
