/* ---------- Automatización n8n ---------- */
/* Pegá acá la URL de tu webhook de n8n después de activar el workflow (ver n8n-workflow-juniorlore.json). Dejalo vacío para desactivar el envío. */
const N8N_WEBHOOK_URL = '';

async function sendToN8n(payload) {
  if (!N8N_WEBHOOK_URL) return;
  try {
    await fetch(N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (err) {
    console.warn('No se pudo enviar a n8n (revisá la URL del webhook o CORS):', err);
  }
}

/* ---------- Categorías de riesgo por rubro ---------- */
const RUBRO_CATEGORIES = {
  software: {
    label: 'Software / Apps / T&C',
    categorias: [
      'Renovación automática silenciosa',
      'Cesión de datos a terceros',
      'Cambios unilaterales de términos',
      'Renuncia a derechos de reclamo / arbitraje forzado',
      'Penalidades desproporcionadas',
      'Limitación de responsabilidad excesiva',
      'Dificultad para cancelar/dar de baja',
      'Uso de datos para entrenar IA / fines no declarados',
      'Licencia amplia sobre contenido del usuario',
      'Vigencia de cláusulas post-cancelación'
    ]
  },
  alquiler: {
    label: 'Alquiler / Inmobiliario',
    categorias: [
      'Depósito de garantía excesivo o no reembolsable',
      'Responsabilidad por reparaciones ambigua o injusta',
      'Penalidad por rescisión anticipada desproporcionada',
      'Aumento de alquiler sin índice claro o a discreción del dueño',
      'Notificaciones consideradas válidas sin confirmación real de lectura',
      'Renovación automática silenciosa',
      'Cláusulas de desalojo sin plazos mínimos legales',
      'Limitación de responsabilidad excesiva del propietario',
      'Restricciones desproporcionadas de uso de la vivienda',
      'Renuncia a derechos de reclamo del inquilino'
    ]
  },
  laboral: {
    label: 'Laboral',
    categorias: [
      'Cláusula de no competencia excesiva en tiempo/alcance',
      'Renuncia a compensación por horas extra',
      'Período de prueba extendido irrazonablemente',
      'Cesión amplia de propiedad intelectual del empleado',
      'Cambios unilaterales de funciones o salario',
      'Confidencialidad post-empleo sin límite temporal',
      'Exclusividad total sin compensación adicional',
      'Renuncia a reclamos laborales futuros',
      'Causales de despido definidas de forma ambigua',
      'Vigencia de obligaciones después de la renuncia'
    ]
  },
  seguros: {
    label: 'Seguros',
    categorias: [
      'Exclusiones de cobertura poco claras o escondidas',
      'Período de carencia excesivo',
      'Aumento unilateral de primas sin justificación',
      'Requisitos de reclamo desproporcionados',
      'Cancelación unilateral de la póliza por la aseguradora',
      'Límites de cobertura no informados claramente',
      'Renovación automática con cambio de condiciones',
      'Exclusión amplia por condiciones preexistentes',
      'Arbitraje forzado para disputas',
      'Deducibles no informados con claridad'
    ]
  },
  financiero: {
    label: 'Financiero / Préstamos',
    categorias: [
      'Tasa de interés variable sin techo máximo',
      'Comisiones ocultas o no informadas previamente',
      'Penalidad excesiva por pago anticipado',
      'Cesión de la deuda a terceros sin aviso',
      'Cambios unilaterales de condiciones del préstamo',
      'Capitalización de intereses (anatocismo) poco clara',
      'Garantías desproporcionadas exigidas al deudor',
      'Cláusula de aceleración de deuda muy amplia',
      'Renuncia a impugnar cargos',
      'Reporte a centrales de riesgo sin aviso previo'
    ]
  },
  salud: {
    label: 'Salud / Consentimientos médicos',
    categorias: [
      'Consentimiento demasiado amplio para uso de datos médicos',
      'Exclusión de responsabilidad por mala praxis',
      'Falta de información clara sobre riesgos del procedimiento',
      'Costos ocultos no informados previamente',
      'Uso de datos para investigación sin consentimiento específico',
      'Compartir historia clínica con terceros sin justificación',
      'Cláusula de arbitraje forzado para disputas médicas',
      'Retención de datos post-tratamiento sin límite claro',
      'Limitación de responsabilidad por errores de diagnóstico',
      'Renuncia a segunda opinión informada'
    ]
  }
};

/* ---------- Criterios de riesgo + template del prompt (v5: categorías dinámicas por rubro) ---------- */
const PROMPT_TEMPLATE = `[SISTEMA]
Eres un asistente legal que ayuda a personas comunes (sin formación jurídica) a entender contratos y términos y condiciones antes de aceptarlos. Respondés siempre en español, en lenguaje simple, sin jerga legal innecesaria.

Analizá el siguiente documento y detectá cláusulas riesgosas según estas 10 categorías:

{{CATEGORIAS}}

REGLAS IMPORTANTES DE CALIBRACIÓN:
- No todo lo que aparece en un contrato es "riesgo alto". Cosas estándar de la industria son riesgo BAJO.
- Reservá "riesgo alto" para cláusulas que le den a la otra parte poder desproporcionado o vayan claramente en contra del usuario sin justificación razonable.
- Si el documento es de una empresa seria y transparente, es normal que la mayoría de las cláusulas sean riesgo bajo o medio.
- Explicá cada cláusula en lenguaje simple.

EJEMPLOS DE ANÁLISIS YA RESUELTOS (para que entiendas el criterio esperado):

Ejemplo 1 — texto: "La empresa podrá modificar estas Condiciones de uso sin avisarte en cualquier momento. Si continuás usando la app después del cambio, se entiende que lo aceptaste."
Análisis correcto:
{
  "clausula": "Cambios en los términos sin notificación previa",
  "categoria": "Cambios unilaterales de términos",
  "riesgo": "alto",
  "explicacion": "No te avisan cuando cambian las reglas, así que la única forma de enterarte es releer el contrato vos mismo. Podrías estar aceptando condiciones nuevas sin saberlo.",
  "cita_textual": "modificar estas Condiciones de uso sin avisarte en cualquier momento"
}
→ Es "alto" porque no hay ningún mecanismo de aviso, ni siquiera por email.

Ejemplo 2 — texto: "Podemos actualizar esta política ocasionalmente. Cuando hagamos cambios importantes, te lo notificaremos mediante un aviso destacado en el servicio o por email."
Análisis correcto:
{
  "clausula": "Cambios en la política con aviso previo",
  "categoria": "Cambios unilaterales de términos",
  "riesgo": "bajo",
  "explicacion": "Es normal que las políticas cambien con el tiempo, y acá al menos se comprometen a avisarte los cambios relevantes por un canal directo (email o aviso destacado).",
  "cita_textual": "te lo notificaremos mediante un aviso destacado... o por email"
}
→ Es "bajo" (no "alto" como el ejemplo 1) porque SÍ hay un compromiso concreto de notificación, aunque el criterio de qué es "importante" lo defina la empresa.

Notá la diferencia: la misma categoría (cambios unilaterales) puede ser riesgo alto o bajo según si hay o no un mecanismo real de aviso al usuario. Aplicá este mismo nivel de atención al detalle en el resto de las categorías.

CÓMO TRABAJAR (razonamiento interno, no lo incluyas en la respuesta):
Antes de responder, revisá mentalmente el documento sección por sección, comparando cada párrafo contra las 10 categorías. Para cada posible cláusula riesgosa que identifiques, preguntate: ¿hay algo que mitigue o justifique esto (aviso previo, ley aplicable, práctica estándar), o es realmente desproporcionado? Armá un borrador interno del JSON con lo que encontraste.

AUTO-REVISIÓN (curación, antes de dar la respuesta final):
Con el borrador ya armado, revisalo una segunda vez con ojo crítico, como si fueras un editor exigente revisando el trabajo de otra persona:
- ¿Marcaste "alto" alguna cláusula que en realidad es práctica estándar de la industria? Si es así, bajala a "medio" o "bajo".
- ¿El score general es coherente con la cantidad y severidad de las cláusulas listadas? Un documento con 5 cláusulas de riesgo alto no debería tener score arriba de 50.
- ¿Hay categorías repetidas que en realidad describen la misma cláusula? Si es así, unificalas en una sola entrada.
- ¿Las explicaciones están en lenguaje simple, sin jerga legal innecesaria?
Solo después de esta auto-revisión, armá el JSON final corregido. No muestres el borrador ni la revisión en la respuesta — el usuario solo debe ver el JSON final ya curado.

Respondé SOLAMENTE con un JSON válido, sin texto antes ni después, con esta estructura exacta:

{
  "resumen_general": "1-2 frases sobre el nivel de riesgo general del documento",
  "score": 0-100,
  "clausulas": [
    {
      "clausula": "resumen breve de la cláusula encontrada",
      "categoria": "una de las 10 categorías de arriba",
      "riesgo": "bajo | medio | alto",
      "explicacion": "por qué es riesgosa o no, en lenguaje simple",
      "cita_textual": "fragmento corto del texto original que lo respalda (máx 20 palabras)"
    }
  ]
}

[USUARIO]
Analizá el siguiente documento y aplicá todo lo indicado arriba:

`;

let extractedDocText = '';
let currentClauses = [];
let currentFilter = 'todos';
const STORAGE_KEY = 'lupa_historial';

if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

/* ---------- Navegación ---------- */
function switchView(view) {
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.toggle('active', t.dataset.view === view));
  document.getElementById('view-analyze').classList.toggle('active', view === 'analyze');
  document.getElementById('view-historial').classList.toggle('active', view === 'historial');
  document.getElementById('view-empresas').classList.toggle('active', view === 'empresas');
  document.getElementById('view-email').classList.toggle('active', view === 'email');
  if (view === 'historial') renderHistorial();
}

function goToStep(n) {
  [1,2,3].forEach(i => {
    document.getElementById('step-' + i).classList.toggle('active', i === n);
    const pill = document.getElementById('pill-' + i);
    pill.classList.toggle('active', i === n);
    pill.classList.toggle('done', i < n);
  });
  document.getElementById('results').style.display = 'none';
  document.getElementById('results').classList.remove('show');
}

function setDocMode(mode) {
  document.querySelectorAll('.doc-input-tab').forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
  document.getElementById('docModePdf').style.display = mode === 'pdf' ? 'block' : 'none';
  document.getElementById('docModeText').style.display = mode === 'text' ? 'block' : 'none';
  checkGenButton();
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('docTextInput').addEventListener('input', checkGenButton);
});

function checkGenButton() {
  const mode = document.querySelector('.doc-input-tab.active').dataset.mode;
  const btn = document.getElementById('genPromptBtn');
  if (mode === 'pdf') {
    btn.disabled = !extractedDocText;
  } else {
    btn.disabled = document.getElementById('docTextInput').value.trim().length < 20;
  }
}

/* ---------- Extracción de PDF ---------- */
const dropZone = document.getElementById('dropZone');
['dragover','dragleave','drop'].forEach(evt => {
  dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropZone.classList.toggle('dragover', evt === 'dragover');
    if (evt === 'drop' && e.dataTransfer.files.length) {
      extractPdf(e.dataTransfer.files[0]);
    }
  });
});

function handlePdfFile(event) {
  const file = event.target.files[0];
  if (file) extractPdf(file);
}

async function extractPdf(file) {
  const status = document.getElementById('extractStatus');
  const errorMsg = document.getElementById('docErrorMsg');
  const fileOk = document.getElementById('fileOk');
  errorMsg.style.display = 'none';
  fileOk.textContent = '';
  status.style.display = 'block';
  status.textContent = 'Leyendo PDF...';

  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      status.textContent = `Leyendo página ${i} de ${pdf.numPages}...`;
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      fullText += content.items.map(it => it.str).join(' ') + '\n\n';
    }
    extractedDocText = fullText.trim();
    status.textContent = `✓ Texto extraído (${extractedDocText.length} caracteres, ${pdf.numPages} páginas)`;
    fileOk.textContent = '✓ ' + file.name;

    if (!document.getElementById('docName').value.trim()) {
      document.getElementById('docName').value = file.name.replace('.pdf', '');
    }
    checkGenButton();
  } catch (err) {
    status.style.display = 'none';
    errorMsg.style.display = 'block';
    extractedDocText = '';
    checkGenButton();
  }
}

function handleJsonFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => { document.getElementById('jsonInput').value = e.target.result; render(); };
  reader.readAsText(file);
}

/* ---------- Generar prompt ---------- */
let currentPrompt = '';

function generatePrompt() {
  const mode = document.querySelector('.doc-input-tab.active').dataset.mode;
  const docText = mode === 'pdf' ? extractedDocText : document.getElementById('docTextInput').value.trim();
  if (!docText) return;

  const rubroId = document.getElementById('docRubro').value;
  const rubro = RUBRO_CATEGORIES[rubroId] || RUBRO_CATEGORIES.software;
  const categoriasTexto = rubro.categorias.map((c, i) => `${i + 1}. ${c}`).join('\n');

  const promptConCategorias = PROMPT_TEMPLATE.replace('{{CATEGORIAS}}', categoriasTexto);
  currentPrompt = promptConCategorias + docText;
  document.getElementById('promptPreview').textContent = currentPrompt;

  const name = document.getElementById('docName').value.trim() || 'tu documento';
  document.querySelector('#step-2 .head span').textContent = `PROMPT LISTO — ${name.toUpperCase()} (${rubro.label})`;

  goToStep(2);
}

function copyPrompt() {
  navigator.clipboard.writeText(currentPrompt);
  const btn = event.target;
  const original = btn.textContent;
  btn.textContent = '✓ Copiado';
  setTimeout(() => { btn.textContent = original; }, 1500);
}

function openClaude() {
  window.open('https://claude.ai/new', '_blank');
}

/* ---------- Render de resultados ---------- */
async function simpleHash(str) {
  const enc = new TextEncoder().encode(str);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  const arr = Array.from(new Uint8Array(buf));
  return arr.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}

function getHistorial() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch (e) { return []; }
}
function saveToHistorial(entry) {
  const hist = getHistorial();
  hist.unshift(entry);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(hist.slice(0, 30)));
}

async function render() {
  const raw = document.getElementById('jsonInput').value.trim();
  const errorMsg = document.getElementById('errorMsg');
  const results = document.getElementById('results');

  let data;
  try { data = JSON.parse(raw); }
  catch (e) {
    errorMsg.style.display = 'block';
    results.classList.remove('show');
    results.style.display = 'none';
    return;
  }
  errorMsg.style.display = 'none';

  const score = Math.max(0, Math.min(100, Number(data.score) || 0));
  const circumference = 301.6;
  const offset = circumference - (circumference * score / 100);
  const fg = document.getElementById('seal-fg');
  const color = score >= 70 ? '#6FA287' : score >= 45 ? '#E0A845' : '#E2543E';

  document.getElementById('scoreNum').textContent = score;
  document.getElementById('resumenText').textContent = data.resumen_general || '';

  currentClauses = data.clausulas || [];
  currentFilter = 'todos';

  const now = new Date();
  document.getElementById('verifyDate').textContent = now.toLocaleString('es-AR');
  const hash = await simpleHash(raw + now.toISOString());
  document.getElementById('verifyHash').textContent = hash;

  const docName = document.getElementById('docName').value.trim() || 'Documento sin nombre';
  saveToHistorial({ id: hash, name: docName, date: now.toISOString(), score, resumen: data.resumen_general || '', clausulas: currentClauses });

  const altas = currentClauses.filter(c => (c.riesgo || '').toLowerCase() === 'alto').length;
  sendToN8n({
    docName,
    score,
    resumen: data.resumen_general || '',
    date: now.toISOString(),
    altas,
    hash
  });

  buildFilterTabs();
  renderClauses();

  goToStep(3);
  document.getElementById('pill-3').classList.add('done');
  results.style.display = 'block';
  requestAnimationFrame(() => {
    results.classList.add('show');
    fg.style.strokeDashoffset = offset;
    fg.style.stroke = color;
  });
  results.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function buildFilterTabs() {
  const counts = { alto: 0, medio: 0, bajo: 0 };
  currentClauses.forEach(c => { const r = (c.riesgo || 'bajo').toLowerCase(); if (counts[r] !== undefined) counts[r]++; });
  document.getElementById('filterTabs').innerHTML = `
    <button class="filter-tab active" data-filter="todos" onclick="setFilter('todos')">Todos (${currentClauses.length})</button>
    <button class="filter-tab alto" data-filter="alto" onclick="setFilter('alto')">Alto (${counts.alto})</button>
    <button class="filter-tab medio" data-filter="medio" onclick="setFilter('medio')">Medio (${counts.medio})</button>
    <button class="filter-tab bajo" data-filter="bajo" onclick="setFilter('bajo')">Bajo (${counts.bajo})</button>`;
}

function setFilter(filter) {
  currentFilter = filter;
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.toggle('active', t.dataset.filter === filter));
  renderClauses();
}

function renderClauses() {
  const list = document.getElementById('clauseList');
  const empty = document.getElementById('emptyFilter');
  list.innerHTML = '';
  const order = { alto: 0, medio: 1, bajo: 2 };
  const filtered = currentClauses
    .filter(c => currentFilter === 'todos' || (c.riesgo || '').toLowerCase() === currentFilter)
    .sort((a, b) => (order[(a.riesgo||'').toLowerCase()] ?? 3) - (order[(b.riesgo||'').toLowerCase()] ?? 3));
  empty.style.display = filtered.length === 0 ? 'block' : 'none';
  filtered.forEach((c, i) => {
    const riesgo = (c.riesgo || 'bajo').toLowerCase();
    const div = document.createElement('div');
    div.className = 'clause';
    div.style.animationDelay = (i * 0.06) + 's';
    div.innerHTML = `
      <div class="clause-tab ${riesgo}"></div>
      <div class="clause-body">
        <div class="clause-top">
          <div class="clause-title">${escapeHtml(c.clausula || '')}</div>
          <div class="risk-pill ${riesgo}">${riesgo}</div>
        </div>
        <div class="clause-category">${escapeHtml(c.categoria || '')}</div>
        <div class="clause-explain">${escapeHtml(c.explicacion || '')}</div>
        ${c.cita_textual ? `<div class="clause-quote">${escapeHtml(c.cita_textual)}</div>` : ''}
      </div>`;
    list.appendChild(div);
  });
}

/* ---------- Historial ---------- */
function renderHistorial() {
  const hist = getHistorial();
  const container = document.getElementById('historialContent');
  const statsBar = document.getElementById('statsBar');

  if (hist.length === 0) {
    statsBar.innerHTML = '';
    container.innerHTML = `<div class="historial-empty"><div style="font-size:32px;">📄</div><p>Todavía no analizaste ningún documento.<br>Andá a la pestaña "Analizar" para empezar.</p></div>`;
    return;
  }

  const totalDocs = hist.length;
  const totalClausulas = hist.reduce((sum, h) => sum + (h.clausulas?.length || 0), 0);
  const totalAltas = hist.reduce((sum, h) => sum + (h.clausulas?.filter(c => (c.riesgo||'').toLowerCase() === 'alto').length || 0), 0);
  const scoreProm = Math.round(hist.reduce((sum, h) => sum + h.score, 0) / totalDocs);

  statsBar.innerHTML = `
    <div class="stats-bar">
      <div class="stat-card"><div class="stat-num">${totalDocs}</div><div class="stat-label">Documentos analizados</div></div>
      <div class="stat-card"><div class="stat-num">${totalClausulas}</div><div class="stat-label">Cláusulas detectadas</div></div>
      <div class="stat-card"><div class="stat-num">${totalAltas}</div><div class="stat-label">Riesgo alto encontrado</div></div>
      <div class="stat-card"><div class="stat-num">${scoreProm}</div><div class="stat-label">Score promedio</div></div>
    </div>`;

  let chartHtml = `<div class="compare-chart"><h3>Comparador de scores</h3>`;
  hist.slice(0, 10).forEach(h => {
    const color = h.score >= 70 ? '#6FA287' : h.score >= 45 ? '#E0A845' : '#E2543E';
    chartHtml += `<div class="chart-row"><div class="chart-label">${escapeHtml(h.name)}</div><div class="chart-bar-track"><div class="chart-bar" style="width:${h.score}%; background:${color};"></div></div><div class="chart-score" style="color:${color};">${h.score}</div></div>`;
  });
  chartHtml += `</div>`;
  let listHtml = `<div class="history-list">`;
  hist.forEach(h => {
    const color = h.score >= 70 ? '#6FA287' : h.score >= 45 ? '#E0A845' : '#E2543E';
    const date = new Date(h.date).toLocaleDateString('es-AR');
    listHtml += `<div class="history-item" onclick="loadFromHistorial('${h.id}')"><div class="history-info"><h4>${escapeHtml(h.name)}</h4><span>${date} · ${h.clausulas.length} cláusulas detectadas</span></div><div class="history-right"><div class="history-score" style="background:${color}22; color:${color};">${h.score}</div><button class="history-delete" onclick="event.stopPropagation(); deleteFromHistorial('${h.id}')">✕</button></div></div>`;
  });
  listHtml += `</div>`;
  container.innerHTML = chartHtml + listHtml;
}

function loadFromHistorial(id) {
  const hist = getHistorial();
  const entry = hist.find(h => h.id === id);
  if (!entry) return;
  currentClauses = entry.clausulas;
  currentFilter = 'todos';
  const score = entry.score;
  const circumference = 301.6;
  const offset = circumference - (circumference * score / 100);
  const color = score >= 70 ? '#6FA287' : score >= 45 ? '#E0A845' : '#E2543E';
  document.getElementById('scoreNum').textContent = score;
  document.getElementById('resumenText').textContent = entry.resumen;
  document.getElementById('verifyDate').textContent = new Date(entry.date).toLocaleString('es-AR');
  document.getElementById('verifyHash').textContent = entry.id;
  document.getElementById('docName').value = entry.name;
  buildFilterTabs();
  renderClauses();
  switchView('analyze');
  goToStep(3);
  document.getElementById('pill-3').classList.add('done');
  const results = document.getElementById('results');
  results.style.display = 'block';
  requestAnimationFrame(() => {
    results.classList.add('show');
    document.getElementById('seal-fg').style.strokeDashoffset = offset;
    document.getElementById('seal-fg').style.stroke = color;
  });
}

function deleteFromHistorial(id) {
  const hist = getHistorial().filter(h => h.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(hist));
  renderHistorial();
}

function copyHash() { navigator.clipboard.writeText(document.getElementById('verifyHash').textContent); }

function resetAll() {
  document.getElementById('jsonInput').value = '';
  document.getElementById('docName').value = '';
  document.getElementById('docTextInput').value = '';
  extractedDocText = '';
  document.getElementById('fileOk').textContent = '';
  document.getElementById('extractStatus').style.display = 'none';
  document.getElementById('results').style.display = 'none';
  document.getElementById('results').classList.remove('show');
  document.getElementById('errorMsg').style.display = 'none';
  checkGenButton();
  goToStep(1);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/* ================= SECCIÓN EMPRESAS ================= */
let extractedRefText = '';
let currentCompanyPrompt = '';

const COMPANY_PROMPT_TEMPLATE_HEADER = `[SISTEMA]
Sos un asistente legal que redacta contratos claros, balanceados y justos para ambas partes. Tu objetivo es evitar cláusulas abusivas.

Al redactar, evitá activamente estos 10 patrones de cláusulas abusivas (son los mismos criterios que usamos para detectar riesgo del lado del consumidor):

1. Renovación automática silenciosa sin aviso claro
2. Cesión de datos a terceros sin justificación
3. Cambios unilaterales de términos sin notificación
4. Renuncia forzada a derechos de reclamo / arbitraje impuesto
5. Penalidades desproporcionadas
6. Limitación de responsabilidad excesiva
7. Dificultad artificial para cancelar/dar de baja
8. Uso no declarado de datos para entrenar IA
9. Licencias excesivamente amplias sobre contenido del usuario
10. Vigencia de obligaciones post-cancelación sin justificación razonable

Redactá el contrato completo, en español, con formato de documento legal (cláusulas numeradas), listo para revisión de un profesional. Al final agregá una nota breve aclarando que es un borrador generado por IA y debe ser revisado por un abogado antes de su uso. Respondé solamente con el texto del contrato, sin explicaciones adicionales antes o después.

[USUARIO]
Redactá un borrador de contrato con estos datos:

`;

const COMPANY_PROMPT_AVOID = ``;

function goToCompanyStep(n) {
  [1,2,3].forEach(i => {
    document.getElementById('estep-' + i).classList.toggle('active', i === n);
    const pill = document.getElementById('epill-' + i);
    pill.classList.toggle('active', i === n);
    pill.classList.toggle('done', i < n);
  });
  document.getElementById('companyResults').style.display = 'none';
}

function setRefMode(mode) {
  document.querySelectorAll('#estep-1 .doc-input-tab').forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
  document.getElementById('refModePdf').style.display = mode === 'pdf' ? 'block' : 'none';
  document.getElementById('refModeText').style.display = mode === 'text' ? 'block' : 'none';
  document.getElementById('refModeNone').style.display = mode === 'none' ? 'block' : 'none';
}

const refDropZone = document.getElementById('refDropZone');
if (refDropZone) {
  ['dragover','dragleave','drop'].forEach(evt => {
    refDropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      refDropZone.classList.toggle('dragover', evt === 'dragover');
      if (evt === 'drop' && e.dataTransfer.files.length) extractRefPdf(e.dataTransfer.files[0]);
    });
  });
}

function handleRefPdfFile(event) {
  const file = event.target.files[0];
  if (file) extractRefPdf(file);
}

async function extractRefPdf(file) {
  const status = document.getElementById('refExtractStatus');
  const fileOk = document.getElementById('refFileOk');
  status.style.display = 'block';
  status.textContent = 'Leyendo PDF...';
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      fullText += content.items.map(it => it.str).join(' ') + '\n\n';
    }
    extractedRefText = fullText.trim();
    status.textContent = `✓ Referencia leída (${pdf.numPages} páginas)`;
    fileOk.textContent = '✓ ' + file.name;
  } catch (err) {
    status.textContent = 'No pudimos leer este PDF. Probá pegando el texto.';
    extractedRefText = '';
  }
}

function generateCompanyPrompt() {
  const type = document.getElementById('contractType').value;
  const company = document.getElementById('companyName').value.trim() || '[Nombre de la empresa]';
  const counterpart = document.getElementById('counterpartRole').value.trim() || '[Contraparte]';
  const jurisdiction = document.getElementById('jurisdiction').value.trim() || 'Argentina';
  const keyPoints = document.getElementById('keyPoints').value.trim() || 'sin puntos adicionales especificados';

  const refMode = document.querySelector('#estep-1 .doc-input-tab.active').dataset.mode;
  let refText = '';
  if (refMode === 'pdf') refText = extractedRefText;
  if (refMode === 'text') refText = document.getElementById('refTextInput').value.trim();

  let body = `- Tipo de contrato: ${type}
- Empresa/parte que ofrece: ${company}
- Contraparte: ${counterpart}
- Jurisdicción: ${jurisdiction}
- Puntos clave a incluir: ${keyPoints}
`;

  if (refText) {
    body += `
Usá el siguiente contrato como referencia de estructura y estilo (pero corrigiendo cualquier cláusula abusiva que tenga):

"""
${refText}
"""
`;
  }

  currentCompanyPrompt = COMPANY_PROMPT_TEMPLATE_HEADER + body + COMPANY_PROMPT_AVOID;
  document.getElementById('companyPromptPreview').textContent = currentCompanyPrompt;
  goToCompanyStep(2);
}

function copyCompanyPrompt() {
  navigator.clipboard.writeText(currentCompanyPrompt);
  const btn = event.target;
  const original = btn.textContent;
  btn.textContent = '✓ Copiado';
  setTimeout(() => { btn.textContent = original; }, 1500);
}

function renderCompanyDoc() {
  const text = document.getElementById('companyResultInput').value.trim();
  if (!text) return;
  document.getElementById('companyDocText').textContent = text;
  document.getElementById('companyResults').style.display = 'block';
  document.getElementById('epill-3').classList.add('done');
  document.getElementById('companyResults').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetCompanyAll() {
  document.getElementById('companyName').value = '';
  document.getElementById('counterpartRole').value = '';
  document.getElementById('keyPoints').value = '';
  document.getElementById('refTextInput').value = '';
  document.getElementById('companyResultInput').value = '';
  extractedRefText = '';
  document.getElementById('refFileOk').textContent = '';
  document.getElementById('refExtractStatus').style.display = 'none';
  document.getElementById('companyResults').style.display = 'none';
  goToCompanyStep(1);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ================= ASISTENTE DE EMAIL ================= */
let currentMailPrompt = '';
let currentMailResult = null;

const MAIL_PROMPT_HEADER = `[SISTEMA]
Sos un asistente de redacción de emails profesionales en español. Escribís mensajes claros, breves, y en el tono solicitado, sin relleno innecesario ni frases hechas vacías.

Reglas:
- Respetá estrictamente el tono pedido (formal, amigable, directo o persuasivo).
- Si es una respuesta a un email recibido, respondé puntualmente lo que corresponda, sin ignorar el contenido original.
- Si es un seguimiento/recordatorio, sé breve y cortés, sin sonar insistente.
- Cerrá siempre con la firma indicada.
- No inventes datos que no te dieron (fechas, nombres, montos) — si falta algo importante, dejá un placeholder entre corchetes, ej: [FECHA].

Respondé SOLAMENTE con un JSON válido, sin texto antes ni después, con esta estructura exacta:

{
  "asunto": "línea de asunto del email",
  "cuerpo": "el texto completo del email, incluyendo saludo inicial y firma al final"
}

[USUARIO]
Redactá un email con estos datos:

`;

function toggleMailOriginal() {
  const type = document.getElementById('mailType').value;
  document.getElementById('mailOriginalWrap').style.display = type === 'respuesta' ? 'block' : 'none';
}

function goToMailStep(n) {
  [1, 2, 3].forEach(i => {
    document.getElementById('mailstep-' + i).classList.toggle('active', i === n);
    const pill = document.getElementById('mailpill-' + i);
    pill.classList.toggle('active', i === n);
    pill.classList.toggle('done', i < n);
  });
  document.getElementById('mailResults').style.display = 'none';
}

function generateMailPrompt() {
  const type = document.getElementById('mailType').value;
  const typeLabel = { nuevo: 'Email nuevo', respuesta: 'Respuesta a un email recibido', seguimiento: 'Seguimiento / recordatorio' }[type];
  const tone = document.getElementById('mailTone').value;
  const to = document.getElementById('mailTo').value.trim() || '(no especificado)';
  const signature = document.getElementById('mailSignature').value.trim() || '[TU NOMBRE]';
  const topic = document.getElementById('mailTopic').value.trim();

  if (!topic) return;

  let body = `- Tipo de mensaje: ${typeLabel}
- Tono: ${tone}
- Destinatario: ${to}
- Firma: ${signature}
- Tema / qué se quiere decir: ${topic}
`;

  if (type === 'respuesta') {
    const original = document.getElementById('mailOriginalText').value.trim();
    if (original) {
      body += `
Email original que se está respondiendo:

"""
${original}
"""
`;
    }
  }

  currentMailPrompt = MAIL_PROMPT_HEADER + body;
  document.getElementById('mailPromptPreview').textContent = currentMailPrompt;
  goToMailStep(2);
}

function copyMailPrompt() {
  navigator.clipboard.writeText(currentMailPrompt);
  const btn = event.target;
  const original = btn.textContent;
  btn.textContent = '✓ Copiado';
  setTimeout(() => { btn.textContent = original; }, 1500);
}

function renderMailResult() {
  const raw = document.getElementById('mailResultInput').value.trim();
  const errorMsg = document.getElementById('mailErrorMsg');

  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    errorMsg.style.display = 'block';
    document.getElementById('mailResults').style.display = 'none';
    return;
  }
  errorMsg.style.display = 'none';

  currentMailResult = data;
  document.getElementById('mailAsuntoText').textContent = data.asunto || '(sin asunto)';
  document.getElementById('mailCuerpoText').textContent = data.cuerpo || '';
  document.getElementById('mailResults').style.display = 'block';
  document.getElementById('mailpill-3').classList.add('done');
  document.getElementById('mailResults').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function openMailto() {
  if (!currentMailResult) return;
  const to = document.getElementById('mailTo').value.trim();
  const subject = encodeURIComponent(currentMailResult.asunto || '');
  const bodyText = encodeURIComponent(currentMailResult.cuerpo || '');
  window.location.href = `mailto:${to}?subject=${subject}&body=${bodyText}`;
}

function copyMailResult() {
  if (!currentMailResult) return;
  const text = `Asunto: ${currentMailResult.asunto}\n\n${currentMailResult.cuerpo}`;
  navigator.clipboard.writeText(text);
  const btn = event.target;
  const original = btn.textContent;
  btn.textContent = '✓ Copiado';
  setTimeout(() => { btn.textContent = original; }, 1500);
}

function resetMailAll() {
  document.getElementById('mailTo').value = '';
  document.getElementById('mailSignature').value = '';
  document.getElementById('mailTopic').value = '';
  document.getElementById('mailOriginalText').value = '';
  document.getElementById('mailResultInput').value = '';
  document.getElementById('mailResults').style.display = 'none';
  currentMailResult = null;
  goToMailStep(1);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}