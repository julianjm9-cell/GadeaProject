const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');

function loadDashboard() {
  const html = fs.readFileSync(require('node:path').join(__dirname, 'index.html'), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script, 'admin script is present');
  const elements = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, {
      value: '', innerHTML: '', textContent: '', hidden: false,
      classList: { add() {}, remove() {}, toggle() {} },
      setAttribute() {}, reset() {}, focus() {}, scrollIntoView() {}, replaceChildren() { this.innerHTML = ''; }
    });
    return elements.get(id);
  };
  const context = vm.createContext({
    document: { getElementById: element, querySelector: element, querySelectorAll: () => [] },
    localStorage: { getItem: () => '', removeItem() {} },
    window: { addEventListener() {} }, location: { hash: '' }, history: { replaceState() {} }, setTimeout: () => 0, clearTimeout() {},
    console, Date, Math, JSON, setInterval: () => 0
  });
  vm.runInContext(script, context);
  return { context, element, run: source => vm.runInContext(source, context) };
}

test('HazloTú muestra el aviso de cita y limpia el contacto al cerrar sesión', async () => {
  const {run, element} = loadDashboard();
  run(`token='session-trial'; api=async path=>{
    if(path!=='/admin/hazlotu-appointments') throw Error(path);
    return {appointments:[{date:'2026-12-10',time:'16:00',mode:'video',contact:'demo@example.invalid'}]};
  }`);
  await run('loadHazlotuAppointments()');
  assert.match(element('hazlotuAppointments').innerHTML, /10\/12\/2026 · 16:00/);
  assert.match(element('hazlotuAppointments').innerHTML, /Videollamada · demo@example\.invalid/);
  run('logout()');
  assert.equal(element('hazlotuAppointments').innerHTML, '');
});

test('una consulta de citas anterior no bloquea la siguiente sesión', async () => {
  const {run, element} = loadDashboard();
  const previous = run(`token='previous-session';
    api=()=>new Promise(resolve=>{globalThis.resolvePrevious=resolve;});
    loadHazlotuAppointments()`);
  await run(`logout(); token='next-session';
    api=async()=>({appointments:[{date:'2026-12-10',time:'16:00',mode:'video',contact:'nueva@example.invalid'}]});
    loadHazlotuAppointments()`);
  run(`resolvePrevious({appointments:[{date:'2026-12-10',time:'10:00',mode:'video',contact:'anterior@example.invalid'}]})`);
  await previous;
  assert.match(element('hazlotuAppointments').innerHTML, /nueva@example\.invalid/);
  assert.doesNotMatch(element('hazlotuAppointments').innerHTML, /anterior@example\.invalid/);
});

test('a late dashboard load cannot reopen a closed administrative session', async () => {
  const {run,element}=loadDashboard();
  run(`token='session-trial';globalThis.pending=[];globalThis.renders=0;renderAll=()=>{renders++};api=path=>new Promise(resolve=>pending.push(()=>resolve(path==='/admin/accounts'?{accounts:[{id:'old-user'}]}:path==='/admin/profesor-ads'?{ads:[]}:[])))`);
  const loading=run('loadAll()');
  run('logout();pending.forEach(done=>done())');await loading;
  assert.equal(element('authScreen').hidden,false);
  assert.equal(element('adminPage').hidden,true);
  assert.equal(run('renders'),0);
  assert.equal(run('accounts.length'),0);
});

test('the overview does not duplicate app or user controls', () => {
  const { run, element } = loadDashboard();
  run(`accounts=[{id:'u1',is_active:true,accesses:[{product_code:'ESO_ADULTOS',effective_status:'active',used_credits:4}]}];ai={capabilities:[{configured:true}]};renderOverview()`);
  assert.match(element('globalMetrics').innerHTML, /ESO Adultos/);
  assert.match(element('globalMetrics').innerHTML, /1 usuario/);
  assert.match(element('globalMetrics').innerHTML, /Modelos de IA/);
  assert.match(element('availabilityOverview').innerHTML, /CAMBRIDGE/);
  assert.match(element('availabilityOverview').innerHTML, /HAZLOTU/);
  assert.doesNotMatch(fs.readFileSync(require('node:path').join(__dirname, 'index.html'), 'utf8'), /id="view-users"|id="appCards"|id="recentUsage"|id="alerts"/);
});

test('teacher ads render as separate responsive moderation cards', () => {
  const { run, element } = loadDashboard();
  run(`ads=[
    {id:'ad-1',name:'Lucía',headline:'Clases de refuerzo',location:'Madrid',levels:'1.º ESO, 2.º ESO',subjects:'Matemáticas, Lengua',status:'active',reports:2,image_url:'/sample.webp'},
    {id:'ad-2',name:'Álvaro',location:'Online',levels:'',subjects:'Inglés',status:'removed',reports:0}
  ];renderAds()`);
  const html = element('adsTable').innerHTML;
  assert.equal((html.match(/class="ad-admin-card"/g) || []).length, 2);
  assert.match(html, /<span>Cursos<\/span><p>1.º ESO, 2.º ESO<\/p>/);
  assert.match(html, /<span>Asignaturas<\/span><p>Matemáticas, Lengua<\/p>/);
  assert.match(html, /Ver denuncias/);
  assert.match(html, /Restaurar/);
  assert.doesNotMatch(html, /<table|<tr|<td/);
});

test('each app switch pauses and resumes only the selected product', async () => {
  const { run } = loadDashboard();
  run(`globalThis.confirm=()=>true;globalThis.calls=[];appAvailability={CAMBRIDGE:{paused:false},ESO_ADULTOS:{paused:false}};api=async(path,options)=>{const body=JSON.parse(options.body);calls.push({path,body});return {product_code:'CAMBRIDGE',paused:body.paused}};renderAll=()=>{}`);
  assert.match(run(`availabilityControl('CAMBRIDGE')`), /aria-checked="true"/);
  await run(`toggleAppAvailability('CAMBRIDGE')`);
  assert.equal(run('calls[0].path'), '/admin/app-availability/CAMBRIDGE');
  assert.equal(run('calls[0].body.paused'), true);
  assert.equal(run('appAvailability.ESO_ADULTOS.paused'), false);
  assert.match(run(`availabilityControl('CAMBRIDGE')`), /aria-checked="false"/);
  await run(`toggleAppAvailability('CAMBRIDGE')`);
  assert.equal(run('calls[1].body.paused'), false);
});

test('HazloTú password is sent only when both fields match', async () => {
  const {run, element} = loadDashboard();
  run(`globalThis.calls=[];api=async(path,options)=>{calls.push({path,body:JSON.parse(options.body)});return {configured:true}}`);
  element('hazlotuPassword').value='clave-privada-2026';
  element('hazlotuPasswordConfirm').value='otra-clave';
  await run('saveHazlotuAccess({preventDefault(){}})');
  assert.equal(run('calls.length'),0);
  element('hazlotuPasswordConfirm').value='clave-privada-2026';
  await run('saveHazlotuAccess({preventDefault(){}})');
  assert.equal(run('calls[0].path'),'/admin/hazlotu-access');
  assert.equal(element('hazlotuPassword').value,'');
});

test('Pixabay key is saved from connections without changing models', async () => {
  const {run, element}=loadDashboard();
  run(`ai={apps:{},capabilities:[]};globalThis.calls=[];api=async(path,options)=>{calls.push({path,body:JSON.parse(options.body)});return {apps:{},capabilities:[],pixabay_configured:true}}`);
  element('pixabayKey').value='12345678-'+'a'.repeat(32);
  await run('saveConnections({preventDefault(){}})');
  assert.equal(run('calls[0].path'),'/admin/ai-settings/keys');
  assert.equal(run('calls[0].body.pixabay_api_key'),'12345678-'+'a'.repeat(32));
  assert.equal(element('pixabayKey').value,'');
});

test('editing an ESO student grants credits only to ESO', async () => {
  const { run, element } = loadDashboard();
  run(`currentApp='eso';users=[{id:'u1',email:'alumno@example.com',full_name:'Alumno',is_active:true}];accounts=[{id:'u1',email:'alumno@example.com',full_name:'Alumno',is_active:true,accesses:[{product_code:'ESO_ADULTOS',status:'active',effective_status:'active',total_credits:20,used_credits:5,available_credits:15,expires_at:'2027-01-01T00:00:00Z'},{product_code:'DIPLOMATOR',status:'active',effective_status:'active',total_credits:40,used_credits:10,available_credits:30}]}];renderApp();openUser('u1')`);
  assert.match(element('appUsersTable').innerHTML, /alumno@example.com/);
  assert.equal(element('editAvailable').value, 15);
  assert.equal(element('editUsed').value, 5);
  element('editAvailable').value = '23';
  run(`globalThis.calls=[];api=async(path,options)=>{calls.push({path,body:JSON.parse(options.body)});return {ok:true}};loadAll=async()=>{}`);
  await run('saveSelectedUser({preventDefault(){}})');
  const calls = run('calls');
  assert.equal(calls.length, 2);
  assert.equal(calls[1].path, '/admin/users/u1/access/ESO_ADULTOS');
  assert.equal(calls[1].body.usage_limit, 28);
  assert.equal(calls[0].body.email, 'alumno@example.com');
});

test('an existing blocked account must be explicitly reactivated', async () => {
  const { run, element } = loadDashboard();
  run(`currentApp='eso';users=[{id:'u2',email:'bloqueado@example.com',full_name:'Bloqueado',role:'user',is_active:false,organization_id:'org1'}];accounts=[{id:'u2',email:'bloqueado@example.com',is_active:false,accesses:[]}];orgs=[];globalThis.calls=[];api=async(path,options)=>{calls.push({path,body:JSON.parse(options.body)});return {ok:true}};loadAll=async()=>{}`);
  element('newEmail').value = 'bloqueado@example.com';
  element('newLimit').value = '30';
  element('newDays').value = '90';
  run('updateCreateAccountHint()');
  assert.equal(element('newReactivateBox').hidden, false);
  assert.equal(element('newReactivate').required, true);
  assert.equal(element('newPassword').required, false);
  element('newReactivate').checked = true;
  await run('createAppUser({preventDefault(){},target:{reset(){}}})');
  const calls = run('calls');
  assert.equal(calls[0].path, '/admin/licenses');
  assert.equal(calls[0].body.product_code, 'ESO_ADULTOS');
  assert.equal(calls[1].path, '/admin/users/u2');
  assert.equal(calls[1].body.is_active, true);
});

test('a new account is created inside the selected app', async () => {
  const { run, element } = loadDashboard();
  run(`currentApp='cambridge';users=[];accounts=[];orgs=[{id:'org-cam',name:'Educa Suite - Cambridge'}];globalThis.calls=[];api=async(path,options)=>{calls.push({path,body:JSON.parse(options.body)});return path==='/admin/users'?{id:'new-user',organization_id:'org-cam'}:{ok:true}};loadAll=async()=>{}`);
  element('newEmail').value = 'nuevo@example.com';
  element('newPassword').value = 'password123';
  element('newName').value = 'Nuevo alumno';
  element('newLimit').value = '50';
  element('newDays').value = '365';
  await run('createAppUser({preventDefault(){},target:{reset(){}}})');
  const calls = run('calls');
  assert.equal(calls[0].path, '/admin/users');
  assert.equal(calls[1].path, '/admin/licenses');
  assert.equal(calls[1].body.product_code, 'CAMBRIDGE');
  assert.equal(calls[1].body.usage_limit, 50);
});
