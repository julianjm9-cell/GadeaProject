import { icon } from './icons.js';

const $ = id => document.getElementById(id);
const fold = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es');
const categoryIcons = { producto: 'apps', calidad: 'check', crecimiento: 'chart', equipo: 'network' };
const guideRoot = 'https://github.com/julianjm9-cell/GadeaProject/blob/main/';

export function setupFactoryTeam({ api, element, button, editAgent, suggest }) {
  const agentsView = $('factory-agents-view');
  const skillsView = $('factory-skills-view');
  const agentTab = $('factory-show-agents');
  const skillTab = $('factory-show-skills');
  const agentList = $('factory-agents-list');
  const skillList = $('factory-skills-list');
  const agentSearch = $('factory-agent-search');
  const skillSearch = $('factory-skill-search');
  const skillCategory = $('factory-skill-category');
  const create = $('factory-create-agent');
  let directory;
  let catalog;
  let loading;

  function showSkills(show) {
    agentsView.hidden = show;
    skillsView.hidden = !show;
    agentTab.setAttribute('aria-pressed', String(!show));
    skillTab.setAttribute('aria-pressed', String(show));
    agentTab.classList.toggle('secondary', show);
    skillTab.classList.toggle('secondary', !show);
  }

  function card(title, description, glyph, category) {
    const node = element('article', 'card factory-card');
    const header = element('div', 'factory-card-head');
    const art = element('span', 'factory-card-icon tone-' + category);
    art.append(icon(glyph));
    const heading = element('div');
    heading.append(element('h2', '', title));
    header.append(art, heading);
    node.append(header, element('p', 'factory-description', description));
    return { node, heading };
  }

  function renderAgents() {
    if (!directory) return;
    const { profiles, customAgentLimit } = directory;
    $('factory-agent-total').textContent = profiles.length;
    create.disabled = profiles.filter(agent => !agent.builtIn).length >= customAgentLimit;
    const query = fold(agentSearch.value.trim());
    const visible = profiles.filter(agent => fold(agent.name + ' ' + agent.description).includes(query));
    const cards = visible.map(agent => {
      const { node, heading } = card(agent.name, agent.description, 'sparkles', 'equipo');
      heading.append(element('span', 'factory-meta', agent.builtIn ? 'Educame' : 'Personalizado'));
      const suggested = (catalog?.skills || []).filter(skill => skill.agents.includes(agent.id));
      if (suggested.length) {
        const links = element('div', 'factory-skill-links');
        links.setAttribute('aria-label', 'Skills sugeridas');
        for (const skill of suggested) links.append(button(skill.title, () => {
          skillCategory.value = '';
          skillSearch.value = skill.id;
          renderSkills();
          showSkills(true);
          skillSearch.focus();
        }));
        node.append(links);
      }
      const actions = element('div', 'actions factory-card-actions');
      actions.append(button('Editar agente', () => editAgent(agent.id)));
      node.append(actions);
      return node;
    });
    agentList.replaceChildren(...(cards.length ? cards : [element('p', 'muted', 'No hay agentes que coincidan.')]));
  }

  function sourceLink(title, href) {
    const link = element('a', 'text-link', title);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function renderSkills() {
    if (!catalog) return;
    const { skills, categories } = catalog;
    $('factory-skill-total').textContent = skills.length;
    const query = fold(skillSearch.value.trim());
    const category = skillCategory.value;
    const visible = skills.filter(skill => (!category || category === skill.category) &&
      fold([skill.id, skill.title, skill.description].join(' ')).includes(query));
    const cards = visible.map(skill => {
      const { node, heading } = card(skill.title, skill.summary, categoryIcons[skill.category], skill.category);
      heading.append(element('span', 'factory-meta', categories[skill.category]));
      node.append(element('p', 'factory-availability', skill.synced ? 'Codex y Claude · En el proyecto' : 'Codex · Pendiente de sincronizar con Claude'));
      if (skill.needs) node.append(element('p', 'factory-meta', skill.needs));
      const actions = element('div', 'actions factory-card-actions');
      actions.append(button('Usar en un encargo', () => suggest('Usa la skill `' + skill.id + '` de Educame. Lee primero `' + skill.file + '`.\n\nMi encargo: ')));
      actions.append(sourceLink('Guía', guideRoot + skill.file));
      if (skill.source) actions.append(sourceLink('Fuente original', skill.source));
      node.append(actions);
      return node;
    });
    const message = skills.length ? 'No hay skills que coincidan.' : 'Este proyecto aún no tiene skills.';
    skillList.replaceChildren(...(cards.length ? cards : [element('p', 'muted', message)]));
  }

  agentTab.addEventListener('click', () => showSkills(false));
  skillTab.addEventListener('click', () => showSkills(true));
  create.addEventListener('click', () => editAgent(''));
  agentSearch.addEventListener('input', renderAgents);
  skillSearch.addEventListener('input', renderSkills);
  skillCategory.addEventListener('change', renderSkills);

  function open() {
    if (loading) return loading;
    loading = api('/api/skills').then(result => {
      if (JSON.stringify(result) === JSON.stringify(catalog)) return;
      catalog = result;
      const selected = skillCategory.value;
      skillCategory.replaceChildren(new Option('Todas las categorías', ''),
        ...Object.entries(catalog.categories).map(([id, label]) => new Option(label, id)));
      if (Object.hasOwn(catalog.categories, selected)) skillCategory.value = selected;
      renderAgents();
      renderSkills();
    }).catch(() => {
      if (!catalog) skillList.replaceChildren(element('p', 'muted', 'No se pudieron cargar las skills.'),
        button('Volver a cargar', open));
    }).finally(() => { loading = undefined; });
    return loading;
  }

  return {
    open,
    setAgents(data) {
      directory = data;
      renderAgents();
    },
  };
}
