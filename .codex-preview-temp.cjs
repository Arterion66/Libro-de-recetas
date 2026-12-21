const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
http.createServer((req,res) => {
  const relative = decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/(?:Libro-de-recetas\/)?/, '') || 'index.html';
  const file = path.resolve(root,relative);
  if (!file.startsWith(root + path.sep) || relative.startsWith('.')) { res.writeHead(404).end(); return; }
  fs.readFile(file,(error,body) => {
    if (error) { res.writeHead(404).end(); return; }
    res.writeHead(200,{'Content-Type':types[path.extname(file)] || 'application/octet-stream','Cache-Control':'no-store'}).end(body);
  });
}).listen(5573,'127.0.0.1',() => process.stdout.write('Vista local en 5573\n'));
