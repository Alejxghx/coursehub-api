import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';

// Los mismos controles que quality.yml. El fallo de un paso detiene el resto.
const demo = process.argv.includes('--demo-failure');
const fixture = 'test/.week13-controlled.e2e.mjs';
const checks = [
  ['Analisis estatico', ['run', 'lint']],
  ['Pruebas unitarias', ['test', '--', '--runInBand']],
  ['Compilacion', ['run', 'build']],
  ['HTTP primera ejecucion', demo ? null : ['run', 'test:week13:run']],
  ['HTTP segunda ejecucion', ['run', 'test:week13:run']],
];
let exitCode = 0;
try {
  if (demo) {
    const original = readFileSync('test/week13.e2e.mjs', 'utf8');
    const changed = original.replace('.expect(200); // DEMO_STATUS',
      '.expect(418); // DEMO_STATUS');
    if (changed === original) throw new Error('No se encontro la expectativa de demostracion');
    writeFileSync(fixture, changed, { flag: 'wx' });
  }
  for (const [label, args] of checks) {
    console.log('\n=== ' + label + ' ===');
    const command = args ? ['npm', args] :
      [process.execPath, ['--test', '--test-reporter=spec', fixture]];
    const result = spawnSync(command[0], command[1], {
      stdio: 'inherit', shell: process.platform === 'win32' && !!args,
    });
    if (result.error) console.error(result.error.message);
    if (result.status !== 0) {
      exitCode = result.status || 1;
      console.error('FALLO: ' + label + '. Se detiene la verificacion.');
      break;
    }
    console.log('OK: ' + label);
  }
} finally {
  if (demo) {
    try { unlinkSync(fixture); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
}
if (!exitCode) console.log('\nCALIDAD LOCAL APROBADA: todos los controles terminaron correctamente.');
process.exitCode = exitCode;
