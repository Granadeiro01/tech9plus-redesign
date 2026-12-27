/* TECH 9+ whole-site prototype.
   State, language, router, the views, the request panel and the four-hat notes.
   The 3D scene lives in bancada.js; file measuring lives in medir.js. */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const WA = '351960431211', MAIL = 'geral@tech9plus.pt';
const small = () => innerWidth <= 820;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- state ---------- */
const D = {
  lang: 'pt', ruler: true, proc: 'cnc',
  hats: { c: false, t: false, u: false, m: false },
  cnc: { txt: 'Loulé 2 km', shape: 'seta', w: 460, w2: 240, mat: 'madeira', paint: 'nenhuma' },   // w for the long signs, w2 for the compact shapes
  laser: { txt: 'Loulé', shape: 'circulo', d: 95, mat: 'madeira' },
  art: { relief: false, level: 50, as: 'auto' },   // how a picture is read (as: auto, line or tone); the picture itself is never stored
  print: { h: 170, tw: .6, lb: 6, col: 'branco' },
  wiz: { step: 0, cat: '', desc: '', size: '', dims: '', where: '', qty: 1, via: 'whatsapp', name: '', contact: '', when: '' },
  fx: { proc: '', mat: '', thick: '', qty: 1, tol: '', when: '', notes: '' },
};
const S = JSON.parse(JSON.stringify(D));
let view = 'inicio', srvKey = 'cnc';
let B = null, cv = null, glFail = false, stageNow = '', heroPlayed = false;
let ART = null, OWN = null, artErr = '', ownErr = '', ownNote = false, adjOpen = false;   // the visitor's drawing and outline, as read in this browser: { name, src, ink, out } and { name, o, mm }
let wizFiles = [];   // photos and sketches attached to the guided request (names only leave the page)
let F = null;        // the file being checked: { name, bytes, r, unit, busy, err }

const t = (pt, en) => (S.lang === 'en' ? en : pt);
const nf = (x, d = 0) => x.toLocaleString(t('pt-PT', 'en-GB'), { minimumFractionDigits: d, maximumFractionDigits: d });
/* A dashed blank: a fact only the workshop can supply. Never filled with a guess. */
const pc = (pt = 'por\u00a0confirmar', en = 'to\u00a0confirm') => `<span class="pc" title="${t('A oficina ainda vai confirmar este dado', 'The workshop still has to confirm this')}">${t(pt, en)}</span>`;

/* ---------- content ---------- */
/* Line pictograms in the logo's own manner: a trace that ends in a round pad. */
const PIC = {
  placa: '<path d="M9 14h27l9 9-9 9H9zM15 23h14M24 32v13"/><circle class="pad" cx="24" cy="47" r="3.2"/>',
  logo: '<path d="M28 8a20 20 0 1 0 17.3 10M20 38l8-20 8 20M23 31h10"/><circle class="pad" cx="45.3" cy="18" r="3.2"/>',
  brinde: '<path d="M19 11h18v10a9 9 0 0 1-18 0zM28 30v14M19 44h18M19 15h-6M37 15h6"/><circle class="pad" cx="11" cy="15" r="3.2"/><circle class="pad" cx="45" cy="15" r="3.2"/>',
  maquete: '<path d="M6 44h42M11 44V30h9v14M24 44V15h10v29M38 44V25h8v19"/><circle class="pad" cx="50" cy="44" r="3.2"/>',
  peca: '<path d="M12 10h11v23h21v11H12z"/><circle class="pad" cx="17.5" cy="18" r="2.6"/><circle class="pad" cx="37" cy="38.5" r="2.6"/>',
  outra: '<path d="M10 28h12M22 28l9-11h13M22 28h22M22 28l9 11h13"/><circle class="pad" cx="9" cy="28" r="3.2"/><circle class="pad" cx="46" cy="17" r="3.2"/><circle class="pad" cx="46" cy="28" r="3.2"/><circle class="pad" cx="46" cy="39" r="3.2"/>',
};
const pic = (k) => `<svg class="pic" viewBox="0 0 56 56" aria-hidden="true">${PIC[k]}</svg>`;

/* What people come for, in their words. The machine is the small print. */
const CATS = [
  { k: 'placa', n: ['Placas e sinalética', 'Signs and wayfinding'],
    d: ['Setas de percurso, placas de porta, números de casa.', 'Trail arrows, door plates, house numbers.'],
    m: ['Fresadas em CNC, em madeira, MDF, acrílico ou alumínio.', 'CNC routed in wood, MDF, acrylic or aluminium.'],
    q: ['O que deve dizer a placa, e onde vai ficar?', 'What should the sign say, and where will it go?'],
    e: ['Por exemplo: seta de madeira com o texto «Praia 300 m», para pôr num poste.', 'For example: a wooden arrow reading “Beach 300 m”, to go on a post.'] },
  { k: 'logo', n: ['Logótipos e letras', 'Logos and lettering'],
    d: ['O seu logótipo ou o seu nome, gravado ou recortado.', 'Your logo or your name, engraved or cut out.'],
    m: ['Gravados ou cortados a laser, em acrílico, madeira ou MDF.', 'Laser engraved or cut, in acrylic, wood or MDF.'],
    q: ['Que logótipo ou texto é, e onde vai ser usado?', 'Which logo or text is it, and where will it be used?'],
    e: ['Por exemplo: o logótipo da loja em acrílico preto, para a parede atrás do balcão.', 'For example: the shop logo in black acrylic, for the wall behind the counter.'] },
  { k: 'brinde', n: ['Brindes e troféus', 'Gifts and trophies'],
    d: ['Peças gravadas para oferecer ou premiar.', 'Engraved pieces to give or to award.'],
    m: ['Gravados a laser, em acrílico, madeira ou MDF.', 'Laser engraved, in acrylic, wood or MDF.'],
    q: ['Que peça imagina, e o que deve ter gravado?', 'What piece do you have in mind, and what should be engraved on it?'],
    e: ['Por exemplo: 12 troféus em acrílico com o nome do torneio e o ano.', 'For example: 12 acrylic trophies with the tournament name and the year.'] },
  { k: 'maquete', n: ['Maquetes', 'Scale models'],
    d: ['De arquitetura e urbanismo, também em grande escala.', 'Architecture and urban models, large ones too.'],
    m: ['Impressas em 3D, em PLA ou resina.', '3D printed in PLA or resin.'],
    q: ['Maquete de quê, e a que escala?', 'A model of what, and at what scale?'],
    e: ['Por exemplo: maquete de uma moradia à escala 1:100, a partir das plantas em PDF.', 'For example: a 1:100 model of a house, from the PDF plans.'] },
  { k: 'peca', n: ['Peças à medida e protótipos', 'Custom parts and prototypes'],
    d: ['Um suporte, uma caixa, um encaixe, o primeiro protótipo.', 'A bracket, an enclosure, a fitting, the first prototype.'],
    m: ['Impressos em 3D ou fresados em CNC.', '3D printed or CNC routed.'],
    q: ['Para que serve a peça, e onde encaixa?', 'What is the part for, and where does it fit?'],
    e: ['Por exemplo: suporte de parede para um router, com 20 × 15 cm e dois furos.', 'For example: a wall bracket for a router, 20 × 15 cm, with two holes.'] },
  { k: 'outra', n: ['Outra coisa', 'Something else'],
    d: ['Não cabe em nenhuma? Conte-nos na mesma.', 'Doesn’t fit any of these? Tell us anyway.'],
    m: ['Dizemos-lhe se conseguimos fazer.', 'We’ll tell you whether we can make it.'],
    q: ['O que tem em mente?', 'What do you have in mind?'],
    e: ['Por exemplo: gravar um nome numa tábua de cozinha que já tenho.', 'For example: engraving a name on a chopping board I already own.'] },
];
const cat = (k) => CATS.find((c) => c.k === k);
const SIZES = [
  ['mao', 'Cabe na mão', 'Fits in a hand', 'até 10 cm', 'up to 10 cm'],
  ['livro', 'Como um livro', 'Like a book', 'cerca de 20 a 30 cm', 'about 20 to 30 cm'],
  ['braco', 'Como um braço', 'Like an arm', 'cerca de 60 a 70 cm', 'about 60 to 70 cm'],
  ['maior', 'Maior', 'Bigger', 'mais de 70 cm', 'over 70 cm'],
  ['nsei', 'Não sei', 'Not sure', '', ''],
];
const WHERE = [['dentro', 'Dentro de casa', 'Indoors'], ['fora', 'Na rua', 'Outdoors'], ['nsei', 'Não sei', 'Not sure']];
const VIA = [['whatsapp', 'WhatsApp', 'WhatsApp'], ['telefone', 'Chamada', 'Phone call'], ['email', 'Email', 'Email']];

/* name PT, name EN, plain line PT, plain line EN, dark text on its photo? */
const M = {
  madeira: ['Madeira', 'Wood', 'Quente e resistente. Na rua, precisa de verniz ou óleo.', 'Warm and tough. Outdoors it needs varnish or oil.', 1],
  mdf: ['MDF', 'MDF', 'Liso e económico. Só para interiores: incha com a água.', 'Smooth and cheap. Indoors only: water makes it swell.', 1],
  acrilico: ['Acrílico', 'Acrylic', 'Transparente ou de cor, com brilho. Risca com mais facilidade do que o vidro.', 'Clear or coloured, glossy. Scratches more easily than glass.', 0],
  aluminio: ['Alumínio', 'Aluminium', 'Leve e não enferruja. Aguenta a rua.', 'Light and rust-free. Fine outdoors.', 1],
  pla: ['PLA', 'PLA', 'O plástico mais comum na impressão 3D. Amolece com o calor: não é para deixar ao sol dentro do carro.', 'The most common 3D-printing plastic. It softens in heat: not for a car dashboard.', 1],
  resina: ['Resina', 'Resin', 'Detalhe muito fino e superfície lisa. Parte com mais facilidade.', 'Very fine detail and a smooth surface. More brittle.', 0],
};
const mn = (k) => t(M[k][0], M[k][1]);
const mu = (k) => `url(img/m-${k}.jpg)`;
/* A list in running text: only the first item keeps its capital (acronyms such as MDF keep theirs). */
const run = (a) => a.map((x, i) => (i && /^[A-ZÀ-Ú][a-zà-ú]/.test(x) ? x[0].toLowerCase() + x.slice(1) : x)).join(', ');
const mlist = (ks) => run(ks.map(mn));

const SRV = {
  cnc: {
    proc: 'cnc', t0: .08, img: 's-cnc.webp', cat: 'placa',
    name: ['Fresagem CNC', 'CNC routing'],
    alt: ['Fresa a abrir letras numa placa de madeira', 'A cutter carving letters into a wooden board'],
    short: ['Placas, sinalética e peças planas, com letras e formas abertas no material.', 'Signs, wayfinding and flat parts, with letters and shapes cut into the material.'],
    lead: ['Uma fresa abre o seu desenho em madeira, MDF, acrílico ou alumínio. É assim que se fazem placas com letras gravadas, sinalética e peças planas à medida.', 'A spinning cutter carves your design into wood, MDF, acrylic or aluminium. This is how signs with carved letters, wayfinding and flat custom parts are made.'],
    play: ['Ver a fresar', 'Watch it cut'],
    good: [['Placas e setas com letras gravadas', 'Signs and arrows with carved letters'], ['Sinalética', 'Wayfinding'], ['Peças planas cortadas à medida', 'Flat parts cut to size'], ['Gravação em relevo', 'Relief engraving']],
    need: [['Um desenho em vetores: SVG, DXF, AI ou PDF.', 'A vector drawing: SVG, DXF, AI or PDF.'], ['Ou uma fotografia ou um esboço com medidas. Ajudamos no desenho.', 'Or a photo, or a sketch with measurements. We help with the drawing.'], ['O material, e se a peça fica dentro ou fora.', 'The material, and whether the piece lives indoors or outdoors.']],
    mats: ['madeira', 'mdf', 'acrilico', 'aluminio'], files: 'SVG, DXF, AI, PDF',
    rows: () => [
      [t('Área útil da máquina', 'Machine work area'), pc()],
      [t('Espessura máxima', 'Maximum thickness'), pc()],
      [t('Detalhe mínimo', 'Smallest detail'), t('Os cantos interiores ficam arredondados com o raio da fresa. Fresa mais fina: ', 'Inside corners come out rounded to the cutter’s radius. Smallest cutter: ') + pc()],
      [t('Tolerância', 'Tolerance'), pc()],
    ],
  },
  laser: {
    proc: 'laser', t0: .08, img: 's-laser.webp', cat: 'logo',
    name: ['Corte e gravação a laser', 'Laser cutting and engraving'],
    alt: ['Cabeça de laser a gravar uma base redonda em madeira', 'A laser head engraving a round wooden coaster'],
    short: ['Logótipos, brindes e troféus, cortados ou gravados com muito detalhe.', 'Logos, gifts and trophies, cut or engraved in fine detail.'],
    lead: ['Um feixe de luz corta ou marca o material seguindo o seu desenho, com muito detalhe. Serve para logótipos, brindes, troféus e peças finas recortadas.', 'A beam of light cuts or marks the material along your design, in fine detail. Good for logos, gifts, trophies and thin cut-out parts.'],
    play: ['Ver a gravar', 'Watch it engrave'],
    good: [['Logótipos gravados', 'Engraved logos'], ['Brindes personalizados', 'Personalised gifts'], ['Troféus', 'Trophies'], ['Peças recortadas em acrílico, madeira ou MDF', 'Parts cut from acrylic, wood or MDF']],
    need: [['Para cortar, um desenho em vetores: SVG, DXF, AI ou PDF.', 'For cutting, a vector drawing: SVG, DXF, AI or PDF.'], ['Só tem uma imagem ou um esboço? Ajudamos no desenho.', 'Only have an image or a sketch? We help with the drawing.'], ['O material e o tamanho final.', 'The material and the finished size.']],
    mats: ['acrilico', 'madeira', 'mdf'], files: 'SVG, DXF, AI, PDF',
    rows: () => [
      [t('Área útil da máquina', 'Machine work area'), pc()],
      [t('Espessura máxima de corte', 'Maximum cutting thickness'), pc()],
      [t('Detalhe mínimo', 'Smallest detail'), t('O laser tira uma linha fina de material ao cortar. Largura dessa linha (kerf): ', 'The laser removes a thin line of material as it cuts. Width of that line (kerf): ') + pc()],
      [t('Tolerância', 'Tolerance'), pc()],
      [t('Outros materiais', 'Other materials'), t('Metal, couro e tecido: ', 'Metal, leather and fabric: ') + pc()],
    ],
  },
  'impressao-3d': {
    proc: 'print', t0: .3, img: 's-print.webp', cat: 'peca',
    name: ['Impressão 3D', '3D printing'],
    alt: ['Bico de impressora 3D a depositar camadas de uma jarra', 'A 3D printer nozzle laying down the layers of a vase'],
    short: ['Maquetes, protótipos e peças à medida, feitos camada a camada.', 'Models, prototypes and custom parts, built layer by layer.'],
    lead: ['A peça cresce camada a camada a partir de um modelo 3D. Serve para maquetes, protótipos e peças à medida, incluindo maquetes de grande escala.', 'The part grows layer by layer from a 3D model. Good for scale models, prototypes and custom parts, large models included.'],
    play: ['Ver a imprimir', 'Watch it print'],
    good: [['Maquetes de arquitetura e urbanismo', 'Architecture and urban models'], ['Protótipos', 'Prototypes'], ['Peças à medida', 'Custom parts'], ['Maquetes de grande escala', 'Large-scale models']],
    need: [['Um modelo 3D: STL, STEP, 3MF ou OBJ.', 'A 3D model: STL, STEP, 3MF or OBJ.'], ['Sem modelo? Uma fotografia ou um esboço com medidas chega para começar.', 'No model? A photo or a sketch with measurements is enough to start.'], ['Para que serve a peça: decide o material.', 'What the part is for: it decides the material.']],
    mats: ['pla', 'resina'], files: 'STL, STEP, 3MF, OBJ',
    rows: () => [
      [t('Volume de impressão', 'Build volume'), pc()],
      [t('Altura de camada', 'Layer height'), pc()],
      [t('Detalhe mínimo', 'Smallest detail'), t('A resina dá o detalhe mais fino. Parede mínima: ', 'Resin gives the finest detail. Minimum wall: ') + pc()],
      [t('Tolerância', 'Tolerance'), pc()],
      [t('Cores em stock', 'Colours in stock'), pc()],
    ],
  },
};

/* The four jobs on the live site. Places, years and permissions are the shop's to give. */
const JOBS = [
  { k: 'trilho', srv: 'cnc', cat: 'placa', n: ['Placas de trilho', 'Trail signs'],
    d: ['Seta e placas de percurso em madeira, com letras e marcas abertas em CNC.', 'A wooden arrow and trail boards, with letters and waymarks carved by CNC.'],
    img: 'rota.webp', w: 968, h: 296, alt: ['Seta de madeira com o texto Rota das Fontes aberto em CNC', 'Wooden arrow with the words Rota das Fontes carved by CNC'],
    box: 'aspect-ratio:16/8.2', pos: 'left:6%;top:50%;translate:0 -50%;width:87%', mat: 'madeira' },
  { k: 'maquete', srv: 'impressao-3d', cat: 'maquete', n: ['Maquete urbana', 'Neighbourhood model'],
    d: ['Maquete de arquitetura de um bairro, impressa em 3D a branco.', 'Architectural model of a neighbourhood, 3D printed in white.'],
    img: 'maquete.webp', w: 635, h: 348, alt: ['Maquete branca de um bairro, impressa em 3D', 'White 3D-printed model of a neighbourhood'],
    box: 'aspect-ratio:16/10', pos: 'left:9%;top:50%;translate:0 -50%;width:82%', mat: '' },
  { k: 'logo', srv: 'laser', cat: 'logo', n: ['Logótipo gravado', 'Engraved logo'],
    d: ['O logótipo de uma associação, a meio da gravação a laser.', 'An association’s logo, caught halfway through laser engraving.'],
    img: 'laser.webp', w: 473, h: 614, alt: ['Laser azul a gravar o logótipo de uma associação', 'Blue laser engraving an association’s logo'],
    box: 'aspect-ratio:16/10', pos: 'left:50%;top:3%;translate:-50% 0;height:94%;width:auto', mat: 'madeira' },
];

/* ---------- language ---------- */
function lang() {
  document.documentElement.lang = t('pt-PT', 'en');
  $$('[data-en]').forEach((e) => { e.dataset.pt ??= e.textContent; e.textContent = t(e.dataset.pt, e.dataset.en); });
  const b = $('#lang'); b.textContent = t('EN', 'PT'); b.lang = t('en', 'pt'); b.setAttribute('aria-label', t('Switch to English', 'Mudar para português'));
  $('#dlg-x').setAttribute('aria-label', t('Fechar', 'Close'));
  if (cv) cv.setAttribute('aria-label', t('Vista 3D da peça na bancada. Arraste para rodar.', '3D view of the piece on the bench. Drag to turn it.'));
  home(); wiz(); fxDraw(); panel(); jobs(); ficha(); hatsBox();
  if (view === 'servico') { srvDraw(); stage(); }   // the service page is rebuilt, so the bench goes back into it
  marks();
}

/* ---------- the 3D bench: one canvas, moved to whichever view is showing ---------- */
const FR = {
  hero: (w, h) => (small() ? { up: h * .04, fit: .9, vfit: .62, nx: 0, ny: 0 } : { r: Math.min(380, w * .24), up: h * .215, fit: .78, vfit: .34, nx: .38, ny: .02 }),
  estudio: (w, h) => (small() ? { fit: .88, vfit: .74, nx: 0, ny: 0 } : { r: $('#panel').offsetWidth + innerWidth * .042, up: h * .1 }),
  srv: (w, h) => (innerWidth <= 900 ? { fit: .86, vfit: .62, nx: 0, ny: 0 } : { up: h * .03, fit: .84, vfit: .52, nx: .04, ny: 0 }),
  fx: () => ({ fit: .8, vfit: .6, nx: 0, ny: 0 }),
};
const push = (p, hero) => B.piece(p, pieceOf(p, hero));
function fallback(host, name) {
  if (name === 'fx') return;
  const s = name === 'srv' ? SRV[srvKey] : name === 'estudio' && S.proc !== 'cnc' ? Object.values(SRV).find((x) => x.proc === S.proc) : null;
  const i = host.querySelector('img') || host.appendChild(new Image());
  i.src = 'img/' + (s ? s.img : 'rota.webp');
  i.alt = s ? t(...s.alt) : t(...JOBS[0].alt);
}
function stage() {
  const name = { inicio: 'hero', estudio: 'estudio', servico: 'srv', ficheiro: F && F.r && F.r.kind === '3d' && F.pos ? 'fx' : '' }[view];
  if (!name) return;
  const host = $(`[data-stage="${name}"]`);
  if (!host) return;
  if (!B) { if (glFail) fallback(host, name); return; }
  stageNow = name;
  if (cv.parentNode !== host) host.append(cv);
  B.ruler(name === 'estudio' ? S.ruler : true);
  B.size();
  if (name === 'hero') { push('cnc', true); if (heroPlayed || calm.matches) B.go('cnc'); else { heroPlayed = true; B.go('cnc', .3); } }
  if (name === 'estudio') { push(S.proc); B.go(S.proc); }
  if (name === 'srv') { const s = SRV[srvKey]; push(s.proc, true); B.go(s.proc, calm.matches ? undefined : s.t0); }
  if (name === 'fx') { B.piece('mesh', { pos: F.pos, up: F.r.up }); B.go('mesh'); }
}
/* Replace a block's HTML without losing the canvas that may be sitting inside it. */
function fill(host, html) {
  const had = cv && host.contains(cv);
  if (had) cv.remove();
  host.innerHTML = html;
  return had;
}

/* ---------- router: every view has its own address ---------- */
const VIEWS = ['inicio', 'ideia', 'ficheiro', 'estudio', 'trabalhos', 'ficha-tecnica', 'oficina', 'marca', 'revisao'];
function route(first) {
  const h = decodeURIComponent(location.hash.slice(1));
  const v = VIEWS.includes(h) ? h : SRV[h] ? 'servico' : 'inicio';
  view = v;
  if (v === 'servico') { srvKey = h; srvDraw(); }
  $$('.view').forEach((s) => { s.hidden = s.id !== 'v-' + v; });
  $$('#nav a').forEach((a) => (a.getAttribute('href') === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  menu(false);
  if (first !== true) { scrollTo(0, 0); const h1 = $('#v-' + v + ' h1'); if (h1) h1.focus({ preventScroll: true }); }
  if (v === 'estudio') panel();
  stage(); onScroll(); marks();
}
const onScroll = () => $('#top').classList.toggle('on', scrollY > 8);
function menu(open) {
  $('#top').classList.toggle('open', open);
  $('#burger').setAttribute('aria-expanded', open);
  document.body.style.overflow = open ? 'hidden' : '';
}

/* ---------- home ---------- */
function home() {
  $('#tiles').innerHTML = CATS.map((c) => `<a href="#ideia" data-cat="${c.k}">${pic(c.k)}<h3>${t(...c.n)}</h3><p>${t(...c.d)}</p><small>${t(...c.m)}</small></a>`).join('');
  $('#serv3').innerHTML = Object.entries(SRV).map(([k, s]) => `<a href="#${k}"><div class="bp"><img src="img/${s.img}" alt="${esc(t(...s.alt))}" loading="lazy" width="1000" height="860"></div><h3>${t(...s.name)}</h3><p>${t(...s.short)}</p><span class="lk">${t('Ver exemplos e números', 'See examples and numbers')}</span></a>`).join('');
  $('#mats').innerHTML = Object.keys(M).map((k) => `<li><i style="--c:${mu(k)}"></i><strong>${mn(k)}</strong><span>${t(M[k][2], M[k][3])}</span></li>`).join('');
  const h = $('#hero-txt');
  if (document.activeElement !== h) h.value = S.cnc.txt;
}

/* ---------- the request panel: one way out, used by every flow ---------- */
function env(host, o) {
  host.innerHTML = `<div class="env">
   <label class="fld"><span>${t('O seu pedido', 'Your request')}</span><textarea class="env-t" rows="9">${esc(o.text)}</textarea><small>${t('Pode alterar o texto antes de enviar.', 'You can change the text before sending.')}</small></label>
   ${o.files && o.files.length ? `<p class="hint">${t('Junte à conversa', 'Attach to the conversation')}: <b>${o.files.map(esc).join(', ')}</b></p>` : ''}
   <div class="act"><a class="go env-wa" target="_blank" rel="noopener">${t('Enviar por WhatsApp', 'Send on WhatsApp')}</a><button class="lk env-cp" type="button">${t('Copiar o pedido', 'Copy the request')}</button><a class="lk env-ml">${t('Enviar por email para', 'Email it to')} ${MAIL}</a></div>
   <p class="hint env-h" role="status">${t('Protótipo: nada é enviado a partir desta página. O WhatsApp e o email abrem na sua aplicação, com o texto já escrito.', 'Prototype: nothing is sent from this page. WhatsApp and email open in your own app, with the text already written.')}</p>
   <div class="depois" data-n="c|What happens next, said before I press send|in"><strong>${t('O que acontece a seguir', 'What happens next')}</strong><ol><li>${t('Uma pessoa da oficina lê o pedido. Se faltar alguma coisa, pergunta.', 'A person at the workshop reads the request and asks if anything is missing.')}</li><li>${t('Recebe o orçamento antes de se produzir seja o que for.', 'You get a quote before anything is made.')}</li><li>${t('Se aceitar, a data fica confirmada e a peça é feita.', 'If you accept, the date is confirmed and the piece is made.')}</li></ol><p>${t('Tempo de resposta', 'Reply time')}: ${pc()}</p></div></div>`;
  const ta = $('.env-t', host), say = (x) => { $('.env-h', host).textContent = x; };
  const fit = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 4 + 'px'; };
  const sync = () => {
    fit();
    $('.env-wa', host).href = `https://wa.me/${WA}?text=` + encodeURIComponent(ta.value);
    $('.env-ml', host).href = `mailto:${MAIL}?subject=${encodeURIComponent(o.subject)}&body=${encodeURIComponent(ta.value)}`;
  };
  ta.addEventListener('input', sync); sync();
  $('.env-cp', host).onclick = async () => {
    try { await navigator.clipboard.writeText(ta.value); say(t('Pedido copiado. Cole-o no WhatsApp ou num email.', 'Request copied. Paste it into WhatsApp or an email.')); }
    catch (e) { ta.focus(); ta.select(); say(t('Não foi possível copiar. O texto está selecionado: use Ctrl+C.', 'Could not copy. The text is selected: press Ctrl+C.')); }
  };
}
const hello = () => t('Olá TECH 9+.', 'Hello TECH 9+.');
/* Focus a field without yanking the page, unless the field is out of sight. */
function reveal(el) {
  const r = (el.closest('label') || el).getBoundingClientRect();
  el.focus({ preventScroll: true });
  if (r.top < 90 || r.bottom > innerHeight - 70) scrollTo(0, r.top + scrollY - 140);
}

/* ---------- “Tenho uma ideia”: four plain questions ---------- */
function guess() {
  const W = S.wiz, out = W.where === 'fora';
  const g = {
    placa: out ? ['Fresagem CNC em madeira com acabamento para exterior, ou em alumínio.', 'CNC routing in wood finished for outdoors, or in aluminium.'] : W.where === 'dentro' ? ['Fresagem CNC em madeira ou MDF.', 'CNC routing in wood or MDF.'] : ['Fresagem CNC. O material depende de a placa ficar dentro ou fora.', 'CNC routing. The material depends on whether the sign lives indoors or out.'],
    logo: out ? ['Corte a laser em acrílico, ou fresagem CNC em alumínio.', 'Laser cutting in acrylic, or CNC routing in aluminium.'] : ['Corte ou gravação a laser em acrílico, madeira ou MDF.', 'Laser cutting or engraving in acrylic, wood or MDF.'],
    brinde: ['Gravação a laser em madeira ou acrílico.', 'Laser engraving in wood or acrylic.'],
    maquete: ['Impressão 3D em PLA, ou em resina se o detalhe for muito fino.', '3D printing in PLA, or in resin where the detail is very fine.'],
    peca: ['Impressão 3D em PLA para testar a forma. CNC se tiver de ser em madeira, acrílico ou alumínio.', '3D printing in PLA to test the shape. CNC if it has to be wood, acrylic or aluminium.'],
    outra: ['Depende da peça. A oficina diz-lhe qual das três máquinas serve.', 'It depends on the piece. The workshop will tell you which of the three machines fits.'],
  }[W.cat];
  return g ? t(...g) : '';
}
function wizText() {
  const W = S.wiz, c = cat(W.cat), sz = SIZES.find((s) => s[0] === W.size), wh = WHERE.find((s) => s[0] === W.where), via = VIA.find((v) => v[0] === W.via);
  const L = [hello() + ' ' + t('Queria um orçamento.', 'I would like a quote.'), ''];
  if (c) L.push(t('O quê', 'What') + ': ' + t(...c.n));
  if (W.desc.trim()) L.push(t('Descrição', 'Description') + ': ' + W.desc.trim());
  if (sz && sz[0] !== 'nsei') L.push(t('Tamanho', 'Size') + ': ' + t(sz[1], sz[2]).toLowerCase() + (sz[3] ? ` (${t(sz[3], sz[4])})` : ''));
  if (W.dims.trim()) L.push(t('Medidas', 'Measurements') + ': ' + W.dims.trim());
  if (wh && wh[0] !== 'nsei') L.push(t('Onde fica', 'Where it goes') + ': ' + t(wh[1], wh[2]).toLowerCase());
  L.push(t('Quantidade', 'Quantity') + ': ' + (W.qty || 1));
  if (W.when.trim()) L.push(t('Para quando', 'Needed by') + ': ' + W.when.trim());
  if (wizFiles.length) L.push(t('Anexos', 'Attachments') + ': ' + wizFiles.map((f) => f.name).join(', '));
  L.push('', t('Nome', 'Name') + ': ' + W.name.trim(), t('Resposta por', 'Reply by') + ' ' + t(via[1], via[2]) + ': ' + W.contact.trim());
  return L.join('\n');
}
function wiz() {
  const W = S.wiz, c = cat(W.cat), host = $('#wiz');
  if (W.step > 0 && !c) W.step = 0;
  const names = [t('O quê', 'What'), t('Como é', 'Details'), t('Contacto', 'Contact'), t('Enviar', 'Send')];
  const prog = `<ol class="prog" aria-label="${t('Passos do pedido', 'Request steps')}" data-n="u|Steps, not a chat: no typing pauses, back at any time|ar">${names.map((n, i) => `<li class="${i < W.step ? 'done' : i === W.step ? 'now' : ''}"${i === W.step ? ' aria-current="step"' : ''}>${i < W.step ? `<button type="button" data-step="${i}">${n}</button>` : `<span>${n}</span>`}</li>`).join('')}</ol><p class="passo">${t('Passo', 'Step')} ${W.step + 1} ${t('de', 'of')} 4: ${names[W.step]}</p>`;
  const seg = (name, legend, opts, val, note = '') => `<fieldset${note}><legend>${legend}</legend><div class="seg">${opts.map((o) => `<label><input type="radio" name="${name}" value="${o[0]}"${o[0] === val ? ' checked' : ''}><span>${t(o[1], o[2])}</span></label>`).join('')}</div></fieldset>`;
  const back = (n) => `<button class="lk" type="button" data-step="${n}">${t('Voltar', 'Back')}</button>`;
  let body = '';
  if (W.step === 0) {
    body = `<h2>${t('O que quer fazer?', 'What do you want to make?')}</h2>${wizFiles.length ? `<p class="junto">${t('Junto ao pedido', 'Attached to the request')}: <b>${wizFiles.map((f) => esc(f.name)).join(', ')}</b></p>` : ''}
     <div class="cats" role="radiogroup" aria-label="${t('O que quer fazer?', 'What do you want to make?')}" data-n="c|Six things I might want, not four machines I have to know|ar">${CATS.map((x) => `<label><input type="radio" name="cat" value="${x.k}"${x.k === W.cat ? ' checked' : ''}>${pic(x.k)}<strong>${t(...x.n)}</strong><span>${t(...x.d)}</span></label>`).join('')}</div>
     <p class="err" role="alert" hidden></p>
     <div class="wnav"><button class="go" type="button" data-next>${t('Continuar', 'Continue')}</button><a class="lk" href="#ficheiro">${t('Já tenho um ficheiro', 'I already have a file')}</a></div>`;
  }
  if (W.step === 1) {
    body = `<h2>${t(...c.q)}</h2><div class="qs">
     <label class="fld"><span>${t('Conte por palavras suas', 'Tell us in your own words')}</span><textarea name="desc" rows="4">${esc(W.desc)}</textarea><small>${t(...c.e)}</small></label>
     ${seg('size', t('Que tamanho tem, mais ou menos?', 'Roughly how big is it?'), SIZES, W.size, ' data-n="c|Sizes by comparison. Nobody has a ruler to hand|ar"')}
     <div class="two"><label class="fld"><span>${t('Medidas, se as souber', 'Measurements, if you know them')}</span><input name="dims" value="${esc(W.dims)}" autocomplete="off"><small>${t('Opcional. Por exemplo: 40 × 12 cm.', 'Optional. For example: 40 × 12 cm.')}</small></label>
      <label class="fld"><span>${t('Quantas quer?', 'How many?')}</span><input name="qty" type="number" min="1" step="1" inputmode="numeric" value="${W.qty}"></label></div>
     ${seg('where', t('Onde vai ficar?', 'Where will it live?'), WHERE, W.where)}
     <div><span class="l">${t('Fotografia ou esboço', 'Photo or sketch')}<span>${t('opcional', 'optional')}</span></span><label class="file">${t('Juntar uma fotografia ou um esboço', 'Add a photo or a sketch')}<input type="file" id="wiz-file" multiple accept="image/*,.pdf"></label><ul class="fl" id="wiz-fl"></ul></div></div>
     <p class="err" role="alert" hidden></p>
     <div class="wnav"><button class="go" type="button" data-next>${t('Continuar', 'Continue')}</button>${back(0)}</div>`;
  }
  if (W.step === 2) {
    const mail = W.via === 'email';
    body = `<h2>${t('Como prefere que lhe respondam?', 'How would you like the reply?')}</h2><div class="qs">
     ${seg('via', t('Responder por', 'Reply by'), VIA, W.via, ' data-n="c|Answer me where I already am. Live site: a reply needs an email|ar"')}
     <div class="two"><label class="fld"><span>${t('O seu nome', 'Your name')}</span><input name="name" value="${esc(W.name)}" autocomplete="name"></label>
      <label class="fld"><span>${mail ? t('O seu email', 'Your email') : t('O seu telemóvel', 'Your mobile number')}</span><input name="contact" type="${mail ? 'email' : 'tel'}" value="${esc(W.contact)}" autocomplete="${mail ? 'email' : 'tel'}"></label></div>
     <label class="fld"><span>${t('Para quando precisa?', 'When do you need it?')}</span><input name="when" value="${esc(W.when)}" autocomplete="off"><small>${t('Opcional. Uma data, ou «sem pressa».', 'Optional. A date, or “no rush”.')}</small></label>
     <p class="junto">${t('Usamos estes dados apenas para responder ao seu pedido.', 'We only use these details to reply to your request.')}</p></div>
     <p class="err" role="alert" hidden></p>
     <div class="wnav"><button class="go" type="button" data-next>${t('Ver o resumo', 'See the summary')}</button>${back(1)}</div>`;
  }
  if (W.step === 3) {
    const sz = SIZES.find((s) => s[0] === W.size), wh = WHERE.find((s) => s[0] === W.where), via = VIA.find((v) => v[0] === W.via), no = t('Não indicado', 'Not given');
    const rows = [
      [t('O quê', 'What'), t(...c.n), 0], [t('Descrição', 'Description'), esc(W.desc), 1],
      [t('Tamanho', 'Size'), [sz ? t(sz[1], sz[2]) : '', esc(W.dims)].filter(Boolean).join(', ') || no, 1],
      [t('Onde fica', 'Where it goes'), wh ? t(wh[1], wh[2]) : no, 1], [t('Quantidade', 'Quantity'), W.qty, 1],
      [t('Anexos', 'Attachments'), wizFiles.length ? wizFiles.map((f) => esc(f.name)).join(', ') : t('Nenhum', 'None'), 1],
      [t('Resposta', 'Reply'), `${esc(W.name)}, ${t(via[1], via[2])} ${esc(W.contact)}`, 2], [t('Para quando', 'Needed by'), esc(W.when) || no, 2],
    ];
    body = `<h2>${t('Confirme e envie', 'Check and send')}</h2>
     <dl class="resumo" data-n="u|Every line can be changed. Live site: start again|ar">${rows.map((r) => `<dt>${r[0]}</dt><dd>${r[1]}</dd><dd><button type="button" data-step="${r[2]}" aria-label="${t('Alterar', 'Change')} ${r[0]}">${t('Alterar', 'Change')}</button></dd>`).join('')}</dl>
     <p class="sug"><strong>${t('O que provavelmente usaríamos', 'What we would probably use')}</strong> ${guess()} <small>${t('Sugestão automática. A oficina confirma no orçamento.', 'Automatic suggestion. The workshop confirms it in the quote.')}</small></p>
     <div id="wiz-env"></div>
     <div class="wnav">${back(2)}<button class="lk" type="button" data-reset>${t('Começar de novo', 'Start again')}</button></div>`;
  }
  host.innerHTML = prog + body;
  if (W.step === 1) wizList();
  if (W.step === 3) env($('#wiz-env'), { text: wizText(), subject: t('Pedido de orçamento', 'Quote request') + ': ' + t(...c.n), files: wizFiles.map((f) => f.name) });
}
function wizList() {
  const ul = $('#wiz-fl');
  if (ul) ul.innerHTML = wizFiles.map((f, i) => `<li><span>${esc(f.name)}</span><button type="button" data-rm="${i}">${t('Retirar', 'Remove')}</button></li>`).join('');
}
function wizAdd(list) { wizFiles = wizFiles.concat([...list]).slice(0, 8); wizList(); }
function wizGo(n) {
  S.wiz.step = n; wiz(); marks();
  const top = $('#wiz').getBoundingClientRect().top + scrollY - 96;
  if (scrollY > top) scrollTo(0, top);
  const h = $('#wiz h2'); h.tabIndex = -1; h.focus({ preventScroll: true });
}
function wizNext() {
  const W = S.wiz, err = $('#wiz .err');
  const fail = (msg, sel) => { err.textContent = msg; err.hidden = false; const f = sel && $(sel, $('#wiz')); if (f) reveal(f); };
  if (W.step === 0 && !W.cat) return fail(t('Escolha uma das seis opções para continuar.', 'Choose one of the six options to continue.'), '[name=cat]');
  if (W.step === 1 && !W.desc.trim()) return fail(t('Escreva uma frase sobre o que quer. Uma ideia geral chega.', 'Write a sentence about what you want. A rough idea is enough.'), '[name=desc]');
  if (W.step === 2) {
    if (!W.name.trim()) return fail(t('Falta o seu nome, para sabermos a quem responder.', 'Your name is missing, so we know who to answer.'), '[name=name]');
    const ok = W.via === 'email' ? /^\S+@\S+\.\S+$/.test(W.contact.trim()) : W.contact.replace(/\D/g, '').length >= 9;
    if (!ok) return fail(W.via === 'email' ? t('Esse email não parece completo. Exemplo: nome@exemplo.pt.', 'That email looks incomplete. Example: name@example.com.') : t('Esse número parece curto. Um telemóvel português tem 9 algarismos.', 'That number looks short. A Portuguese mobile has 9 digits.'), '[name=contact]');
  }
  wizGo(W.step + 1);
}
$('#wiz').addEventListener('input', (e) => {
  const i = e.target, W = S.wiz;
  if (i.id === 'wiz-file') { wizAdd(i.files); i.value = ''; return; }
  if (!i.name || !(i.name in W)) return;
  W[i.name] = i.name === 'qty' ? Math.max(1, Math.round(+i.value) || 1) : i.value;
  const err = $('#wiz .err'); if (err) err.hidden = true;
  if (i.name === 'via') { wiz(); marks(); $(`#wiz [name=via][value=${W.via}]`).focus(); }
});
$('#wiz').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.next !== undefined) wizNext();
  else if (b.dataset.step !== undefined) wizGo(+b.dataset.step);
  else if (b.dataset.rm !== undefined) { wizFiles.splice(+b.dataset.rm, 1); wizList(); }
  else if (b.dataset.reset !== undefined) { S.wiz = JSON.parse(JSON.stringify(D.wiz)); wizFiles = []; wizGo(0); }
});

/* ---------- “Tenho um ficheiro”: measured in the browser, never uploaded ---------- */
const UNIT3 = { mm: 1, cm: 10, in: 25.4 };
const PROCS = { print: ['Impressão 3D', '3D printing', ['pla', 'resina']], corte: ['Corte a laser', 'Laser cutting', ['acrilico', 'madeira', 'mdf']], gravacao: ['Gravação a laser', 'Laser engraving', ['acrilico', 'madeira', 'mdf']], cnc: ['Fresagem CNC', 'CNC routing', ['madeira', 'mdf', 'acrilico', 'aluminio']] };
const procsFor = (r) => (r.kind === '3d' ? ['print', 'cnc'] : r.kind === '2d' ? ['corte', 'gravacao', 'cnc'] : r.kind === 'img' ? ['gravacao', 'cnc', 'corte'] : ['print', 'corte', 'gravacao', 'cnc']);
const pl = (n, one, many) => nf(n) + ' ' + (n === 1 ? one : many);
const kb = (b) => (b >= 1048576 ? nf(b / 1048576, 1) + ' MB' : nf(Math.max(1, b / 1024), 0) + ' KB');
function sampleStl() {   // an L-shaped bracket, 60 × 40 × 30 mm, 14.25 cm³
  const P = [[0, 0], [60, 0], [60, 5], [5, 5], [5, 40], [0, 40]], Z = 30, T = [];
  for (const [a, b, c] of [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]]) { T.push([[...P[a], Z], [...P[b], Z], [...P[c], Z]]); T.push([[...P[a], 0], [...P[c], 0], [...P[b], 0]]); }
  P.forEach((p, i) => { const q = P[(i + 1) % P.length]; T.push([[...p, 0], [...q, 0], [...q, Z]]); T.push([[...p, 0], [...q, Z], [...p, Z]]); });
  const buf = new ArrayBuffer(84 + T.length * 50), dv = new DataView(buf);
  dv.setUint32(80, T.length, true);
  T.forEach((tri, i) => { let o = 84 + i * 50 + 12; for (const v of tri) for (const x of v) { dv.setFloat32(o, x, true); o += 4; } });
  return new File([buf], 'suporte-exemplo.stl', { type: 'model/stl' });
}
function sampleSvg() {   // a key tag, 80 × 30 mm, with one open line and one live text on purpose
  const s = '<svg xmlns="http://www.w3.org/2000/svg" width="80mm" height="30mm" viewBox="0 0 80 30"><rect x="0" y="0" width="80" height="30" rx="6"/><circle cx="9" cy="15" r="2.5"/><path d="M20 22H70"/><text x="20" y="17" font-size="8">TECH 9+</text></svg>';
  return new File([s], 'etiqueta-exemplo.svg', { type: 'image/svg+xml' });
}
async function inspect(file) {
  F = { file, name: file.name, bytes: file.size, busy: true, unit: 'mm', scale: 96, kind2: Medir.ext(file.name) === 'dxf' ? 'dxf' : 'svg' };
  S.fx.proc = ''; S.fx.mat = '';
  fxDraw();
  try {
    if (isPic(file)) {   // a picture: read it the way the studio will, and say what was seen
      const o = await Forma.open(file), k = Forma.ink(o.src, { level: .5 });
      let out = false; try { out = !!Forma.outline(o.src).poly; } catch (e) { console.warn(e); }
      F.pic = o.src;
      F.r = { kind: 'img', w: o.w0 || o.src.width, h: o.h0 || o.src.height, ground: k ? k.ground : 'paper', tone: !!(k && k.tone), blank: !k, closed: out };
    } else {
      const r = await Medir.file(file, 96);
      F.r = r;
      if (r.kind === '3d' && r.n <= 500000) F.pos = r.pos;
    }
  } catch (e) { console.warn(e); F.err = true; }
  F.busy = false;
  fxDraw(); marks();
  if (view === 'ficheiro') { const y = $('#fx').getBoundingClientRect().top + scrollY - 96; scrollTo({ top: y, behavior: calm.matches ? 'auto' : 'smooth' }); }
}
/* What we measured, as numbers in millimetres. */
function fxNums() {
  const r = F.r;
  if (r.kind === '3d') { const k = UNIT3[F.unit]; return { size: r.size.map((v) => v * k), vol: r.vol * k * k * k / 1000, area: r.area * k * k / 100 }; }
  const k = r.exact ? r.mmPer : F.kind2 === 'dxf' ? UNIT3[F.unit] : r.mmPer;
  return { w: r.w * k, h: r.h * k, len: r.len * k };
}
function fxText() {
  const r = F.r, X = S.fx, L = [hello() + ' ' + t('Queria um orçamento para este ficheiro.', 'I would like a quote for this file.'), '', t('Ficheiro', 'File') + `: ${F.name} (${kb(F.bytes)})`];
  if (r.kind === '3d') { const n = fxNums(); L.push(t('Medido no browser', 'Measured in the browser') + `: ${n.size.map((v) => nf(v, 1)).join(' × ')} mm; ${t('volume', 'volume')} ${nf(n.vol, 2)} cm³; ${t('área', 'surface')} ${nf(n.area, 1)} cm²; ${nf(r.n)} ${t('triângulos', 'triangles')}; ` + (r.open === null ? t('malha não verificada', 'mesh not checked') : r.open ? pl(r.open, t('aresta aberta', 'open edge'), t('arestas abertas', 'open edges')) : r.shared ? pl(r.shared, t('aresta com mais de duas faces', 'edge with more than two faces'), t('arestas com mais de duas faces', 'edges with more than two faces')) : t('malha fechada', 'closed mesh'))); }
  if (r.kind === 'img') L.push(t('Visto no browser', 'Seen in the browser') + `: ${t('imagem de', 'a picture of')} ${nf(r.w)} × ${nf(r.h)} px, ` + (r.ground === 'none' ? t('fotografia', 'a photograph') : r.tone ? t('com tons', 'with shading') : t('desenho a traço', 'a line drawing')) + (r.closed ? t(', com contorno fechado', ', with a closed outline') : ''));
  if (r.kind === '2d') { const n = fxNums(); L.push(t('Medido no browser', 'Measured in the browser') + `: ${nf(n.w, 1)} × ${nf(n.h, 1)} mm; ${t('comprimento de corte', 'cut length')} ${nf(n.len, 0)} mm; ${pl(r.closed, t('contorno fechado', 'closed contour'), t('contornos fechados', 'closed contours'))}, ${pl(r.open, t('aberto', 'open'), t('abertos', 'open'))}` + (r.exact ? '' : '; ' + t('escala assumida', 'scale assumed'))); }
  const p = PROCS[X.proc];
  if (p) L.push(t('Processo', 'Process') + ': ' + t(p[0], p[1]));
  L.push('Material: ' + (X.mat ? mn(X.mat) : t('recomendem-me', 'please recommend one')));
  if (r.kind !== '3d' && X.thick.trim()) L.push(t('Espessura', 'Thickness') + ': ' + X.thick.trim() + ' mm');
  L.push(t('Quantidade', 'Quantity') + ': ' + (X.qty || 1));
  if (X.tol.trim()) L.push(t('Tolerância', 'Tolerance') + ': ' + X.tol.trim());
  if (X.when.trim()) L.push(t('Para quando', 'Needed by') + ': ' + X.when.trim());
  if (X.notes.trim()) L.push(t('Notas', 'Notes') + ': ' + X.notes.trim());
  return L.join('\n');
}
function fxDraw() {
  const host = $('#fx');
  if (!F) {
    fill(host, `<div class="cols2"><div><h2>${t('O que verificamos', 'What we check')}</h2><ul class="lista"><li>${t('Imagens (PNG, JPG): tamanho, se é desenho ou fotografia, e se tem um contorno que sirva de forma. Vê-se logo numa peça.', 'Pictures (PNG, JPG): size, whether it is a drawing or a photograph, and whether it has an outline that can be the shape. You see it on a piece straight away.')}</li><li>${t('Ficheiros 3D (STL, OBJ): tamanho, volume, área e se a malha está fechada.', '3D files (STL, OBJ): size, volume, surface and whether the mesh is closed.')}</li><li>${t('Ficheiros 2D (SVG, DXF): tamanho real, comprimento de corte, contornos abertos e textos por converter.', '2D files (SVG, DXF): real size, cut length, open contours and text still to convert.')}</li><li>${t('STEP, 3MF, AI e PDF: aceitamos, mas só os abrimos na oficina.', 'STEP, 3MF, AI and PDF: accepted, but opened only at the workshop.')}</li></ul></div>
     <div><h2>${t('Antes de enviar', 'Before you send')}</h2><p>${t('As regras para preparar um ficheiro 2D ou 3D estão na ficha técnica, com o que cada máquina faz.', 'The rules for preparing a 2D or 3D file are on the spec sheet, with what each machine does.')}</p><a class="lk" href="#ficha-tecnica">${t('Ver a ficha técnica', 'See the spec sheet')}</a></div></div>`);
    return;
  }
  if (F.busy) { fill(host, `<p class="big">${t('A medir', 'Measuring')} ${esc(F.name)}…</p>`); return; }
  if (F.err) {
    fill(host, `<h2>${t('Não conseguimos ler', 'We could not read')} ${esc(F.name)}</h2><p class="big">${t('O ficheiro pode estar vazio ou danificado. Exporte-o de novo, ou envie-o tal como está: abrimo-lo na oficina.', 'The file may be empty or damaged. Export it again, or send it as it is: we will open it at the workshop.')}</p><div class="wnav"><button class="go" type="button" data-fx-ask>${t('Pedir orçamento na mesma', 'Request a quote anyway')}</button></div>`);
    return;
  }
  const r = F.r, X = S.fx, ps = procsFor(r);
  if (!ps.includes(X.proc)) { X.proc = r.kind === 'other' && /^(ai|pdf|dwg|eps)$/.test(Medir.ext(F.name)) ? 'corte' : ps[0]; X.mat = ''; }
  const row = (a, b) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`, li = (c, x) => `<li class="${c}">${x}</li>`;
  let see = '', tab = '', chk = '';
  if (r.kind === '3d') {
    const n = fxNums();
    see = F.pos && !glFail ? `<div class="ver"><div class="stage" data-stage="fx"></div></div>` : `<div class="ver none"><p>${F.pos ? t('Este browser não mostra 3D. As medidas ao lado estão certas.', 'This browser cannot show 3D. The measurements alongside are correct.') : t('Demasiado grande para pré-visualizar aqui. As medidas ao lado estão certas.', 'Too large to preview here. The measurements alongside are correct.')}</p></div>`;
    tab = row(t('Tamanho', 'Size'), n.size.map((v) => nf(v, 1)).join(' × ') + ' mm') + row('Volume', nf(n.vol, 2) + ' cm³') + row(t('Área de superfície', 'Surface area'), nf(n.area, 1) + ' cm²') + row(t('Triângulos', 'Triangles'), nf(r.n));
    chk = (r.open === null ? li('q', t('Malha grande demais para verificar aqui (mais de 250 000 triângulos).', 'Mesh too large to check here (over 250,000 triangles).'))
      : !r.open && !r.shared ? li('', t('Malha fechada, sem buracos.', 'Closed mesh, no holes.'))
      : (r.open ? li('w', pl(r.open, t('aresta aberta', 'open edge'), t('arestas abertas', 'open edges')) + t(': a malha tem buracos. Reparamo-la, mas o volume acima pode estar errado.', ': the mesh has holes. We can repair it, but the volume above may be wrong.')) : '')
        + (r.shared ? li('w', pl(r.shared, t('aresta onde se juntam', 'edge where'), t('arestas onde se juntam', 'edges where')) + t(' mais de duas faces. Convém corrigir antes de imprimir.', ' more than two faces meet. Worth fixing before printing.')) : ''))
      + li('q', `<label>${t('Este formato não guarda unidades. O modelo está em', 'This format stores no units. The model is in')} <select name="unit">${[['mm', 'mm'], ['cm', 'cm'], ['in', t('polegadas', 'inches')]].map((u) => `<option value="${u[0]}"${u[0] === F.unit ? ' selected' : ''}>${u[1]}</option>`).join('')}</select></label>`)
      + li('q', t('Cabe na máquina? Volume de impressão: ', 'Does it fit the machine? Build volume: ') + pc());
  } else if (r.kind === '2d') {
    const n = fxNums(), bw = r.box[2] || 1, bh = Math.max(r.box[3], bw / 12), pad = Math.max(bw, bh) * .01;
    see = `<div class="ver d2"><div class="des" style="--ar:${(bw / bh).toFixed(4)}"><span class="dim x"><i></i>${nf(n.w, 1)} mm<i></i></span><span class="dim y"><i></i><b>${nf(n.h, 1)} mm</b><i></i></span><svg class="desenho" viewBox="${r.box[0] - pad} ${r.box[1] - pad} ${bw + pad * 2} ${bh + pad * 2}" role="img" aria-label="${t('Desenho do ficheiro com as medidas reais', 'Drawing of the file with its real measurements')}"></svg></div>${r.open ? `<p class="leg"><i></i>${t('A tracejado: contornos abertos', 'Dashed: open contours')}</p>` : ''}</div>`;
    tab = row(t('Tamanho real', 'Real size'), `${nf(n.w, 1)} × ${nf(n.h, 1)} mm`) + row(t('Comprimento de corte', 'Cut length'), nf(n.len, 0) + ' mm') + row(t('Contornos fechados', 'Closed contours'), r.closed) + row(t('Contornos abertos', 'Open contours'), r.open);
    const dx = F.kind2 === 'dxf';
    chk = (r.exact ? li('', t('Escala certa: o ficheiro diz as unidades.', 'Scale is certain: the file states its units.'))
      : li('q', `<label>${t('O ficheiro não diz a escala. Usámos', 'The file does not state its scale. We used')} <select name="${dx ? 'unit' : 'scale'}">${(dx ? [['mm', '1 = 1 mm'], ['cm', '1 = 1 cm'], ['in', t('1 = 1 polegada', '1 = 1 inch')]] : [['96', '96 ppp (Inkscape, browsers)'], ['72', '72 ppp (Illustrator)'], ['90', t('90 ppp (Inkscape antigo)', '90 ppp (old Inkscape)')], ['mm', '1 = 1 mm']]).map((u) => `<option value="${u[0]}"${String(u[0]) === String(dx ? F.unit : F.scale) ? ' selected' : ''}>${u[1]}</option>`).join('')}</select></label>`))
      + (r.open ? li('w', `${r.open} ${t(r.open === 1 ? 'contorno aberto: a máquina segue a linha, mas não recorta uma peça.' : 'contornos abertos: a máquina segue as linhas, mas não recorta uma peça.', r.open === 1 ? 'open contour: the machine follows the line but cuts no part free.' : 'open contours: the machine follows the lines but cuts no part free.')}`) : li('', t('Todos os contornos estão fechados.', 'Every contour is closed.')))
      + (r.texts ? li('w', `${r.texts} ${t(r.texts === 1 ? 'texto por converter em curvas. Não entra no desenho nem nas medidas.' : 'textos por converter em curvas. Não entram no desenho nem nas medidas.', r.texts === 1 ? 'text still to convert to outlines. It is not in the drawing or the measurements.' : 'texts still to convert to outlines. They are not in the drawing or the measurements.')}`) : '')
      + (r.images ? li('w', `${r.images} ${t(r.images === 1 ? 'imagem: serve para gravar, não para cortar.' : 'imagens: servem para gravar, não para cortar.', r.images === 1 ? 'image: fine for engraving, not for cutting.' : 'images: fine for engraving, not for cutting.')}`) : '')
      + (r.uses ? li('q', `${r.uses} ${t('símbolos ou blocos que não medimos aqui.', 'symbols or blocks not measured here.')}`) : '')
      + (r.approx ? li('q', `${r.approx} ${t('curvas spline medidas por aproximação.', 'spline curves measured approximately.')}`) : '');
  } else if (r.kind === 'img') {
    const what = r.ground === 'none' ? t('Fotografia', 'Photograph') : r.tone ? t('Imagem com tons', 'Picture with shading') : t('Desenho a traço', 'Line drawing');
    see = `<div class="ver d2"><div class="des" style="--ar:${(r.w / r.h).toFixed(4)}"><span class="dim x"><i></i>${nf(r.w)} px<i></i></span><span class="dim y"><i></i><b>${nf(r.h)} px</b><i></i></span><canvas class="foto" role="img" aria-label="${t('A sua imagem', 'Your picture')}"></canvas></div></div>`;
    tab = row(t('Tamanho', 'Size'), `${nf(r.w)} × ${nf(r.h)} px`) + row(t('Lemos como', 'Read as'), what) + row(t('Fundo', 'Background'), r.ground === 'clear' ? t('Transparente', 'Clear') : r.ground === 'paper' ? t('Liso', 'Plain') : t('Sem fundo liso', 'No plain background'))
      + row(t('Gravação nítida até', 'Engraves sharply up to'), `${nf(Math.round(r.w / 10))} mm ${t('de largura', 'wide')}`);
    chk = (r.blank ? li('w', t('Não há nada para gravar: a imagem é toda da mesma cor.', 'There is nothing to engrave: the picture is all one colour.'))
        : li('', r.tone ? t('Serve para gravar. A laser fica em tons, como uma fotografia. Na fresa fica em linhas.', 'Fine for engraving. The laser burns it in tones, like a photograph. The router cuts it as lines.') : t('Serve para gravar: fica na peça tal como está desenhada.', 'Fine for engraving: it goes on the piece as it is drawn.')))
      + (r.closed ? li('', t('Tem um contorno fechado: pode ser a forma da peça.', 'It has a closed outline: it can be the shape of the piece.')) : li('q', t('Não tem um contorno que se possa seguir. Fica numa placa com as proporções da imagem, ou desenhamos nós o contorno.', 'It has no outline to follow. It goes on a board in the picture’s proportions, or we draw the outline ourselves.')))
      + li('q', t('Uma imagem não traz medidas. Diga-nos o tamanho que quer.', 'A picture carries no measurements. Tell us the size you want.'))
      + li('q', t('A largura nítida conta 10 pontos por milímetro, uma regra comum na gravação. Definição das máquinas da oficina: ', 'The sharp width counts 10 dots per millimetre, a common rule in engraving. Resolution of the workshop’s machines: ') + pc());
  } else {
    see = `<div class="ver none"><p>${t('Este formato só é aberto na oficina.', 'This format is opened only at the workshop.')}</p></div>`;
    tab = row(t('Formato', 'Format'), Medir.ext(F.name).toUpperCase() || '?') + row(t('Tamanho do ficheiro', 'File size'), kb(F.bytes));
    chk = li('q', t('Aqui lemos PNG, JPG, SVG, DXF, STL e OBJ. Este ficheiro segue com o pedido tal como está.', 'Here we read PNG, JPG, SVG, DXF, STL and OBJ. This file goes with the request as it is.'));
  }
  const p = PROCS[X.proc], flat = r.kind !== '3d';
  const had = fill(host, `<div class="fx"><div>${see}<p class="fname m">${esc(F.name)}, ${kb(F.bytes)}</p>${r.kind === '2d' && r.closed && !glFail ? `<button class="lk" type="button" data-fx-studio data-n="t|My outline as a piece on the bench, at its real width|b">${t('Ver esta forma como peça, no estúdio', 'See this shape as a piece, in the studio')}</button>` : ''}${r.kind === 'img' && !r.blank && !glFail ? `<div class="pic-go" data-n="c|My picture is a file too: one press and it is on a piece|b"><button class="lk" type="button" data-fx-art>${t('Ver a imagem gravada numa peça', 'See the picture engraved on a piece')}</button><button class="lk" type="button" data-fx-shape>${r.closed ? t('Ver a peça recortada com esta forma', 'See the piece cut to this shape') : t('Ver numa placa com as proporções da imagem', 'See it on a board in the picture’s proportions')}</button></div>` : ''}</div>
    <div><h2>${t('O que medimos', 'What we measured')}</h2><table class="med" data-n="t|Numbers I can check against my CAD before anyone quotes|ar"><tbody>${tab}</tbody></table><ul class="chk" data-n="t|The mistakes that cost a second trip, caught before sending|br">${chk}</ul></div></div>
   <form class="pedido" novalidate><h2>${t('O que quer fazer com ele?', 'What should we do with it?')}</h2><div class="qs">
    <fieldset><legend>${t('Processo', 'Process')}</legend><div class="seg">${ps.map((k) => `<label><input type="radio" name="proc" value="${k}"${k === X.proc ? ' checked' : ''}><span>${t(PROCS[k][0], PROCS[k][1])}</span></label>`).join('')}</div></fieldset>
    <div class="two"><label class="fld"><span>Material</span><select name="mat"><option value="">${t('Recomendem-me', 'Recommend one')}</option>${p[2].map((k) => `<option value="${k}"${k === X.mat ? ' selected' : ''}>${mn(k)}</option>`).join('')}</select></label>
     <label class="fld" data-n="t|An exact number. Live site: five buckets|r"><span>${t('Quantidade', 'Quantity')}</span><input name="qty" type="number" min="1" step="1" inputmode="numeric" value="${X.qty}"></label></div>
    <div class="two">${flat ? `<label class="fld"><span>${t('Espessura do material, em mm', 'Material thickness, in mm')}</span><input name="thick" inputmode="decimal" value="${esc(X.thick)}" autocomplete="off"><small>${t('Espessuras em stock: ', 'Thicknesses in stock: ')}${pc()}</small></label>` : ''}
     <label class="fld"><span>${t('Tolerância de que precisa', 'Tolerance you need')}</span><input name="tol" value="${esc(X.tol)}" autocomplete="off"><small>${t('Opcional. Por exemplo: ±0,2 mm nos furos. Tolerância da oficina: ', 'Optional. For example: ±0.2 mm on the holes. Workshop tolerance: ')}${pc()}</small></label>
     ${flat ? '' : `<label class="fld"><span>${t('Para quando precisa?', 'When do you need it?')}</span><input name="when" value="${esc(X.when)}" autocomplete="off"><small>${t('Opcional.', 'Optional.')}</small></label>`}</div>
    <div class="two">${flat ? `<label class="fld"><span>${t('Para quando precisa?', 'When do you need it?')}</span><input name="when" value="${esc(X.when)}" autocomplete="off"><small>${t('Opcional.', 'Optional.')}</small></label>` : ''}
     <label class="fld"><span>${t('Notas', 'Notes')}</span><input name="notes" value="${esc(X.notes)}" autocomplete="off"><small>${t('Opcional. Medidas críticas, faces que têm de ficar perfeitas, acabamento.', 'Optional. Critical dimensions, faces that must be perfect, finish.')}</small></label></div></div>
    <div class="wnav"><button class="go" type="button" data-fx-ask>${t('Pedir orçamento deste ficheiro', 'Request a quote for this file')}</button><button class="lk" type="button" data-fx-new>${t('Medir outro ficheiro', 'Measure another file')}</button></div></form>`);
  if (r.kind === '2d') $('.desenho', host).append(r.draw);
  if (r.kind === 'img') { const c = $('.foto', host); c.width = F.pic.width; c.height = F.pic.height; c.getContext('2d').drawImage(F.pic, 0, 0); }
  if (r.kind === '3d' || had) stage();
}
$('#fx').addEventListener('input', (e) => {
  const i = e.target, X = S.fx;
  if (i.name === 'unit') {   // re-read the same numbers in another unit; the 3D piece is rebuilt at the new size
    F.unit = i.value;
    if (F.r.kind === '3d' && F.pos) { const k = UNIT3[F.unit]; F.pos = k === 1 ? F.r.pos : F.r.pos.map((v) => v * k); }
    fxDraw(); marks(); $('#fx [name=unit]').focus(); return;
  }
  if (i.name === 'scale') { F.scale = i.value; try { const r = Medir.svg(F.r.text, i.value === 'mm' ? 'mm' : +i.value); r.text = F.r.text; F.r = r; } catch (x) { console.warn(x); } fxDraw(); marks(); $('#fx [name=scale]').focus(); return; }
  if (!(i.name in X)) return;
  X[i.name] = i.name === 'qty' ? Math.max(1, Math.round(+i.value) || 1) : i.value;
  if (i.name === 'proc') { X.mat = ''; fxDraw(); marks(); $(`#fx [name=proc][value=${X.proc}]`).focus(); }
});
$('#fx').addEventListener('click', (e) => {
  if (e.target.closest('[data-fx-ask]')) ask('ficheiro');
  if (e.target.closest('[data-fx-new]')) $('#fx-file').click();
  if (e.target.closest('[data-fx-art]') && F && F.file) { location.hash = '#estudio'; artFrom(F.file); }
  if (e.target.closest('[data-fx-shape]') && F && F.file) { location.hash = '#estudio'; ownFrom(F.file); }
  if (e.target.closest('[data-fx-studio]') && F && F.file) { const mm = Math.round(fxNums().w); location.hash = '#estudio'; ownFrom(F.file, F.r, mm); }
});
$('#fx-file').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) inspect(f); });
/* The example fish as a PNG on white: the way a picture usually arrives. */
async function samplePic() {
  const o = await Forma.open(sampleArt()), c = document.createElement('canvas'); c.width = 960; c.height = Math.round(960 * o.src.height / o.src.width);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(o.src, 0, 0, c.width, c.height);
  return new File([await new Promise((ok) => c.toBlob(ok, 'image/png'))], t('peixe-exemplo.png', 'example-fish.png'), { type: 'image/png' });
}
$$('[data-ex]').forEach((b) => { b.onclick = () => (b.dataset.ex === 'img' ? samplePic().then(inspect, (e) => console.warn(e)) : inspect(b.dataset.ex === 'stl' ? sampleStl() : sampleSvg())); });

/* ---------- studio: draw the piece, see it made ---------- */
const PL = { cnc: ['Ver a fresar', 'Watch it cut'], laser: ['Ver a gravar', 'Watch it engrave'], print: ['Ver a imprimir', 'Watch it print'] };
const COL = { branco: ['Branco', 'White', '#f2f1ec'], azul: ['Azul', 'Blue', '#2a86dc'], navy: ['Marinho', 'Navy', '#0d426c'], preto: ['Preto', 'Black', '#26272b'], laranja: ['Laranja', 'Orange', '#ff7a3d'] };
/* Example rates only. The workshop sets the real ones. */
const RATE = { madeira: .030, mdf: .018, acrilico: .052, aluminio: .085 };
/* The shapes a flat piece can take. The arrow and the board come from the workshop's own jobs;
   "livre" is an outline traced from a file the visitor brings. box and d draw the small picture on the button. */
const SHP = {
  seta: { n: ['Seta', 'Arrow'], noun: ['Placa em seta', 'Arrow sign'], box: '0 0 100 31', d: 'M1 1H80L99 15.5L80 30H1Z' },
  placa: { n: ['Placa', 'Board'], noun: ['Placa', 'Sign'], box: '0 0 100 31', d: 'M1 1H99V30H1Z' },
  oval: { n: ['Oval', 'Oval'], noun: ['Placa oval', 'Oval sign'], box: '0 0 100 66', d: 'M1 33A49 32 0 1 0 99 33A49 32 0 1 0 1 33Z' },
  quadrado: { n: ['Quadrado', 'Square'], noun: ['Peça quadrada', 'Square piece'], box: '0 0 100 100', d: 'M2 2H98V98H2Z' },
  circulo: { n: ['Círculo', 'Circle'], noun: ['Peça redonda', 'Round piece'], box: '0 0 100 100', d: 'M2 50A48 48 0 1 0 98 50A48 48 0 1 0 2 50Z' },
  coracao: { n: ['Coração', 'Heart'], noun: ['Coração', 'Heart'] },
  livre: { n: ['A minha', 'Mine'], noun: ['Peça com forma própria', 'Custom-shaped piece'] },
};
const SHAPES_OF = { cnc: ['seta', 'placa', 'oval', 'quadrado', 'circulo', 'coracao'], laser: ['circulo', 'quadrado', 'placa', 'oval', 'coracao'] };
/* Pictures first: PNG and JPEG are what most people have. Named one by one as well as by kind, for file choosers that go by extension. */
const PICS = 'image/png,image/jpeg,image/webp,image/gif,image/bmp,.png,.jpg,.jpeg,.jfif,.webp,.gif,.bmp', ACC_ART = PICS + ',image/*,.svg', ACC_OWN = PICS + ',image/*,.svg,.dxf';
const NOT_DRAWN = /\.(pdf|ai|eps|psd|cdr)$/i, RARELY_DRAWN = /\.(heic|heif|tiff?|raw|cr2|nef|dng)$/i;
const isPic = (f) => /^image\/(png|jpe?g|pjpeg|webp|gif|bmp|x-ms-bmp|avif|heic|heif)$/.test(f.type) || /\.(png|jpe?g|jfif|webp|gif|bmp|avif|heic|heif)$/i.test(f.name || '');
const wide = (s) => !!Bancada.SIGN[s];   // long signs keep their own width, apart from the compact shapes
const artOpt = () => ({ relief: S.art.relief, level: S.art.level / 100, as: S.art.as });
/* The shape in use. "livre" only counts while an outline is loaded. */
const shapeNow = (p) => (S[p].shape === 'livre' && !OWN ? (p === 'cnc' ? 'quadrado' : 'circulo') : S[p].shape);
/* What the bench is asked to make. The home page and the service pages show the workshop's own pieces, with the visitor's words;
   the studio shows the visitor's piece. */
function pieceOf(p, hero) {
  if (p === 'print') return S.print;
  const s = S[p], sh = shapeNow(p);
  if (hero) return { ...s, shape: p === 'laser' ? 'circulo' : wide(sh) ? sh : 'seta', art: null, own: null };
  return { ...s, shape: sh, w: wide(sh) ? s.w : s.w2, art: ART ? ART.ink : null, own: OWN ? OWN.o : null };
}
const h1Of = () => (S.proc === 'print' ? ['Imprimimos a sua peça em Loulé.', 'We print your part in Loulé.']
  : S.proc === 'laser' ? ['Gravamos a sua peça a laser em Loulé.', 'We laser-engrave your piece in Loulé.']
  : wide(shapeNow('cnc')) || shapeNow('cnc') === 'oval' ? ['Fresamos a sua placa em Loulé.', 'We carve your sign in Loulé.'] : ['Fresamos a sua peça em Loulé.', 'We carve your piece in Loulé.']);
function facts() {
  const p = S[S.proc];
  if (S.proc === 'print') return { name: t('Jarra em PLA', 'Vase in PLA'), dim: `${p.h} mm × Ø 105 mm`, eur: 7 + p.h * .075, extra: t(...COL[p.col]).toLowerCase(), files: [] };
  const cnc = S.proc === 'cnc', q = pieceOf(S.proc), sh = q.shape, [w, h] = Bancada.dims(q, cnc ? q.w : q.d), cm2 = w * h / 100;
  const txt = p.txt.trim(), bits = [];
  if (txt) bits.push(`“${txt}”`);
  if (ART) bits.push((ART.pasted ? t('o desenho que colei no estúdio', 'the drawing I pasted into the studio') : t('desenho do ficheiro ', 'drawing from the file ') + ART.name) + (ART.ink.tone ? t(' (com tons, como fotografia)', ' (in tones, as a photograph)') : '') + (S.art.relief ? t(' (em relevo: grava-se o fundo)', ' (in relief: the ground is engraved away)') : ''));
  const plain = sh === 'livre' && OWN.plain;   // a board in the picture's proportions, not an outline traced from it
  if (sh === 'livre' && !plain) bits.push(t('contorno pelo ficheiro ', 'outline from the file ') + OWN.name);
  if (cnc && p.paint !== 'nenhuma' && (txt || ART)) bits.push(t('gravação pintada a ', 'engraving painted ') + (p.paint === 'branco' ? t('branco', 'white') : t('preto', 'black')));
  return {
    name: (plain ? t('Placa com as proporções da imagem', 'Board in the picture’s proportions') : t(...SHP[sh].noun)) + t(' em ', ' in ') + mn(p.mat).toLowerCase() + (cnc ? '' : t(', gravação a laser', ', laser engraved')),
    dim: (sh === 'circulo' ? `Ø ${w}` : `${w} × ${h}`) + ` × ${cnc ? 18 : 6} mm`,
    eur: cnc ? 14 + cm2 * RATE[p.mat] * 1.35 + txt.replace(/\s/g, '').length * .7 + (ART ? 9 : 0) + (p.paint === 'nenhuma' ? 0 : 6) : 6 + cm2 * RATE[p.mat] * 2.2 + (ART ? 3 : 0),
    extra: bits.join('; ') || t('sem gravação', 'nothing engraved'),
    files: [...new Set([ART && (ART.pasted ? t('o desenho colado', 'the pasted drawing') : ART.name), sh === 'livre' && OWN.name].filter(Boolean))],
  };
}
function panel() {
  const p = S[S.proc], pr = S.proc;
  const seg = (n, l, o, v) => `<fieldset><legend>${l}</legend><div class="seg">${o.map(([k, x]) => `<label><input type="radio" name="${n}" value="${k}"${k === v ? ' checked' : ''}><span>${x}</span></label>`).join('')}</div></fieldset>`;
  const sw = (n, l, o, v) => `<fieldset><legend>${l}</legend><div class="sw">${o.map(([k, x, c]) => `<label><input type="radio" name="${n}" value="${k}"${k === v ? ' checked' : ''}><i style="--c:${c}"></i>${x}</label>`).join('')}</div></fieldset>`;
  const sl = (n, l, a, b, st, v, u) => `<div><label class="l" for="i-${n}">${l}</label><div class="sl"><input type="range" id="i-${n}" name="${n}" min="${a}" max="${b}" step="${st}" value="${v}" data-u="${u}"><output></output></div></div>`;
  const tx = (v, m) => `<div><label class="l" for="i-txt">${t('Texto', 'Text')}<span class="m" id="cnt">${v.length}/${m}</span></label><input class="txt" type="text" id="i-txt" name="txt" maxlength="${m}" value="${esc(v)}" autocomplete="off" spellcheck="false"></div>`;
  const icon = (box, d) => `<svg viewBox="${box}" aria-hidden="true"><path d="${d}"/></svg>`;
  const shapes = () => {
    const ks = SHAPES_OF[pr], now = shapeNow(pr), span = 4 - ks.length % 4;
    const tile = (k) => { const o = k === 'coracao' ? Forma.heart() : null; return `<label><input type="radio" name="shape" value="${k}"${k === now ? ' checked' : ''}><span>${o ? icon(`0 0 100 ${(o.ar * 100).toFixed(1)}`, Forma.pathOf(o)) : icon(SHP[k].box, SHP[k].d)}${t(...SHP[k].n)}</span></label>`; };
    const mine = OWN
      ? `<label class="own" style="grid-column:span ${span}"><input type="radio" name="shape" value="livre"${now === 'livre' ? ' checked' : ''}><span>${icon(`0 0 100 ${(OWN.o.ar * 100).toFixed(1)}`, Forma.pathOf(OWN.o))}${t('A minha forma', 'My own shape')}</span></label>`
      : `<label class="own add" style="grid-column:span ${span}"><input type="file" id="own-file" accept="${ACC_OWN}"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg><b>${t('A minha forma', 'My own shape')}<small>PNG, JPG, SVG</small></b></span></label>`;
    return `<fieldset data-n="c|Not only signs: a square, a circle, a heart, or the outline of my own drawing|l"><legend>${t('Forma', 'Shape')}</legend><div class="shp">${ks.map(tile).join('')}${mine}</div>`
      + (OWN ? `<p class="mine" data-n="t|My SVG or DXF outline becomes the piece, at the width the file states|l"><span>${esc(OWN.name)}</span><label class="lk">${t('Trocar', 'Replace')}<input type="file" id="own-file" accept="${ACC_OWN}"></label><button class="lk" type="button" data-own="x">${t('Retirar', 'Remove')}</button></p>${OWN.mm ? `<p class="mine2">${t('Largura no ficheiro', 'Width in the file')}: ${nf(OWN.mm)} mm</p>` : ''}${ownNote ? `<p class="nota" role="status">${t('Esta imagem não tem um contorno que se possa seguir. Ficou uma placa com as proporções da imagem, e a imagem gravada nela.', 'This picture has no outline to follow. It became a board in the picture’s proportions, with the picture engraved on it.')}</p>` : ''}` : '')
      + `<p class="err" id="own-err" role="alert"${ownErr ? '' : ' hidden'}>${ownErr ? WHY[ownErr]() : ''}</p></fieldset>`;
  };
  const art = () => (ART
    ? `<div class="art" data-n="c|My own drawing, cut into the piece in front of me before I ask|l"><span class="l">${t('Desenho', 'Drawing')}</span>
       <div class="chip"><canvas id="art-th" width="96" height="96" aria-hidden="true"></canvas><p><b>${esc(ART.name)}</b><span id="art-say"></span></p><button class="lk" type="button" data-art="x">${t('Retirar', 'Remove')}</button></div>
       <div class="art-acts">${ART.out ? `<button class="lk" type="button" data-art="shape">${t('Recortar a peça com esta forma', 'Cut the piece to this shape')}</button>` : ''}<button class="lk" type="button" data-art="adj" aria-expanded="${adjOpen}" aria-controls="art-adj">${t('Ajustar', 'Adjust')}</button></div>
       <div class="adj" id="art-adj"${adjOpen ? '' : ' hidden'}><div class="seg duo">${[['line', t('Só traço', 'Line work')], ['tone', t('Com tons', 'With tones')]].map(([k, x]) => `<label><input type="radio" name="as" value="${k}"${ART.ink.tone === (k === 'tone') ? ' checked' : ''}><span>${x}</span></label>`).join('')}</div>
       <div class="seg duo">${[[0, t('Gravar o desenho', 'Engrave the drawing')], [1, t('Gravar o fundo', 'Engrave the ground')]].map(([k, x]) => `<label><input type="radio" name="relief" value="${k}"${+S.art.relief === k ? ' checked' : ''}><span>${x}</span></label>`).join('')}</div>
       ${ART.ink.plain ? '' : sl('level', ART.ink.tone ? t('Mais claro ou mais escuro', 'Lighter or darker') : t('Quanto do desenho se grava', 'How much of it is engraved'), 0, 100, 5, S.art.level, '%')}</div>
       <p class="err" id="art-err" role="alert"${artErr ? '' : ' hidden'}>${artErr ? WHY[artErr]() : ''}</p></div>`
    : `<div class="art" data-n="c|My own drawing, cut into the piece in front of me before I ask|l"><div class="file add"><label for="art-file"><b>${t('Juntar um desenho', 'Add a drawing')}</b><span>${small() ? t('PNG, JPG, SVG, ou a fotografia de um esboço', 'PNG, JPG, SVG, or a photo of a sketch') : t('PNG, JPG, SVG. Largue ou cole aqui.', 'PNG, JPG, SVG. Drop or paste here.')}</span></label><input type="file" id="art-file" accept="${ACC_ART}"><button class="lk" type="button" data-art="ex" aria-label="${t('Experimentar com um desenho de exemplo', 'Try it with an example drawing')}">${t('Exemplo', 'Example')}</button></div><p class="err" id="art-err" role="alert"${artErr ? '' : ' hidden'}>${artErr ? WHY[artErr]() : ''}</p></div>`);
  let h = '';
  if (pr === 'cnc') {
    const big = wide(shapeNow('cnc'));
    h = tx(p.txt, 22) + shapes() + art() + (big ? sl('w', t('Largura', 'Width'), 200, 800, 10, p.w, 'mm') : sl('w2', t('Largura', 'Width'), 60, 600, 5, p.w2, 'mm'))
      + sw('mat', 'Material', ['madeira', 'mdf', 'acrilico', 'aluminio'].map((k) => [k, mn(k), mu(k)]), p.mat)
      + seg('paint', t('Gravação', 'Engraving'), [['nenhuma', t('Ao natural', 'Left bare')], ['branco', t('A branco', 'White')], ['preto', t('A preto', 'Black')]], p.paint);
  }
  if (pr === 'laser') h = tx(p.txt, 22) + shapes() + art() + sl('d', shapeNow('laser') === 'circulo' ? t('Diâmetro', 'Diameter') : t('Largura', 'Width'), 40, 300, 5, p.d, 'mm') + sw('mat', 'Material', ['madeira', 'mdf', 'acrilico'].map((k) => [k, mn(k), mu(k)]), p.mat);
  if (pr === 'print') h = sl('h', t('Altura', 'Height'), 90, 240, 5, p.h, 'mm') + sl('tw', t('Torção', 'Twist'), 0, 1.5, .05, p.tw, '×') + sl('lb', t('Gomos', 'Lobes'), 3, 12, 1, p.lb, '') + sw('col', t('Cor', 'Colour'), Object.entries(COL).map(([k, c]) => [k, t(c[0], c[1]), c[2]]), p.col)
    + `<a class="lk" href="#ficheiro">${t('Tenho o meu modelo 3D (STL, OBJ)', 'I have my own 3D model (STL, OBJ)')}</a>`;
  $('#ctl').innerHTML = h;
  $$('#ctl .sl input').forEach(slide);
  thumb();
  paint();
}
/* The small picture beside the file name: the part that will be cut, in burnt brown on pine. */
function thumb() {
  const c = $('#art-th'); if (!c || !ART) return;
  const x = c.getContext('2d'), k = Math.min(80 / ART.ink.w, 80 / ART.ink.h), w = ART.ink.w * k, h = ART.ink.h * k;
  const o = document.createElement('canvas'); o.width = o.height = 96;
  const ox = o.getContext('2d'); ox.imageSmoothingQuality = 'high'; ox.drawImage(ART.ink.canvas, (96 - w) / 2, (96 - h) / 2, w, h);
  ox.globalCompositeOperation = 'source-in'; ox.fillStyle = '#4a2c12'; ox.fillRect(0, 0, 96, 96);
  x.fillStyle = '#f1cb92'; x.fillRect(0, 0, 96, 96); x.drawImage(o, 0, 0);
  $('#art-say').textContent = ART.ink.tone ? (S.proc === 'laser' ? t('Gravado em tons, como uma fotografia', 'Burnt in tones, like a photograph') : t('Gravado em linhas, mais largas no escuro', 'Cut as lines, wider where it is darker'))
    : S.art.relief ? t('Fica em relevo', 'Left standing in relief') : t('Fica gravado na peça', 'Engraved on the piece');
}
function slide(i) {
  const f = (i.value - i.min) / (i.max - i.min), b = i.parentNode;
  b.style.setProperty('--p', f * 100 + '%'); b.style.setProperty('--q', f * 92 + 'px');
  b.lastElementChild.textContent = nf(+i.value, i.step < 1 ? 2 : 0) + (i.dataset.u ? ' ' + i.dataset.u : '');
}
function paint() {
  const f = facts();
  $('#eur').textContent = Math.round(f.eur) + ' €'; $('#dim').textContent = f.dim;
  $('#est-h1').textContent = t(...h1Of()); $('#play').textContent = t(...PL[S.proc]);
  $('#rule').setAttribute('aria-pressed', S.ruler);
  $('#panel').setAttribute('aria-label', t('Desenhar a peça', 'Design the piece'));
  $$('.tabs [role=tab]').forEach((b) => { const on = b.dataset.p === S.proc; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
}
function edited() { if (B && stageNow === 'estudio') { B.finish(); push(S.proc); } paint(); }
/* After a file arrives: redraw the piece, and bring the bench over first if it was showing the 3D print. */
function shown(moved) { if (moved && B && stageNow === 'estudio') { push(S.proc); B.go(S.proc); paint(); } else edited(); }
function pick(proc, at) { S.proc = proc; artErr = ownErr = ''; panel(); marks(); if (B && stageNow === 'estudio') { push(proc); B.go(proc, calm.matches ? undefined : at); } else if (glFail) stage(); }
/* Redraw the panel after a change that alters which controls it holds, and put the keyboard back where it was. */
function repanel(fallback) {
  const a = document.activeElement, inside = !!a && $('#ctl').contains(a), caret = inside && a.id === 'i-txt' ? [a.selectionStart, a.selectionEnd] : null;
  const same = !inside ? '' : a.id && a.type !== 'file' ? '#' + a.id : a.type === 'radio' ? `[name=${a.name}]:checked` : a.dataset.art ? `[data-art=${a.dataset.art}]` : a.dataset.own ? `[data-own=${a.dataset.own}]` : '';
  panel(); marks();
  if (!inside) return;   // focus was elsewhere: leave it there
  const el = (same && $('#ctl ' + same)) || (fallback && $('#ctl ' + fallback));
  if (el) { el.focus({ preventScroll: true }); if (caret && el.id === 'i-txt') el.setSelectionRange(...caret); }
}

/* A picture to cut into the piece. It stays in the browser: only its name goes into the request. */
const WHY = {
  fmt: () => t('Este tipo de ficheiro não se desenha num browser. Exporte-o como PNG ou SVG; ou envie-o com o pedido, e abrimo-lo na oficina.', 'A browser cannot draw this kind of file. Export it as PNG or SVG; or send it with the request, and we open it at the workshop.'),
  open: () => t('Não conseguimos abrir este ficheiro como imagem. Se é um PNG ou um JPG, pode estar danificado: guarde-o de novo e volte a tentar.', 'We could not open this file as a picture. If it is a PNG or a JPG, it may be damaged: save it again and retry.'),
  blank: () => t('Não há nada para gravar nesta imagem: é toda da mesma cor.', 'There is nothing to engrave in this picture: it is all one colour.'),
  vazio: () => t('Não encontrámos uma forma fechada neste ficheiro. Serve um desenho de contorno fechado, sobre fundo liso ou transparente.', 'We found no closed shape in this file. It needs a drawing with a closed outline, on a plain or clear background.'),
  parte: () => t('O maior contorno fechado deste ficheiro é só uma parte do desenho. Serve um contorno que envolva a peça toda.', 'The largest closed outline in this file is only one part of the drawing. It needs an outline that goes round the whole piece.'),
  cheio: () => t('Esta imagem enche o retângulo todo, sem fundo à volta: não há contorno para seguir. Serve uma imagem com fundo liso ou transparente.', 'This picture fills its whole rectangle, with no background around it: there is no outline to follow. It needs a plain or clear background.'),
};
/* An example to try the studio with: a fish in plain lines. Engraved it is a drawing; its outline also makes a piece. */
function sampleArt() {
  const s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 170"><g fill="none" stroke="#000" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><path d="M22 85C62 22 190 18 238 85C190 152 62 148 22 85Z"/><path d="M232 85L298 38L280 85L298 132Z"/><path d="M118 50C136 72 136 98 118 120"/><path d="M158 62C168 77 168 93 158 108M190 70C196 80 196 90 190 100"/></g><circle cx="78" cy="74" r="8"/></svg>';
  return new File([s], t('peixe-exemplo.svg', 'example-fish.svg'), { type: 'image/svg+xml' });
}
const nameOf = (f) => (/^image\.\w+$/.test(f.name || '') || !f.name ? t('imagem colada', 'pasted picture') : f.name);
async function artFrom(file) {
  artErr = ownErr = '';
  try {
    if (NOT_DRAWN.test(file.name)) throw 'fmt';
    let o; try { o = await Forma.open(file); } catch (e) { console.warn(e); throw RARELY_DRAWN.test(file.name) ? 'fmt' : 'open'; }
    S.art.relief = false; S.art.level = 50; S.art.as = 'auto';   // a new picture starts from the plain reading
    let ink; try { ink = Forma.ink(o.src, artOpt()); } catch (e) { console.warn(e); throw 'open'; }
    if (!ink) throw 'blank';
    let out = null; try { const q = Forma.outline(o.src); if (q.poly) out = q; } catch (e) { console.warn(e); }
    ART = { name: nameOf(file), src: o.src, ink, out, pasted: !file.name || /^image\.\w+$/.test(file.name) };
  } catch (e) { artErr = WHY[e] ? e : 'open'; }
  const moved = S.proc === 'print'; if (moved) S.proc = 'cnc';   // a drawing goes on a flat piece
  repanel(ART && !artErr ? '[data-art=adj]' : '#art-file');
  shown(moved);
}
function artAgain() {   // the same picture, read with the settings as they are now
  if (!ART) return;
  const k = Forma.ink(ART.src, artOpt());
  if (k) ART.ink = k;
  thumb(); edited();
}
/* The measured lines of a DXF or SVG as a picture: black strokes thick enough to close, on a clear ground. */
async function drawn(r) {
  const [x, y, w, h] = r.box, m = Math.max(w, h) || 1, pad = m * .04;
  const body = new XMLSerializer().serializeToString(r.draw);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x - pad} ${y - pad} ${w + pad * 2} ${h + pad * 2}"><g fill="none" stroke="#000" stroke-width="${m * .012}" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
  return (await Forma.open(new File([svg], 'linhas.svg', { type: 'image/svg+xml' }))).src;
}
/* An outline for the piece itself, traced from a picture or from the lines of a drawing. */
async function ownFrom(file, measured, width) {
  ownErr = artErr = '';
  try {
    if (NOT_DRAWN.test(file.name)) throw 'fmt';
    const dxf = /\.dxf$/i.test(file.name), vec = dxf || file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);
    let r = measured || null, o = null, mm = 0;
    if (vec && !r) { try { r = await Medir.file(file, 96); } catch (e) { console.warn(e); } }
    if (r && r.kind !== '2d') r = null;
    let src = null, note = false;
    if (!dxf) { try { src = (await Forma.open(file)).src; } catch (e) { console.warn(e); throw RARELY_DRAWN.test(file.name) ? 'fmt' : 'open'; } o = Forma.outline(src); }
    if ((!o || !o.poly) && r && r.draw) { const lines = Forma.outline(await drawn(r)); if (lines.poly || !o) o = lines; }
    if (!o) throw 'open';
    if (!o.poly) {   // nothing to trace: the picture gets a board of its own proportions, and is engraved on it
      const k = src && Forma.ink(src, { level: .5 });
      if (!k) throw o.why;
      S.art.relief = false; S.art.level = 50; S.art.as = 'auto';
      ART = { name: nameOf(file), src, ink: k, out: null, pasted: false, auto: true };   // put there by this, not by the visitor: it goes when the shape goes
      for (const q of ['cnc', 'laser']) if (S[q].txt === D[q].txt) S[q].txt = '';   // the sample words belong to the sample sign
      o = Forma.board(src.height / src.width); r = null; note = true;
    } else if (ART && ART.auto) ART = null;   // the picture that came with the last board goes with it
    if (r && r.w > 0 && r.h > 0 && Math.abs(o.ar / (r.h / r.w) - 1) < .03) {   // the outline is the whole drawing: take its proportions and width from the measurements, not from the tracing
      const k = r.h / r.w / o.ar; o.poly = o.poly.map(([x, y]) => [x, y * k]); o.ar = r.h / r.w;
      mm = width || (r.exact ? Math.round(r.w * r.mmPer) : 0);   // a width is taken from the file only when the file states its units
    }
    OWN = { name: nameOf(file), o, mm, plain: note }; ownNote = note;
    S.cnc.shape = S.laser.shape = 'livre';
    if (mm >= 60 && mm <= 600) S.cnc.w2 = mm;   // the width the file states, where the slider reaches it
    if (mm >= 40 && mm <= 300) S.laser.d = mm;
  } catch (e) { ownErr = WHY[e] ? e : 'open'; }
  const moved = S.proc === 'print'; if (moved) S.proc = 'cnc';
  repanel(OWN && !ownErr ? '[name=shape]:checked' : '#own-file');
  shown(moved);
}
$('#ctl').addEventListener('change', (e) => {
  const i = e.target;
  if (i.type !== 'file') return;
  const f = i.files[0]; i.value = '';
  if (f) (i.id === 'art-file' ? artFrom : ownFrom)(f);
});
$('#ctl').addEventListener('click', (e) => {
  const a = e.target.closest('[data-art]'), o = e.target.closest('[data-own]');
  if (a && a.dataset.art === 'x') { ART = null; artErr = ''; ownNote = false; repanel('#art-file'); edited(); }
  if (a && a.dataset.art === 'ex') artFrom(sampleArt());
  if (a && a.dataset.art === 'adj') { adjOpen = !adjOpen; a.setAttribute('aria-expanded', adjOpen); $('#art-adj').hidden = !adjOpen; $$('#art-adj .sl input').forEach(slide); }
  if (a && a.dataset.art === 'shape' && ART && ART.out) {   // the picture stops being engraved and becomes the piece
    OWN = { name: ART.pasted ? t('desenho colado', 'pasted drawing') : ART.name, o: ART.out, mm: 0 }; ART = null; artErr = ownErr = ''; ownNote = false;
    S.cnc.shape = S.laser.shape = 'livre';
    repanel('[name=shape]:checked'); edited();
  }
  if (o) { OWN = null; ownErr = ''; ownNote = false; if (ART && ART.auto) ART = null; if (S.cnc.shape === 'livre') S.cnc.shape = 'quadrado'; if (S.laser.shape === 'livre') S.laser.shape = 'circulo'; repanel('#own-file'); edited(); }
});
$('#ctl').addEventListener('input', (e) => {
  const i = e.target, p = S[S.proc];
  if (!i.name || i.type === 'file') return;
  if (i.name === 'relief') { S.art.relief = i.value === '1'; artAgain(); return; }
  if (i.name === 'as') { S.art.as = i.value; artAgain(); repanel('[name=as]:checked'); return; }
  if (i.name === 'level') { S.art.level = +i.value; slide(i); artAgain(); return; }
  if (i.name === 'shape') {   // the two flat processes share the shape wherever both offer it
    const was = shapeNow(S.proc), hadErr = ownErr; ownErr = '';
    for (const k of ['cnc', 'laser']) if (k === S.proc || SHAPES_OF[k].includes(i.value) || i.value === 'livre') S[k].shape = i.value;
    if (hadErr || (S.proc === 'cnc' ? wide(was) !== wide(i.value) : (was === 'circulo') !== (i.value === 'circulo'))) repanel('[name=shape]:checked');
    edited(); return;
  }
  p[i.name] = i.type === 'range' ? +i.value : i.value;
  if (i.type === 'range') slide(i);
  if (i.name === 'txt') { $('#cnt').textContent = `${i.value.length}/${i.maxLength}`; S.cnc.txt = S.laser.txt = i.value; $('#hero-txt').value = i.value; }
  edited();
});
$$('.tabs [role=tab]').forEach((b, n, a) => {
  b.onclick = () => pick(b.dataset.p, .5);
  b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const x = a[(n + d + a.length) % a.length]; x.focus(); x.click(); } };
});
$('#play').onclick = () => { if (B) B.go(S.proc, S.proc === 'print' ? .25 : .02); };
$('#rule').onclick = () => { S.ruler = !S.ruler; $('#rule').setAttribute('aria-pressed', S.ruler); if (B) B.ruler(S.ruler); };
$('#est-ask').onclick = () => ask('peca');
$('#hero-txt').addEventListener('input', (e) => { S.cnc.txt = e.target.value; if (B && stageNow === 'hero') { B.finish(); push('cnc', true); } });
/* A picture copied in Paint, Figma or anywhere else, pasted while the studio is open. */
addEventListener('paste', (e) => {
  const f = [...(e.clipboardData?.files || [])].find((x) => /^image\//.test(x.type));
  if (!f || view !== 'estudio' || $('#dlg').open) return;
  e.preventDefault(); artFrom(f);
});

/* ---------- service pages, work, spec sheet ---------- */
function jobCard(j, big, extra = '') {
  return `<article class="job${big ? ' lead-job' : ''}"><div class="pic-b" style="${j.box}"${big ? ' data-n="m|One backdrop for every job: the bench blue. The shop’s own photo, cut out|in"' : ''}><img src="img/${j.img}" alt="${esc(t(...j.alt))}" width="${j.w}" height="${j.h}" loading="lazy" style="${j.pos}"></div>
   <div class="t"><h3>${t(...j.n)}</h3><p>${t(...j.d)}</p><dl class="d"><dt>${t('Máquina', 'Machine')}</dt><dd><a href="#${j.srv}">${t(...SRV[j.srv].name)}</a></dd>${j.mat ? `<dt>Material</dt><dd>${mn(j.mat)}</dd>` : ''}<dt>${t('Local', 'Place')}</dt><dd>${pc()}</dd><dt>${t('Ano', 'Year')}</dt><dd>${pc()}</dd></dl><button class="lk" type="button" data-like="${j.k}">${t('Pedir um igual', 'Ask for one like it')}</button>${extra}</div></article>`;
}
function jobs() {
  $('#jobs').innerHTML = jobCard(JOBS[0], true, `<figure class="solo"><img src="img/boards.webp" alt="${t('Placas de madeira com marcas de percurso e o texto KM 0', 'Wooden boards with waymarks and the text KM 0')}" width="922" height="447" loading="lazy"><figcaption>${t('As placas do mesmo trabalho, ainda na oficina.', 'The boards from the same job, still in the workshop.')}</figcaption></figure>`)
    + `<div class="jobs2">${JOBS.slice(1).map((j) => jobCard(j)).join('')}</div>`
    + `<p class="more">${t('Mais trabalhos, com local e ano: ', 'More jobs, with place and year: ')}${pc()}</p>`;
}
function srvDraw() {
  const s = SRV[srvKey], host = $('#v-servico'), mine = JOBS.filter((j) => j.srv === srvKey), others = Object.keys(SRV).filter((k) => k !== srvKey);
  const lis = (a) => a.map((x) => `<li>${t(...x)}</li>`).join('');
  fill(host, `<div class="srv azul"><div class="stage" data-stage="srv"></div><div class="w"><div class="in">
     <h1 tabindex="-1" data-n="u|A page per service: something to link to and to land on|r">${t(...s.name)}</h1><p class="lead">${t(...s.lead)}</p>
     <div class="acts"><a class="go" href="#ideia">${t('Pedir orçamento', 'Request a quote')}</a><a class="alt" href="#ficheiro">${t('Tenho um ficheiro', 'I have a file')}</a><button class="lk" type="button" data-replay>${t(...s.play)}</button></div></div></div></div>
   <div class="sec w"><div class="cols2"><div><h2>${t('Bom para', 'Good for')}</h2><ul class="lista">${lis(s.good)}</ul></div><div><h2>${t('O que precisamos de si', 'What we need from you')}</h2><ul class="lista">${lis(s.need)}</ul></div></div>
    <h2 class="h-num">${t('Em números', 'In numbers')}</h2>
    <table class="spec" data-n="t|Dashed means the shop still owes me this number|ar"><tbody>
     <tr><th scope="row">${t('Materiais', 'Materials')}</th><td>${mlist(s.mats)}</td></tr><tr><th scope="row">${t('Ficheiros', 'Files')}</th><td><span class="m">${s.files}</span></td></tr>
     ${s.rows().map((r) => `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td></tr>`).join('')}
     <tr><th scope="row">${t('Prazo', 'Lead time')}</th><td>${t('A data fica confirmada no orçamento. Prazo normal e urgente: ', 'The date is confirmed in the quote. Standard and rush times: ')}${pc()}</td></tr>
     <tr><th scope="row">${t('Pedido mínimo', 'Minimum order')}</th><td>${pc()}</td></tr></tbody></table>
    <p class="more"><a class="lk" href="#ficha-tecnica">${t('Comparar as três máquinas na ficha técnica', 'Compare the three machines on the spec sheet')}</a></p>
    ${mine.length ? `<h2 class="h-num">${t('Feito nesta máquina', 'Made on this machine')}</h2><div class="jobs2 one">${mine.map((j) => jobCard(j)).join('')}</div>` : ''}
    <div class="cur">${others.map((k) => `<div><h3><a href="#${k}">${t(...SRV[k].name)}</a></h3><p>${t(...SRV[k].short)}</p></div>`).join('')}</div></div>`);
}
function ficha() {
  const cols = ['cnc', 'laser', 'impressao-3d'], c3 = (f) => cols.map((k) => f(SRV[k], k));
  const same = (pt, en) => [t(pt, en), t(pt, en), t(pt, en)];
  const rows = [
    [t('Serve para', 'Good for'), c3((s) => run(s.good.map((g) => t(...g))))],
    [t('Materiais', 'Materials'), c3((s) => mlist(s.mats))],
    [t('Ficheiros', 'Files'), c3((s) => `<span class="m">${s.files}</span>`)],
    [t('Sem ficheiro', 'Without a file'), same('Fotografia ou esboço com medidas. Ajudamos no desenho.', 'A photo or a sketch with measurements. We help with the drawing.')],
    [t('Tamanho máximo', 'Maximum size'), [t('Área útil: ', 'Work area: ') + pc(), t('Área útil: ', 'Work area: ') + pc(), t('Volume de impressão: ', 'Build volume: ') + pc()]],
    [t('Espessura', 'Thickness'), [t('Máxima: ', 'Maximum: ') + pc(), t('Máxima de corte: ', 'Maximum cut: ') + pc(), t('Altura de camada: ', 'Layer height: ') + pc()]],
    [t('Detalhe mínimo', 'Smallest detail'), [t('Fresa mais fina: ', 'Smallest cutter: ') + pc(), t('Largura do corte (kerf): ', 'Cut width (kerf): ') + pc(), t('Parede mínima: ', 'Minimum wall: ') + pc()]],
    [t('Tolerância', 'Tolerance'), [pc(), pc(), pc()]],
    [t('Prazo', 'Lead time'), same('Confirmado no orçamento.', 'Confirmed in the quote.').map((x) => x + ' ' + t('Normal e urgente: ', 'Standard and rush: ') + pc())],
    [t('Pedido mínimo', 'Minimum order'), [pc(), pc(), pc()]],
  ];
  $('#ficha').innerHTML = `<table class="spec stack cmp"><thead><tr><th></th>${cols.map((k) => `<th scope="col"><a href="#${k}">${t(...SRV[k].name)}</a></th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${r[0]}</th>${r[1].map((v, i) => `<td data-l="${esc(t(...SRV[cols[i]].name))}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const li = (a) => a.map((x) => `<li>${x}</li>`).join('');
  $('#prep2').innerHTML = li([
    t('Desenhe à escala real, 1:1, em milímetros.', 'Draw at real size, 1:1, in millimetres.'),
    t('Converta os textos em curvas, para a letra não mudar na nossa máquina.', 'Convert text to outlines, so the lettering does not change on our machine.'),
    t('Feche os contornos que são para cortar.', 'Close every contour that is meant to be cut.'),
    t('Retire linhas duplicadas: a máquina corta-as duas vezes.', 'Remove duplicate lines: the machine cuts them twice.'),
    t('Separe corte e gravação por cor ou por camada, e diga-nos qual é qual.', 'Separate cutting from engraving by colour or layer, and tell us which is which.'),
    t('No CNC, os cantos interiores ficam arredondados com o raio da fresa.', 'On the CNC, inside corners come out rounded to the cutter’s radius.'),
  ]);
  $('#prep3').innerHTML = li([
    t('Exporte em milímetros. O STL não guarda unidades.', 'Export in millimetres. STL stores no units.'),
    t('A malha tem de estar fechada, sem buracos.', 'The mesh must be closed, with no holes.'),
    t('Diga-nos que medidas são críticas e que faces têm de ficar perfeitas.', 'Tell us which dimensions are critical and which faces must be perfect.'),
    t('Se a peça encaixar noutra, envie também as medidas da outra.', 'If the part fits another one, send the other one’s measurements too.'),
    t('Parede mínima que sai bem: ', 'Thinnest wall that prints well: ') + pc(),
  ]);
}

/* ---------- the quote dialog ---------- */
function ask(kind) {
  const piece = kind === 'peca', f = facts();
  $('#dp').hidden = !piece;
  let text = hello() + ' ', subject = t('Pedido de orçamento', 'Quote request'), files = [];
  if (piece) {
    $('#dn').textContent = f.name; $('#dd').textContent = f.dim;
    $('#dimg').hidden = !B;
    try { if (B) $('#dimg').src = B.snap(); } catch (e) { $('#dimg').hidden = true; }
    text += t(`Queria um orçamento para: ${f.name}, ${f.dim}, ${f.extra}.`, `I would like a quote for: ${f.name}, ${f.dim}, ${f.extra}.`) + '\n' + t('Quantidade: 1', 'Quantity: 1');
    if (f.files.length) text += '\n' + t('Segue em anexo: ', 'Attached: ') + f.files.join(', ');
    subject += ': ' + f.name; files = f.files;
  }
  if (kind === 'ficheiro') { text = F.r ? fxText() : hello() + ' ' + t('Queria um orçamento para o ficheiro ', 'I would like a quote for the file ') + F.name + '.'; subject += ': ' + F.name; files = [F.name]; }
  if (kind === 'material') { text += t('Não sei que material escolher. A peça serve para ', 'I am not sure which material to choose. The piece is for '); subject = t('Que material escolher?', 'Which material?'); }
  if (kind === 'curso') { text += t('Queria saber as próximas datas e o preço do curso de ', 'I would like the next dates and the price of the course on '); subject = t('Cursos', 'Courses'); }
  if (kind === 'reparar') { text += t('A minha impressora 3D é uma … e a avaria é …', 'My 3D printer is a … and the fault is …'); subject = t('Reparação de impressora 3D', '3D printer repair'); }
  $('#dt').textContent = { material: t('Pedir uma recomendação', 'Ask for a recommendation'), curso: t('Perguntar pelos cursos', 'Ask about courses'), reparar: t('Pedir uma reparação', 'Ask for a repair') }[kind] || t('Pedir orçamento', 'Request a quote');
  env($('#dlg-env'), { text, subject, files });
  $('#dlg').showModal();
  $('#dlg .env-t').dispatchEvent(new Event('input'));   // size the text box now that it is visible
  if (!piece && kind !== 'ficheiro') { const ta = $('#dlg .env-t'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
}
$('#dlg-x').onclick = () => $('#dlg').close();
$('#dlg').addEventListener('click', (e) => { if (e.target === $('#dlg')) $('#dlg').close(); });

/* ---------- brand sheet and review (internal pages, English) ---------- */
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
function marca() {
  const SW = [
    ['Luz', '#1498F9', 'Cube, right face', 'Shapes, pictograms, large type only.'],
    ['Bancada', '#0774CC', 'Cube, top face', 'The main ground: hero, studio, job photos.'],
    ['Sombra', '#045598', 'Cube, lower face', 'Header and page covers.'],
    ['Pinho', '#F1CB92', 'The material itself', 'The work: calls to action, the chosen option.'],
    ['Tinta', '#001C31', 'The live site’s navy', 'All text on white and on pine.'],
    ['Faísca', '#00ADEF', 'The badge ring, the live site’s primary', 'Kept inside the logo. It needs dark text.'],
  ];
  $('#sws').innerHTML = SW.map(([n, c, from, use]) => { const w = ratio(c, '#FFFFFF'), k = ratio(c, '#001C31'), dark = k > w; return `<li style="--c:${c};--f:${dark ? '#001c31' : '#fff'}"><strong>${n}</strong><span class="m">${c}</span><span>${from}. ${use}</span><span class="m">${dark ? 'ink' : 'white'} text ${(dark ? k : w).toFixed(1)}:1, ${dark ? 'white' : 'ink'} ${(dark ? w : k).toFixed(1)}:1</span></li>`; }).join('');
  $('#sws-note').textContent = `The live site builds everything on #00ADEF, the cyan of the badge ring, and correctly sets navy text on it (${ratio('#00ADEF', '#001C31').toFixed(1)}:1; white would be ${ratio('#00ADEF', '#FFFFFF').toFixed(1)}:1). The rebuild moves the page onto the cube’s own faces, where white text passes on the two darker ones, and adds pine so the thing being made has a colour of its own. Ratios are computed in this page; 4.5:1 is the WCAG AA mark for body text.`;
  $('#pics').innerHTML = CATS.map((c) => `<figure>${pic(c.k)}<figcaption lang="pt">${c.n[0]}</figcaption></figure>`).join('');
}
const REV = [
  { h: 'c', label: 'Customer', who: 'Someone who wants a thing made and has never ordered one',
    need: 'Has an idea, a photo or a sketch. Knows no machine names and owns no file. Wants to know three things: can you make this, roughly what will it cost, how do I ask.',
    hit: [['The first screen is a 3D editor. Asking for a quote sits behind a second tab, “Descrever”.', 'seen'], ['The first question offers machines: Fresagem CNC, Impressão 3D, Gravação a laser, Corte a laser. “Ainda não sei” is the fifth choice.', 'seen'], ['Price and lead time both get “it depends” in the FAQ.', 'seen'], ['No opening hours, shipping or pickup. All three are open TODO notes in the page source.', 'seen'], ['A reply needs an email address. Phone is optional and WhatsApp is not offered as a way to answer.', 'seen'], ['On a 390 px phone the first visible “Pedir orçamento” button is 1,463 px down the page.', 'measured']],
    best: [['Pololu draws the vectors from a customer’s sketch and gives a rough price from a hand drawing.', 'Pololu'], ['SendCutSend answers “No CAD file?” with ready-made part templates.', 'SendCutSend'], ['Ponoko opens with two doors: an online quote in seconds, or a sales engineer.', 'Ponoko'], ['Woodini, the Porto rival, puts trade, town and its Google rating on the first screen.', 'Woodini']],
    did: [['Two doors on the first screen: “Tenho uma ideia” and “Tenho um ficheiro”.', 'inicio'], ['Six tiles named by what you get. The machine is the small print.', 'inicio'], ['Four plain questions, sized by comparison (“cabe na mão”, “como um livro”).', 'ideia'], ['Reply by WhatsApp, phone call or email.', 'ideia'], ['“Como funciona” in four steps, and “what happens next” beside the send button.', 'inicio'], ['One plain line per material: where it lasts and where it does not.', 'inicio'], ['Quick answers on the home page, with “from” prices for three typical jobs waiting for the shop’s numbers.', 'inicio'], ['The studio is no longer only a sign. The piece can be a square, a circle, an oval, a heart, or the outline of your own drawing.', 'estudio'], ['Choose, drop or paste a picture and it is engraved on the piece in the preview. Its file name goes into the request.', 'estudio'], ['A PNG or a JPG, the formats most pictures arrive in, is taken at every door: the studio, “A minha forma” and “Tenho um ficheiro”. A photograph is engraved in tones.', 'ficheiro']] },
  { h: 't', label: 'Expert', who: 'An engineer, architect or maker with a finished file',
    need: 'Knows exactly what they want. Needs numbers to design against, proof the file was read correctly, and a place to state thickness, quantity, tolerance and date.',
    hit: [['File formats are the only figures given. No work area, thickness, tolerance or layer height; “machines, bed size” is an open TODO in the source.', 'seen'], ['Uploads stop at 3.9 MB. A 6 MB STL was refused with a note to email it instead.', 'tested'], ['Quantity comes in five buckets: 1, 2–5, 6–20, 21–100, 100+.', 'seen'], ['No field for thickness, tolerance or deadline.', 'seen'], ['A dropped file gets one line back: a person will check it before quoting.', 'seen']],
    best: [['Ponoko’s laser-cutting page publishes ±0.13 mm accuracy, a 1 × 1 mm smallest feature and a full capability table.', 'Ponoko'], ['SendCutSend asks for files at 1:1 and compensates for kerf itself; tolerances sit on each material page.', 'SendCutSend'], ['Fabworks prints two specs on every service tile, such as thickness and maximum size.', 'Fabworks'], ['Xometry lists general tolerances for sheet cutting, kerf included.', 'Xometry']],
    did: [['A file check that runs in the browser. STL and OBJ: size, volume, surface, open edges. SVG and DXF: real size, cut length, open contours, unconverted text.', 'ficheiro'], ['No size cap, because the file is never uploaded.', 'ficheiro'], ['Exact quantity, thickness, tolerance and date in the request.', 'ficheiro'], ['One spec sheet, three processes side by side. Every number the shop has not given is a visible dashed blank.', 'ficha-tecnica'], ['File-preparation rules for 2D and 3D.', 'ficha-tecnica'], ['An SVG or DXF outline becomes the piece itself in the studio, at the width the file states. The file check links straight to it.', 'estudio']] },
  { h: 'u', label: 'UX', who: 'The designer checking flow: can each person finish, and how fast',
    need: 'One obvious next step per screen, no dead ends, nothing that fights the scroll, and the same action in the same place on a phone.',
    hit: [['Two tabs share the first screen, and the one that earns money is the closed one.', 'seen'], ['The quote is staged as a chat. Each line waits 550 ms; the shortest path costs 4 clicks and about 5.3 s of waiting.', 'measured'], ['An earlier answer cannot be changed without starting again.', 'seen'], ['With the mouse over the 3D view, the wheel zooms the model and the page stops scrolling.', 'tested'], ['The only h1 is hidden from view. The headline people see is a question.', 'seen'], ['Each service is a card on one long page, so none has an address of its own.', 'seen']],
    best: [['SendCutSend keeps an upload bar docked to the window at every scroll position.', 'SendCutSend'], ['Tylko puts the price at the head of the configurator, above every option.', 'Tylko'], ['Fabworks makes the upload box the hero, with file types and a privacy line inside it.', 'Fabworks']],
    did: [['Every view has its own address, so a service, the spec sheet or the file check can be linked.', 'cnc'], ['Plain steps instead of a chat: no waiting, back at any time, “Alterar” on every line of the summary.', 'ideia'], ['Drag turns the 3D piece. The wheel always scrolls the page.', 'estudio'], ['On a phone, WhatsApp, Ligar and Orçamento sit in a bar under the thumb.', 'inicio'], ['Drop a file anywhere: a drawing file opens the file check, a picture opens the studio with the picture on the piece.', 'ficheiro'], ['In the studio the piece stays pinned while the options scroll with the page, on a phone too. One scrollbar, never two.', 'estudio'], ['The home page keeps one toy (type your sign). The full editor has its own page.', 'estudio']] },
  { h: 'm', label: 'Brand', who: 'The graphic designer: does it look like one particular workshop',
    need: 'A mark that survives small sizes, a palette and a typeface with a reason behind them, one way of drawing, one way of photographing.',
    hit: [['The logo is a 512 px JPG badge shown at 40 px. At that size the letters of the name are about 5 px tall.', 'measured'], ['Roboto and Material Symbols are Google’s own interface type and icons, so the page reads as an app template.', 'seen'], ['Every button and chip is a pill: 21 of them when the page opens.', 'measured'], ['Four job photos, each on a different background and in workshop light.', 'seen'], ['The cube’s three blues and its circuit lines, the most particular things the brand owns, appear nowhere outside the logo.', 'seen']],
    best: [['Hadrian builds its identity from the technical drawing: contour lines, clipped corners, one amber line as the cutter’s route.', 'Hadrian'], ['Gantri shoots every product on the same warm grey, at the same height, in the same light.', 'Gantri'], ['Batch.works sets all its text at one weight and lets the printed surface do the decorating.', 'Batch.works']],
    did: [['Palette taken from the cube: its three faces become light, ground and depth. Pine stands for the work.', 'marca'], ['National Park, a typeface drawn from routed wooden signs, for every word. Mono only for measurements.', 'marca'], ['The cube’s trace-and-pad line becomes the one drawing style: pictograms, steps, dimension lines.', 'marca'], ['Each job photo cut out and stood on the bench blue.', 'trabalhos'], ['One textured element on the whole site: the pine arrow you press to ask for a quote.', 'inicio'], ['Square corners. The pill is gone.', 'inicio'], ['Shape buttons are pine cut-outs with an ink line: the material stands for the work here too.', 'estudio']] },
];
const OWED = [
  'Opening hours', 'Confirmation of the address', 'Which number is which: the live site calls 965 014 578 and sends WhatsApp to 960 431 211', 'Machines and their work areas',
  'Thicknesses, cutter sizes, kerf, layer heights and tolerances', 'Whether metal, leather and fabric can be worked', 'Minimum order or set-up fee', 'Standard and rush lead times, and a reply-time promise',
  'Shipping area, carriers and local pickup', 'Real prices: the studio shows example rates I made up', 'Whether photographs are engraved, and the resolution of the engraving', '“From” prices for three typical jobs, for the home page', 'The Google rating, to show next to the address', 'For each job: place, year and the client’s permission to show it',
  'Course dates, format and price', 'File retention period and whether an NDA is offered', 'Legal entity and tax number', 'Filament colours in stock', 'A vector original of the logo', 'Whether “9+” comes from “Loja 9”. If so, say it once on the workshop page',
];
function rev() {
  const ul = (a, f) => `<ul>${a.map(f).join('')}</ul>`;
  $('#rev').innerHTML = REV.map((r) => `<article class="hat" data-h="${r.h}"><header><span>${r.label}</span><h3>${r.who}</h3><p>${r.need}</p></header>
     <div><h4>What this person hits on the live site</h4>${ul(r.hit, (x) => `<li>${x[0]} <i>${x[1]}</i></li>`)}</div>
     <div><h4>What the best sites do for them</h4>${ul(r.best, (x) => `<li>${x[0]} <i>${x[1]}</i></li>`)}</div>
     <div><h4>What the rebuild does</h4>${ul(r.did, (x) => `<li>${x[0]} <a href="#${x[1]}">#${x[1]}</a></li>`)}</div></article>`).join('')
    + `<h2>What only the workshop can supply</h2><p>Every dashed blank on the site is one of these. Eleven are already open TODO notes in the live page’s source. None is filled with a guess.</p><ul class="falta">${OWED.map((x) => `<li>${x}</li>`).join('')}</ul>
     <h2>Limits of this prototype</h2><ul class="lista"><li>Nothing is sent from here. The WhatsApp and email buttons open your own app with the text written; you still press send.</li><li>Files stay in the browser, so the workshop receives the measurements and the file name, and the customer attaches the file in the conversation. A live build would upload it, and state the size limit before the upload starts.</li><li>STEP, 3MF, AI and PDF are accepted but not measured.</li><li>The studio reads a picture inside the browser. Line work is engraved as drawn. A photograph is burnt in tones by the laser and cut as slanted lines by the router: common ways of doing it, shown here as a preview. Whether the workshop engraves photographs is for the workshop to say. PDF and AI are not drawn here and travel with the request; HEIC is drawn only where the browser can.</li><li>An outline taken from a picture follows its outer edge only, so holes are ignored. A picture whose parts do not make one outline goes on a board in its own proportions. The workshop works from the file itself, not from this tracing.</li><li>The reading of pictures was tried on 22 files I made to stand in for Paint drawings, Figma exports, a pencil sketch on grey paper, a logo in flat colours, a screenshot, a product photographed on white, a cut-out, a photograph with no plain background, a phone photograph stored on its side, hairline SVGs and a DXF with units. It has not yet seen a customer’s real file. Text inside an SVG that has not been converted to outlines is drawn in a stand-in font.</li><li>288 studio states were checked (nine window sizes, two languages, with a drawing, a photograph, an outline and an error message showing): nothing wider than the window, no label cut off. Text contrast was measured in 24 of them: nothing below 4.5:1.</li><li>The live studio’s photo-light and tag templates, its STL export and its PDF sheet are not rebuilt here. They are worth keeping.</li><li>The file check passed 107 known-answer checks on 20 test files I generated: sizes, volumes and DXF lengths exact, SVG curve lengths within 0.02%. It has not yet seen files exported from real CAD programs.</li><li>Text contrast was measured against the pixels behind every text run on 14 views, at three widths in Portuguese and two in English: nothing below 4.5:1 (3:1 for large type). Hover states, the dialog and frames in mid-animation were not measured.</li><li>“Seen” means read on the live page or in its source, “measured” and “tested” mean run in a browser on 27 December 2026. Statements about other sites come from their public pages.</li><li>Checked in desktop Chrome at 1440, 700 and 390 px wide. Not checked on a real phone.</li></ul>`;
}

/* ---------- four hats: the same site, annotated by whoever is looking ---------- */
const HAT = { c: ['Cliente', 'Customer'], t: ['Técnico', 'Expert'], u: ['UX', 'UX'], m: ['Marca', 'Brand'] };
function hatsBox() {
  $('#hats-box').innerHTML = Object.keys(HAT).map((k) => `<button type="button" data-h="${k}" aria-pressed="${S.hats[k]}">${t(...HAT[k])}</button>`).join('')
    + `<a href="#revisao" lang="en">Read the review</a><a href="#marca" lang="en">Brand sheet</a><ol id="hats-notes" lang="en"></ol>`;
}
function marks() {
  $$('.mk').forEach((x) => x.remove());
  const list = $('#hats-notes'), pins = small(), noted = [];
  if (list) list.innerHTML = '';
  if (!Object.values(S.hats).some(Boolean)) return;
  const put = [], vw = document.documentElement.clientWidth;
  $$('[data-n]').forEach((el) => {
    const [h, txt, pos = 'a'] = el.dataset.n.split('|');
    if (!S.hats[h]) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    if (pins) {   // on a small screen a label would bury the page: a numbered pin on the thing, the words in the panel
      const fixed = !!el.closest('.top,.barra'), p = document.createElement('span'), n = noted.push(el);
      p.className = 'mk pin'; p.dataset.h = h; p.textContent = n;
      if (fixed) p.style.position = 'fixed';
      p.style.left = Math.max(0, Math.min(r.left - 18, vw - 22)) + 'px';
      p.style.top = Math.max(fixed ? 2 : 76, r.top + (fixed ? 0 : scrollY) - 12) + 'px';
      document.body.append(p);
      list.insertAdjacentHTML('beforeend', `<li data-h="${h}"><button type="button" data-go="${n - 1}"><i>${n}</i><span><b>${HAT[h][1]}</b>${esc(txt)}</span></button></li>`);
      return;
    }
    const top = !!el.closest('.top'), wide = top && innerWidth > 1040;
    const m = document.createElement('span'), bar = wide || !!el.closest('.barra');   // notes on fixed things stay fixed with them
    const pinned = bar ? null : el.closest('.bench,.foot');   // and notes on things that stick while the page scrolls go inside them
    m.className = 'mk' + (wide ? ' n' : ''); m.dataset.h = h; m.lang = 'en';
    m.innerHTML = `<b>${HAT[h][1]}</b> ${esc(txt)}`;
    if (bar) m.style.position = 'fixed';
    document.body.append(m);
    const w = m.offsetWidth, hh = m.offsetHeight, sx = scrollX, sy = bar || top ? 0 : scrollY;
    const rg = document.createRange(); rg.selectNodeContents(el);
    const c = rg.getBoundingClientRect(), cr = c.width && c.right < r.right ? c.right : r.right;   // where the words end, for text that does not fill its box
    const at = (p) => ({ a: [r.left, r.top - hh - 6], ar: [r.right - w, r.top - hh - 6], b: [r.left, r.bottom + 6], br: [r.right - w, r.bottom + 6], r: [cr + 12, r.bottom - hh - 2], l: [r.left - w - 12, r.top + 6], in: [r.right - w - 8, r.top + 8] }[p]);
    let [x, y] = at(pos);
    if ((pos === 'r' || pos === 'l') && (x < 8 || x + w > vw - 8)) [x, y] = at('a');
    x = Math.max(8, Math.min(x + sx, vw - w - 8)); y += sy;
    if (wide) y = 2;
    else if (top) y = r.bottom + 12;
    if (!bar && y < 78) y = 78;   // never under the header at the top of the page
    for (let n = 0; n < 12; n++) {
      const hit = put.find((q) => q.bar === bar && x < q.x + q.w + 4 && q.x < x + w + 4 && y < q.y + q.h + 4 && q.y < y + hh + 4);
      if (!hit) break;
      y = bar ? hit.y - hh - 6 : hit.y + hit.h + 6;
    }
    if (pinned) { const q = pinned.getBoundingClientRect(); pinned.append(m); m.style.left = x - q.left - scrollX + 'px'; m.style.top = y - q.top - scrollY + 'px'; }
    else { m.style.left = x + 'px'; m.style.top = y + 'px'; }
    put.push({ x, y, w, h: hh, bar });
  });
}
$('#hats-btn').onclick = () => { const b = $('#hats-box'), open = b.hidden; b.hidden = !open; $('#hats-btn').setAttribute('aria-expanded', open); };
$('#hats-box').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-h]'), go = e.target.closest('button[data-go]');
  if (b) { S.hats[b.dataset.h] = !S.hats[b.dataset.h]; b.setAttribute('aria-pressed', S.hats[b.dataset.h]); marks(); }
  if (go) {   // bring the noted thing into the part of the screen the panel leaves free
    const el = $$('[data-n]').filter((x) => S.hats[x.dataset.n[0]] && x.getBoundingClientRect().width)[+go.dataset.go];
    if (el && !el.closest('.top,.barra')) scrollTo({ top: el.getBoundingClientRect().top + scrollY - 110, behavior: calm.matches ? 'auto' : 'smooth' });
  }
});

/* ---------- wiring that belongs to the whole page ---------- */
document.addEventListener('submit', (e) => e.preventDefault());
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-cat]');
  if (a) { S.wiz.cat = a.dataset.cat; S.wiz.step = 1; wiz(); }
  const k = e.target.closest('[data-ask]');
  if (k) ask(k.dataset.ask);
  const j = e.target.closest('[data-like]');
  if (j) { const job = JOBS.find((x) => x.k === j.dataset.like); S.wiz.cat = job.cat; S.wiz.step = 1; if (!S.wiz.desc.trim()) S.wiz.desc = t(`Quero uma peça como «${job.n[0]}», que vi no vosso site. `, `I would like a piece like “${job.n[1]}”, which I saw on your site. `); wiz(); location.hash = '#ideia'; }
  const p = e.target.closest('[data-replay]');
  if (p && B) { const s = SRV[srvKey]; B.go(s.proc, s.proc === 'print' ? .25 : .02); }
});
$('#lang').onclick = () => { S.lang = t('en', 'pt'); lang(); };
$('#burger').onclick = () => menu(!$('#top').classList.contains('open'));
addEventListener('keydown', (e) => { if (e.key === 'Escape') menu(false); });
addEventListener('hashchange', route);
addEventListener('scroll', onScroll, { passive: true });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(marks, 150); });
/* What is left of the screen once a phone's keyboard is up: the pinned picture shrinks to leave room for the field being typed in. */
if (self.visualViewport) { const vv = () => document.documentElement.style.setProperty('--vvh', Math.round(visualViewport.height) + 'px'); visualViewport.addEventListener('resize', vv); vv(); }
/* A file dropped anywhere. A picture goes onto the piece in the studio (or joins the idea, if that is the page showing);
   a drawing file is measured, unless the studio is open, where it is drawn or becomes the outline. */
let dc = 0;
const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
addEventListener('dragenter', (e) => { if (!hasFiles(e)) return; e.preventDefault(); dc++; document.body.dataset.drop = t('Largue o ficheiro', 'Drop the file'); document.body.classList.add('over'); });
addEventListener('dragleave', () => { if (--dc <= 0) { dc = 0; document.body.classList.remove('over'); } });
addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
addEventListener('drop', (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault(); dc = 0; document.body.classList.remove('over');
  const fs = [...e.dataTransfer.files]; if (!fs.length) return;
  if ($('#dlg').open) $('#dlg').close();
  const f = fs[0], photo = isPic(f), svg = f.type === 'image/svg+xml' || /\.svg$/i.test(f.name), dxf = /\.dxf$/i.test(f.name);
  if (view === 'ficheiro') { inspect(f); return; }
  if (photo && view === 'ideia') {
    if (S.wiz.step !== 1) S.wiz.step = S.wiz.cat ? 1 : 0;
    wizFiles = wizFiles.concat(fs).slice(0, 8); wiz();
    if (view !== 'ideia') location.hash = '#ideia';
    return;
  }
  if (photo || (view === 'estudio' && (svg || dxf))) {
    if (view !== 'estudio') location.hash = '#estudio';
    (dxf ? ownFrom : artFrom)(f);
    return;
  }
  if (view !== 'ficheiro') location.hash = '#ficheiro';
  inspect(f);
});

/* ---------- start ---------- */
function boot(d) {
  if (d && d.s) {
    for (const k of Object.keys(D)) if (k in d.s) S[k] = typeof D[k] === 'object' ? { ...D[k], ...d.s[k] } : d.s[k];
    for (const k of ['cnc', 'laser']) if (!SHAPES_OF[k].includes(S[k].shape)) S[k].shape = D[k].shape;   // an outline does not survive a reload
    heroPlayed = true;
  }
  marca(); rev(); lang();
  route(true);
  const go = () => {
    try {
      cv = document.createElement('canvas');
      cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', t('Vista 3D da peça na bancada. Arraste para rodar.', '3D view of the piece on the bench. Drag to turn it.'));
      $('[data-stage="hero"]').append(cv);
      B = Bancada.start(cv, { frame: (w, h) => (FR[stageNow] || FR.fx)(w, h) });
      window.bancada = B;
    } catch (e) { console.warn(e); if (cv) cv.remove(); cv = null; B = null; glFail = true; document.body.classList.add('nogl'); }
    stage();
    if (glFail && F) fxDraw();
  };
  Promise.race([Promise.all([document.fonts.load('700 100px "National Park"', 'Loulé 2 km'), document.fonts.load('500 40px "National Park"', '12')]), new Promise((r) => setTimeout(r, 2500))]).then(go, go);
}
self.claude?.hot?.snapshot?.(() => ({ s: S }));
if (self.claude?.hot?.ready) self.claude.hot.ready(boot); else boot(self.claude?.hot?.data);
})();
