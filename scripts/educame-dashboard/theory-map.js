import { icon } from './icons.js';
import { ecosystemBridges, ecosystemMaps, technologyDocs, technologyIcons, technologyLessons } from './theory-map-data.js';

const mapLink = (map, stage) => '#teoria/mapa/' + map.id + (stage ? '/' + stage.id : '');
export const lessonLink = id => '#teoria/leccion/' + id;

export function setupTheoryMap({ element, lessonIndex }) {
  const root = document.querySelector('#theory-map');
  const picker = root.querySelector('#theory-map-picker');
  const path = root.querySelector('#theory-map-path');
  const detail = root.querySelector('#theory-map-detail');
  const selectedMap = root.querySelector('#theory-map-title');
  let currentMap;

  function link(label, href, className = 'text-link') {
    const anchor = element('a', className, label);
    anchor.href = href;
    return anchor;
  }

  const mapChoices = new Map(ecosystemMaps.map(map => {
    const choice = link(map.title, mapLink(map), 'theory-map-choice icon-label');
    choice.prepend(icon(map.icon));
    picker.append(choice);
    return [map.id, choice];
  }));

  function buildPath(map) {
    selectedMap.textContent = map.title;
    root.querySelector('#theory-map-description').textContent = map.description;
    const image = root.querySelector('#theory-map-image');
    image.src = map.image[0];
    image.alt = map.image[1];
    for (const [id, choice] of mapChoices) {
      if (id === map.id) choice.setAttribute('aria-current', 'page');
      else choice.removeAttribute('aria-current');
    }

    path.replaceChildren(...map.stages.map(stage => {
      const step = element('li');
      const anchor = link('', mapLink(map, stage), 'theory-map-node');
      anchor.dataset.stage = stage.id;
      const mark = element('span', 'theory-map-node-icon');
      mark.append(icon(stage.icon));
      anchor.append(mark, element('strong', '', stage.title), element('span', 'muted', stage.verb));
      step.append(anchor);
      return step;
    }));
  }

  function showStage(map, stage) {
    for (const anchor of path.querySelectorAll('a')) {
      if (anchor.dataset.stage === stage.id) anchor.setAttribute('aria-current', 'step');
      else anchor.removeAttribute('aria-current');
    }
    const title = element('h3', 'icon-label', stage.title);
    title.tabIndex = -1;
    title.prepend(icon(stage.icon));
    const intro = element('div', 'theory-map-explanation');
    intro.append(title, element('p', '', stage.detail), link(stage.screen[0], '#' + stage.screen[1], 'button secondary'));
    if (stage.tech.length) {
      const stack = element('ul', 'theory-tech-list');
      stack.setAttribute('aria-label', 'Tecnologías de esta etapa');
      for (const [id, name] of stage.tech) {
        const chip = element('li');
        const badge = link(name, lessonLink(technologyLessons[id]), 'theory-tech-chip icon-label');
        const mark = icon(technologyIcons[id]);
        if (technologyIcons[id].startsWith('brand-')) mark.classList.add('theory-tech-brand');
        badge.prepend(mark);
        badge.dataset.tech = id;
        badge.setAttribute('aria-label', 'Aprender sobre ' + name);
        chip.append(badge);
        stack.append(chip);
      }
      intro.append(stack);
      const official = stage.tech.filter(([id]) => technologyDocs[id]);
      if (official.length) {
        const docs = element('details', 'theory-map-docs');
        docs.append(element('summary', '', 'Documentación oficial'));
        const sources = element('ul');
        for (const [id, name] of official) {
          const row = element('li');
          const source = link(name, technologyDocs[id]);
          source.target = '_blank';
          source.rel = 'noopener noreferrer';
          row.append(source);
          sources.append(row);
        }
        docs.append(sources);
        intro.append(docs);
      }
    }
    const reading = element('div', 'theory-map-reading');
    reading.append(element('h4', '', 'Lecciones relacionadas'));
    const lessons = element('ul');
    for (const id of stage.lessons) {
      const row = element('li');
      row.append(link(lessonIndex.get(id).lesson.title, lessonLink(id), 'theory-related-link'));
      lessons.append(row);
    }
    reading.append(lessons);

    const connectionsByMap = new Map((ecosystemBridges[map.id + '/' + stage.id] || []).map(([id, step, label]) => [
      id, link(label, '#teoria/mapa/' + id + '/' + step),
    ]));
    const techIds = new Set(stage.tech.map(([id]) => id));
    for (const other of ecosystemMaps) {
      if (other === map || connectionsByMap.has(other.id)) continue;
      const match = other.stages.find(candidate => candidate.lessons.some(id => stage.lessons.includes(id))
        || candidate.tech.some(([id]) => techIds.has(id)));
      if (match) connectionsByMap.set(other.id, link(match.title, mapLink(other, match)));
    }
    const adjacent = [...connectionsByMap.values()];
    if (adjacent.length) {
      const connections = element('div', 'theory-map-connections');
      connections.append(element('h4', '', 'Conecta con'), ...adjacent);
      reading.append(connections);
    }
    detail.replaceChildren(intro, reading);
    return title;
  }

  function open(id, stageId) {
    const map = ecosystemMaps.find(item => item.id === id) || ecosystemMaps[0];
    const stage = map.stages.find(item => item.id === stageId) || map.stages[0];
    const changed = currentMap !== map;
    if (changed) {
      buildPath(map);
      currentMap = map;
    }
    return showStage(map, stage);
  }

  function related(lesson, section) {
    const sameSection = new Set(section.lessons.map(item => item.id));
    const direct = [];
    const nearby = [];
    for (const map of ecosystemMaps) {
      for (const stage of map.stages) {
        if (stage.lessons.includes(lesson.id) || stage.tech.some(([id]) => technologyLessons[id] === lesson.id)) direct.push({ map, stage });
        else if (stage.lessons.some(id => sameSection.has(id))) nearby.push({ map, stage });
      }
    }
    const stages = direct.length ? direct : nearby.slice(0, 1);
    const ids = [...new Set([...stages.flatMap(({ stage }) => stage.lessons), ...sameSection])].filter(id => id !== lesson.id);
    const group = element('nav', 'theory-related');
    group.setAttribute('aria-label', 'Conexiones de la lección');
    group.append(element('h4', 'icon-label', 'Conecta con'));
    for (const { map, stage } of stages) {
      const back = link(map.title + ' · ' + stage.title, mapLink(map, stage), 'theory-related-link icon-label');
      back.prepend(icon(map.icon));
      group.append(back);
    }
    for (const id of ids.slice(0, 3)) {
      group.append(link(lessonIndex.get(id).lesson.title, lessonLink(id), 'theory-related-link'));
    }
    return group;
  }
  return { open, related };
}
