// Datos de contacto: complétalos y los enlaces del final de la página se activan solos.
const CONTACTO = {
  email: 'etiq.creativos@gmail.com',
  whatsapp: '573054697133',   // solo números con código de país (57 = Colombia)
  instagram: 'etiq.design'    // usuario sin @
};

document.documentElement.classList.add('js');
document.getElementById('year').textContent = new Date().getFullYear();

// Menú móvil
const toggle = document.querySelector('.nav__toggle');
const menu = document.getElementById('menu');
function setMenu(open) {
  toggle.setAttribute('aria-expanded', open);
  toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  menu.classList.toggle('is-open', open);
}
toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || toggle.getAttribute('aria-expanded') !== 'true') return;
  setMenu(false);
  toggle.focus(); // el foco vuelve al botón del menú
});

// Aparición al hacer scroll
const io = new IntersectionObserver(entries => {
  let turno = 0; // escalona los servicios que aparecen a la vez
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    if (en.target.closest('.services__list')) en.target.style.transitionDelay = turno++ * 60 + 'ms';
    en.target.classList.add('is-in');
    io.unobserve(en.target);
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// Comparador antes / después
document.querySelectorAll('[data-compare]').forEach(box => {
  const range = box.querySelector('.compare__range');
  const set = () => box.style.setProperty('--pos', range.value + '%');
  range.addEventListener('input', set);
  set();
});

// Carrusel de piezas
document.querySelectorAll('[data-carousel]').forEach(box => {
  const track = box.querySelector('.carousel__track');
  const dots = box.querySelectorAll('.carousel__dot');
  const total = track.children.length;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  let actual = 0, espera;
  const pintar = () => dots.forEach((d, i) => d.setAttribute('aria-current', i === actual));
  const ir = i => {
    actual = (i + total) % total;
    track.scrollTo({ left: actual * track.clientWidth, behavior: quieto.matches ? 'auto' : 'smooth' });
    pintar();
  };
  dots.forEach((d, i) => d.addEventListener('click', () => ir(i)));
  track.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    ir(actual + (e.key === 'ArrowRight' ? 1 : -1));
  });
  // al deslizar con el dedo, actualiza el puntito cuando se detiene
  track.addEventListener('scroll', () => {
    clearTimeout(espera);
    espera = setTimeout(() => { actual = Math.round(track.scrollLeft / track.clientWidth); pintar(); }, 120);
  }, { passive: true });
  addEventListener('resize', () => { track.scrollLeft = actual * track.clientWidth; });
});

// Equipo: tocar la foto muestra qué hace cada uno
const personas = [...document.querySelectorAll('.person')];
function abrirPersona(elegida) {
  personas.forEach(p => {
    const abierta = p === elegida;
    p.classList.toggle('is-open', abierta);
    p.querySelector('.person__toggle').setAttribute('aria-expanded', abierta);
  });
}
personas.forEach(p => p.querySelector('.person__toggle').addEventListener('click',
  () => abrirPersona(p.classList.contains('is-open') ? null : p)));
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  abrirPersona(null);
  if (document.activeElement.matches('.person__toggle')) document.activeElement.blur(); // sin marco naranja al cerrar
});

// Servicios: clic para desplegar la descripción (una a la vez)
const servicios = [...document.querySelectorAll('.services__list li')];
// en pantallas anchas cada columna es independiente: abrir uno no mueve el de al lado
const columnas = document.querySelectorAll('.services__list ul');
const dosColumnas = matchMedia('(min-width: 861px)');
const repartir = () => servicios.forEach((li, i) => columnas[dosColumnas.matches ? i % 2 : 0].append(li));
dosColumnas.addEventListener('change', repartir);
repartir();
servicios.forEach(li => li.querySelector('.services__item').addEventListener('click', () => {
  const abrir = !li.classList.contains('is-open');
  servicios.forEach(otro => {
    const abierto = abrir && otro === li;
    otro.classList.toggle('is-open', abierto);
    otro.querySelector('.services__item').setAttribute('aria-expanded', abierto);
  });
}));

// Enlaces de contacto
const links = {
  email: CONTACTO.email && 'mailto:' + CONTACTO.email,
  whatsapp: CONTACTO.whatsapp && 'https://wa.me/' + CONTACTO.whatsapp,
  instagram: CONTACTO.instagram && 'https://instagram.com/' + CONTACTO.instagram
};
document.querySelectorAll('[data-link]').forEach(a => {
  const href = links[a.dataset.link];
  if (href) a.href = href; else a.hidden = true;
});

// Formulario: envía el mensaje al correo del estudio (servicio FormSubmit).
// Si el envío falla, abre el correo del visitante como plan B.
const form = document.getElementById('form');
const note = form.querySelector('.form__note');
const submitBtn = form.querySelector('button[type="submit"]');

function mailtoFallback(f) {
  const asunto = encodeURIComponent('Contacto desde la web — ' + f.get('nombre'));
  const cuerpo = encodeURIComponent(f.get('mensaje') + '\n\n' + f.get('nombre') + '\n' + f.get('correo'));
  location.href = `mailto:${CONTACTO.email}?subject=${asunto}&body=${cuerpo}`;
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(form);
  const fields = [...form.querySelectorAll('input, textarea')];
  fields.forEach(el => el.removeAttribute('aria-invalid'));
  const bad = fields.filter(el => !el.value.trim() || (el.type === 'email' && !el.checkValidity()));
  if (bad.length) {
    bad.forEach(el => el.setAttribute('aria-invalid', 'true'));
    bad[0].focus();
    note.textContent = 'Revisa los campos marcados.';
    return;
  }
  if (!CONTACTO.email) {
    note.textContent = 'El envío aún no está configurado. Escríbenos por otro medio, ¡gracias!';
    return;
  }

  submitBtn.disabled = true;
  note.textContent = 'Enviando…';
  try {
    const res = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(CONTACTO.email), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        nombre: f.get('nombre'),
        correo: f.get('correo'),
        mensaje: f.get('mensaje'),
        _replyto: f.get('correo'),
        _subject: 'Contacto desde etiqdesign.co — ' + f.get('nombre'),
        _template: 'table',
        _captcha: 'false'
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || String(data.success) === 'false') throw new Error('envio');
    form.reset();
    note.textContent = '¡Gracias! Recibimos tu mensaje y te respondemos pronto.';
  } catch (err) {
    note.textContent = 'No pudimos enviarlo desde aquí. Se abrió tu correo para que lo envíes desde ahí, o escríbenos por WhatsApp.';
    mailtoFallback(f);
  } finally {
    submitBtn.disabled = false;
  }
});
