import { spawn, execFile } from 'node:child_process';

// A deadline covers the process and inherited pipes, including its descendants.
export function runCommand(program, args, { timeout = 60_000, maxBuffer = 8 * 1024 * 1024, input, ...options } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(program, args, { ...options, windowsHide: true,
      detached: process.platform !== 'win32', stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'] });
    if (child.stdin) { child.stdin.on('error', () => {}); child.stdin.end(input); }
    let stdout = '', stderr = '', failure, finished = false, force, fallback;
    const finish = code => {
      if (finished) return;
      finished = true;
      if (failure) stop('SIGKILL');
      clearTimeout(timer); clearTimeout(force); clearTimeout(fallback);
      child.stdout.destroy(); child.stderr.destroy(); child.unref();
      if (failure || code !== 0) {
        const error = failure || Object.assign(new Error('El comando terminó con código ' + code), { code });
        reject(Object.assign(error, { stdout, stderr }));
      } else resolve({ stdout, stderr });
    };
    const stop = signal => {
      if (!child.pid) return;
      if (process.platform === 'win32') execFile('taskkill', ['/PID', String(child.pid), '/T', '/F'],
        { windowsHide: true, timeout: 5000 }, () => {});
      else { try { process.kill(-child.pid, signal); } catch {} }
    };
    const fail = error => {
      if (failure || finished) return;
      failure = error;
      stop('SIGTERM');
      force = setTimeout(() => stop('SIGKILL'), 1000);
      fallback = setTimeout(() => { stop('SIGKILL'); finish(null); }, 6000);
    };
    child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8');
    for (const [stream, append] of [[child.stdout, text => { stdout += text; }], [child.stderr, text => { stderr += text; }]]) {
      stream.on('data', text => {
        if (failure) return;
        append(text);
        if (Buffer.byteLength(stdout) + Buffer.byteLength(stderr) > maxBuffer) fail(Object.assign(new Error('La salida excedió el límite.'), { code: 'ENOBUFS', killed: true }));
      });
    }
    const timer = setTimeout(() => fail(Object.assign(new Error('Se agotó el tiempo de la comprobación.'), { code: 'ETIMEDOUT', killed: true })), timeout);
    child.on('error', error => { failure = error; finish(null); });
    child.on('close', finish);
  });
}
