 const fs = require('fs');
 const p = 'D:/Project/WorkSpace/project_005_网站安全测试/src/index.js';
 let c = fs.readFileSync(p, 'utf8');
 const oldLine = "const hostname = t.host.replace(/https?:///,'').split('/')[0].split(':')[0];";
 const newLine = "const hostname = t.host.replace(/https?:\\/\\//,'').split('/')[0].split(':')[0];";
 c = c.replace(oldLine, newLine);
 // Also fix the body variable bug:
 c = c.replace(
   "if (c.length > 10000) req.destroy();",
   "if (body.length > 10000) req.destroy();"
 );
 fs.writeFileSync(p, c, 'utf8');
 // Verify
 const lines = fs.readFileSync(p, 'utf8').split('\n');
 console.log('Line 99:', lines[98]);
