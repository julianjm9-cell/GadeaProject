export function setupDots({ api }) {
  const status = document.querySelector('#dots-status');
  if (!status) return;
  const detail = document.querySelector('#dots-detail');
  const toggle = document.querySelector('#dots-toggle');
  const refresh = document.querySelector('#dots-refresh');
  let enabled = false;
  async function load() {
    try { render(await api('/api/dots/conexion')); }
    catch { status.textContent = 'Sin comprobar'; detail.textContent = 'No se pudo consultar el enlace local.'; }
  }
  function render(data) {
    enabled = data.enabled;
    status.textContent = enabled ? 'Enlace local preparado' : 'Desactivado';
    detail.textContent = data.lastContactAt ? 'Última consulta al enlace local: ' + new Date(data.lastContactAt).toLocaleString('es-ES') + '. El permiso de Dots se gestiona en ChatGPT.' :
      'Autoriza tu ordenador en ChatGPT → perfil de Dots → Computers → Allow access. Ese permiso se comprueba desde ChatGPT.';
    toggle.textContent = enabled ? 'Revocar enlace local' : 'Preparar enlace local';
  }
  toggle.addEventListener('click', async () => {
    toggle.disabled = true;
    try { render(await api('/api/dots/conexion', 'POST', { enabled: !enabled })); }
    catch (error) { detail.textContent = error.message; }
    finally { toggle.disabled = false; }
  });
  refresh.addEventListener('click', load);
  window.addEventListener('hashchange', () => { if (location.hash === '#conexiones') void load(); });
  void load();
}
