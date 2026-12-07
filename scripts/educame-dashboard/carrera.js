import { icon } from './icons.js';

// Esqueleto del Grado en Ingeniería de Organización Industrial (ETSII · UPV), tomado de la memoria de verificación del título.
// De momento solo bloques y asignaturas con sus títulos; más adelante cada asignatura podrá guardar apuntes.
const modules = {
  fb: ['Formación básica', 60, 'Las bases: matemáticas, física, química, informática, dibujo y empresa.'],
  ri: ['Común a la rama industrial', 60, 'Lo que comparte toda ingeniería industrial: electricidad, mecánica, fluidos y proyectos.'],
  toi: ['Tecnologías de organización industrial', 61.5, 'El corazón del grado: producción, logística, costes, personas y calidad.'],
  og: ['Optatividad general', 10.5, 'Idiomas y prácticas en empresa.'],
  oe: ['Optatividad específica', 36, 'La especialización de cuarto curso, por intensificaciones.'],
  tfg: ['Trabajo fin de grado', 12, 'El proyecto final.'],
};

// [curso, semestre, módulo, materia, asignatura, ECTS]
const core = [
  [1, 'A', 'fb', 'Matemáticas', 'Matemáticas I', 9],
  [1, 'A', 'fb', 'Física', 'Física I', 9],
  [1, 'A', 'fb', 'Química', 'Química', 6],
  [1, 'A', 'fb', 'Informática', 'Informática', 6],
  [1, 'B', 'fb', 'Matemáticas', 'Matemáticas II', 6],
  [1, 'B', 'fb', 'Matemáticas', 'Estadística', 6],
  [1, 'B', 'fb', 'Física', 'Física II', 6],
  [1, 'B', 'fb', 'Expresión gráfica', 'Expresión Gráfica', 6],
  [1, 'B', 'fb', 'Empresa', 'Empresa y Economía Industrial', 6],
  [2, 'A', 'ri', 'Electrotecnia, electrónica y automática', 'Sistemas automáticos', 4.5],
  [2, 'A', 'ri', 'Mecánica y materiales', 'Ciencia de materiales', 4.5],
  [2, 'A', 'ri', 'Termodinámica y mecánica de fluidos', 'Termodinámica', 4.5],
  [2, 'A', 'ri', 'Producción industrial, proyectos y medio ambiente', 'Tecnología del medio ambiente', 4.5],
  [2, 'A', 'ri', 'Producción industrial, proyectos y medio ambiente', 'Fundamentos de Organización de Empresas', 4.5],
  [2, 'A', 'ri', 'Producción industrial, proyectos y medio ambiente', 'Sistemas de Producción y Fabricación', 4.5],
  [2, 'A', 'toi', 'Organización de la producción', 'Estudio del Trabajo', 4.5],
  [2, 'B', 'ri', 'Electrotecnia, electrónica y automática', 'Teoría de circuitos', 4.5],
  [2, 'B', 'ri', 'Mecánica y materiales', 'Elasticidad y resistencia de materiales', 4.5],
  [2, 'B', 'ri', 'Mecánica y materiales', 'Teoría de máquinas', 4.5],
  [2, 'B', 'ri', 'Termodinámica y mecánica de fluidos', 'Transmisión de calor', 4.5],
  [2, 'B', 'ri', 'Termodinámica y mecánica de fluidos', 'Mecánica de fluidos', 4.5],
  [2, 'B', 'toi', 'Organización de la producción', 'Diseño de Sistemas Productivos y Logísticos', 6],
  [3, 'AB', 'toi', 'Métodos cuantitativos de organización industrial', 'Métodos Cuantitativos de Organización Industrial', 9],
  [3, 'A', 'ri', 'Electrotecnia, electrónica y automática', 'Sistemas electrónicos', 4.5],
  [3, 'A', 'toi', 'Organización de la producción', 'Planificación de Producción e Inventario', 4.5],
  [3, 'A', 'toi', 'Administración de empresas industriales', 'Análisis contable y financiero para la Organización Industrial', 4.5],
  [3, 'A', 'toi', 'Administración de empresas industriales', 'Recursos Humanos en empresas industriales', 4.5],
  [3, 'A', 'toi', 'Administración de empresas industriales', 'Análisis y comercialización de productos y servicios de base tecnológica', 4.5],
  [3, 'A', 'og', 'Optatividad general', 'Lengua 1', 4.5],
  [3, 'B', 'toi', 'Organización de la producción', 'Programación y Control de Producción y Operaciones', 4.5],
  [3, 'B', 'toi', 'Economía industrial', 'Competitividad e innovación en la empresa', 4.5],
  [3, 'B', 'toi', 'Economía industrial', 'Análisis de costes y selección de inversiones industriales', 4.5],
  [3, 'B', 'toi', 'Sistemas integrados de información', 'Sistemas Integrados de Información para la Organización Industrial', 6],
  [3, 'B', 'toi', 'Control de la calidad', 'Control Estadístico de la Calidad', 4.5],
  [4, 'A', 'ri', 'Producción industrial, proyectos y medio ambiente', 'Proyectos', 6],
  [4, 'A', 'og', 'Optatividad general', 'Lengua 2', 6],
  [4, 'A', 'og', 'Optatividad general', 'Prácticas externas', 6],
  [4, 'B', 'tfg', 'Trabajo fin de grado', 'Trabajo Fin de Grado', 12],
];

// Optatividad específica de cuarto: intensificaciones de 18 ECTS. [nombre, semestre, [[asignatura, ECTS]]]
const tracks = [
  ['Común vía Organización Industrial', 'A', [['Gestión de la Calidad Total', 4.5], ['Creación y Dirección de equipos de alto rendimiento', 4.5],
    ['Seguridad y Prevención de Riesgos Laborales. Legislación Básica para Empresas industriales', 4.5], ['Dirección estratégica', 4.5]]],
  ['Producción y logística', 'B', [['Logística de distribución directa e inversa', 6], ['Diseño y Gestión de almacenes', 6], ['Mantenimiento de Sistemas Productivos', 6]]],
  ['Innovación y creación de empresas', 'B', [['Valoración de intangibles y Protección de la Innovación industrial', 6], ['Inteligencia competitiva y Vigilancia Tecnológica', 6],
    ['Consultoría estratégica y Creación de Empresas', 6]]],
  ['Sistemas integrados de información y gestión del conocimiento', 'B', [['Gestión por Procesos de negocio. Implantación, Desarrollo y Simulación', 6],
    ['Sistemas de Información y Gestión del Conocimiento', 6], ['Sistemas Integrados de Información en Empresas industriales', 6]]],
  ['Diseño de plantas industriales', 'B', [['Plantas Industriales. Distribución en Planta y exigencias ambientales', 7.5], ['Proyectos de Plantas Industriales', 6],
    ['Diseño Avanzado de Sistemas de Producción', 4.5]]],
  ['Ingeniería de fabricación', 'B', [['Fabricación Asistida por Ordenador', 6], ['Sistemas de Producción Automatizados', 7.5], ['Integración de Sistemas Informáticos en la industria', 4.5]]],
  ['Tecnologías industriales 1', 'A', [['Estructuras', 6], ['Tecnología de máquinas', 6], ['Tecnología Eléctrica', 6], ['Máquinas Hidráulicas', 4.5],
    ['Ingeniería Gráfica', 4.5], ['Tecnología de la Construcción', 4.5]]],
  ['Tecnologías industriales 2', 'B', [['Máquinas Eléctricas', 4.5], ['Tecnología Automática', 6], ['Máquinas Térmicas', 4.5], ['Tecnología de Materiales', 4.5],
    ['Tecnología Electrónica', 6], ['Tecnología Energética', 4.5], ['Tecnología Informática Industrial', 4.5]]],
];

export const degree = { modules, core, tracks };
const semesterNames = { A: 'Primer cuatrimestre', B: 'Segundo cuatrimestre', AB: 'Anual' };
const ects = value => String(value).replace('.', ',') + ' ECTS';
const searchable = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es');

export function setupCarrera({ element }) {
  const $ = id => document.getElementById(id);
  const plan = $('carrera-plan'), search = $('carrera-search');
  let course = 'todos', built = false;

  function subject([name, credits, module, materia]) {
    const card = element('li', 'carrera-subject mod-' + module);
    card.dataset.search = searchable(`${name} ${materia} ${modules[module][0]}`);
    card.append(element('strong', '', name), element('span', 'carrera-subject-meta', module === 'oe' ? ects(credits) : `${materia} · ${ects(credits)}`));
    return card;
  }

  function build() {
    $('carrera-modules').replaceChildren(...Object.entries(modules).map(([id, [name, credits, description]]) => {
      const chip = element('li', 'carrera-module mod-' + id);
      chip.append(element('span', 'carrera-dot'), element('strong', '', name), element('small', '', `${ects(credits)} · ${description}`));
      return chip;
    }));
    const years = [1, 2, 3, 4].map(year => {
      const block = element('section', 'card carrera-year');
      block.dataset.course = String(year);
      const subjects = core.filter(row => row[0] === year);
      const heading = element('div', 'carrera-year-head');
      heading.append(element('span', 'carrera-year-number', String(year)), element('h2', '', `${['Primer', 'Segundo', 'Tercer', 'Cuarto'][year - 1]} curso`),
        element('span', 'carrera-year-ects', ects(60)));
      block.append(heading);
      const semesters = element('div', 'carrera-semesters');
      for (const semester of ['AB', 'A', 'B']) {
        const rows = subjects.filter(row => row[1] === semester);
        if (!rows.length) continue;
        const column = element('div', 'carrera-semester' + (semester === 'AB' ? ' is-annual' : ''));
        const list = element('ul', 'carrera-subjects');
        list.append(...rows.map(([, , module, materia, name, credits]) => subject([name, credits, module, materia])));
        column.append(element('h3', '', semesterNames[semester]), list);
        semesters.append(column);
      }
      block.append(semesters);
      if (year === 4) {
        const optional = element('div', 'carrera-tracks');
        const intro = element('div', 'carrera-tracks-head');
        intro.append(element('h3', '', 'Optatividad específica · 36 ECTS'), element('p', 'muted', 'Se eligen asignaturas de estas intensificaciones de 18 ECTS.'));
        optional.append(intro);
        const grid = element('div', 'carrera-track-grid');
        grid.append(...tracks.map(([name, semester, items]) => {
          const card = element('section', 'carrera-track');
          const title = element('h4', ''); title.append(icon('book'), document.createTextNode(name));
          const list = element('ul', 'carrera-subjects');
          list.append(...items.map(([subjectName, credits]) => subject([subjectName, credits, 'oe', name])));
          card.append(title, element('span', 'carrera-track-meta', semesterNames[semester]), list);
          return card;
        }));
        optional.append(grid);
        block.append(optional);
      }
      return block;
    });
    plan.replaceChildren(...years);
    const subjectCount = core.length + tracks.reduce((sum, track) => sum + track[2].length, 0);
    $('carrera-summary').textContent = `4 cursos · 240 ECTS · ${subjectCount} asignaturas en ${Object.keys(modules).length} bloques`;
    built = true;
  }

  function filter() {
    const terms = searchable(search.value).trim().split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const year of plan.querySelectorAll('.carrera-year')) {
      const inCourse = course === 'todos' || year.dataset.course === course;
      let yearCount = 0;
      for (const card of year.querySelectorAll('.carrera-subject')) {
        const match = inCourse && terms.every(term => card.dataset.search.includes(term));
        card.hidden = !match;
        if (match) yearCount++;
      }
      for (const group of year.querySelectorAll('.carrera-semester, .carrera-track')) group.hidden = !group.querySelector('.carrera-subject:not([hidden])');
      const tracksBlock = year.querySelector('.carrera-tracks');
      if (tracksBlock) tracksBlock.hidden = !tracksBlock.querySelector('.carrera-subject:not([hidden])');
      year.hidden = !yearCount;
      shown += yearCount;
    }
    for (const button of $('carrera-courses').querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.course === course));
    $('carrera-results').textContent = terms.length || course !== 'todos' ? (shown === 1 ? '1 asignatura' : `${shown} asignaturas`) : '';
    $('carrera-empty').hidden = Boolean(shown);
  }

  $('carrera-courses').addEventListener('click', event => {
    const button = event.target.closest('button[data-course]');
    if (!button) return;
    course = button.dataset.course;
    filter();
  });
  search.addEventListener('input', filter);
  return { open() { if (!built) build(); filter(); } };
}
