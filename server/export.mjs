import {mkdirSync, writeFileSync} from 'node:fs';
import {root,renderPage} from './library.mjs';
import {join} from 'node:path';
const dest=join(root,'dist','我的提示词库-离线版.html');
mkdirSync(join(root,'dist'),{recursive:true});
writeFileSync(dest,renderPage());
console.log(dest);
