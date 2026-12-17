import {readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
for(const pasta of ['backend','frontend','api']) for(const arquivo of readdirSync(pasta)) if(arquivo.endsWith('.js'))execFileSync(process.execPath,['--check',pasta+'/'+arquivo],{stdio:'inherit'});
console.log('Código validado.');
