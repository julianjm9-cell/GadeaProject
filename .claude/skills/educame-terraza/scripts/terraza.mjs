import { main } from '../../../../scripts/educame-dots.mjs';
main().catch(error => { console.error(error.message); process.exitCode = 1; });
