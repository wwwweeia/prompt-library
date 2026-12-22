import {createApp,host,port} from './http.mjs';
import {renderPage} from './library.mjs';
renderPage();
const server=createApp();
server.listen(port,host);
for(const sig of ['SIGINT','SIGTERM']) process.on(sig,()=>server.close());
