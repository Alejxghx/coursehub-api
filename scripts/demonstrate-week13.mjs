import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const digest = () => createHash('sha256')
  .update(readFileSync('test/week13.e2e.mjs')).digest('hex');
const before = digest();
console.log('DEMOSTRACION LOCAL: se espera un fallo HTTP 418 frente al 200 real.');
const failure = spawnSync(process.execPath, ['scripts/quality.mjs', '--demo-failure'],
  { stdio: 'inherit' });
if (failure.status === 0 || failure.error) {
  throw new Error('La demostracion no produjo el fallo esperado');
}
if (digest() !== before) throw new Error('El test original cambio');
console.log('\nFALLO CONTROLADO CONFIRMADO. Test original intacto.');
console.log('EJECUCION FINAL SIN EL FALLO DE PRACTICA.');
const final = spawnSync(process.execPath, ['scripts/quality.mjs'], { stdio: 'inherit' });
if (digest() !== before) throw new Error('El test original cambio');
process.exitCode = final.status || (final.error ? 1 : 0);
