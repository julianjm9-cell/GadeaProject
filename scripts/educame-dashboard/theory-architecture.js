import { icon } from './icons.js';
import { lessonLink } from './theory-map.js';
import { architecture } from './theory-architecture-data.js';

const architectureLink = id => '#teoria/arquitectura/' + id;

export function setupArchitecture({ element, lessonIndex, learned }) {
  const graph = document.querySelector('#theory-architecture-graph');
  const detail = document.querySelector('#theory-architecture-detail');
  const overview = document.querySelector('#theory-overview');
  const progress = document.querySelector('#theory-overview-progress');
  const components = architecture.flatMap(layer => layer.components);
  const nodes = new Map();

  function link(label, href, className = 'text-link') {
    const anchor = element('a', className, label);
    anchor.href = href;
    return anchor;
  }

  for (const layer of architecture) {
    const band = element('li', 'architecture-layer');
    band.dataset.color = layer.color;
    const title = element('h2', '', layer.title);
    const items = element('div', 'architecture-nodes');
    for (const component of layer.components) {
      const card = link('', architectureLink(component.id), 'architecture-node');
      const mark = icon(component.icon);
      if (component.icon.startsWith('brand-')) mark.classList.add('theory-tech-brand');
      const count = element('span', 'architecture-node-progress');
      card.append(mark, element('strong', '', component.title), element('span', 'muted', component.stack), count);
      nodes.set(component.id, { card, count });
      items.append(card);
    }
    const connector = element('p', 'architecture-connector');
    connector.append(element('span', 'architecture-arrow', layer === architecture.at(-1) ? '↺' : '↓'), layer.connection);
    connector.firstChild.setAttribute('aria-hidden', 'true');
    band.append(title, items, connector);
    graph.append(band);
  }

  function lessonList(component) {
    const list = element('ol', 'architecture-lessons');
    for (const id of component.lessons) {
      const row = element('li');
      const anchor = link(lessonIndex.get(id).lesson.title, lessonLink(id), 'architecture-lesson');
      const done = learned.has(id);
      anchor.prepend(icon(done ? 'check' : 'book'));
      anchor.append(element('span', 'architecture-lesson-state', done ? 'Aprendida' : 'Por aprender'));
      row.append(anchor);
      list.append(row);
    }
    return list;
  }

  function exampleCard({ title, steps, image }) {
    const wrapper = element('section', 'architecture-example');
    wrapper.append(element('h3', '', title));
    const list = element('ol');
    for (const step of steps) list.append(element('li', '', step));
    wrapper.append(list);
    if (image) {
      const [source, caption] = image;
      const figure = element('figure', 'theory-preview');
      const picture = element('img');
      picture.src = source;
      picture.alt = '';
      picture.loading = 'lazy';
      picture.decoding = 'async';
      figure.append(picture, element('figcaption', '', caption));
      wrapper.append(figure);
    }
    return wrapper;
  }

  function open(id, focusDetail = true) {
    const selected = components.find(component => component.id === id);
    const known = [...lessonIndex.keys()].filter(key => learned.has(key)).length;
    progress.max = lessonIndex.size;
    progress.value = known;
    overview.querySelector('#theory-overview-status').textContent = `${known} de ${lessonIndex.size} lecciones aprendidas`;
    const recommended = [...lessonIndex.keys()].find(key => !learned.has(key));
    const resume = overview.querySelector('#theory-overview-resume');
    resume.hidden = !recommended;
    if (recommended) {
      resume.href = lessonLink(recommended);
      resume.textContent = 'Continuar · ' + lessonIndex.get(recommended).lesson.title;
    }

    for (const component of components) {
      const { card, count } = nodes.get(component.id);
      count.textContent = `${component.lessons.filter(key => learned.has(key)).length}/${component.lessons.length} lecciones`;
      if (component === selected) card.setAttribute('aria-current', 'location');
      else card.removeAttribute('aria-current');
    }
    detail.hidden = !selected;
    if (!selected) return;

    const heading = element('h2', '', selected.title);
    heading.tabIndex = -1;
    const introduction = element('div', 'architecture-detail-intro');
    introduction.append(heading, element('p', '', selected.detail));
    const routes = element('nav', 'architecture-related');
    routes.setAttribute('aria-label', 'Recorridos y pantallas de ' + selected.title);
    for (const [map, stage, label] of selected.maps) routes.append(link(label, '#teoria/mapa/' + map + '/' + stage, 'button secondary'));
    for (const [label, route] of selected.links) routes.append(link(label, '#' + route, 'theory-related-link'));
    routes.append(link('Volver al mapa general', '#teoria', 'text-link'));
    introduction.append(routes);

    const study = element('section', 'architecture-study');
    study.append(element('h3', '', 'Tu ruta de aprendizaje'));
    const next = selected.lessons.find(key => !learned.has(key));
    if (next) study.append(link('Siguiente · ' + lessonIndex.get(next).lesson.title, lessonLink(next), 'button primary'));
    else study.append(element('p', 'muted', 'Has completado las lecciones de este componente.'));
    study.append(lessonList(selected));
    detail.replaceChildren(introduction, study, exampleCard(selected.example));
    if (focusDetail) heading.focus();
  }

  function atLesson(id) {
    const matches = components.filter(component => component.lessons.includes(id));
    if (!matches.length) return null;
    const nav = element('nav', 'theory-related');
    nav.setAttribute('aria-label', 'Posición en la arquitectura');
    nav.append(element('h4', '', 'En la arquitectura'));
    for (const component of matches) nav.append(link(component.title, architectureLink(component.id), 'theory-related-link'));
    return nav;
  }
  return { open, atLesson };
}
