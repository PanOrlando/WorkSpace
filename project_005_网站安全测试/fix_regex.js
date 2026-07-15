 const fs = require('fs');
 const path = 'D:/Project/WorkSpace/project_005_网站安全测试/src/index.js';
 let c = fs.readFileSync(path, 'utf8');
 c = c.replace(
   't.host.replace(/https?:///,\"\")',
   't.host.replace(/https?:\\/\\//,\"\")'
 );
 c = c.replace(
   'if (c.length > 10000) req.destroy();',
   'if (body.length > 10000) req.destroy();'
 );
 fs.writeFileSync(path, c, 'utf8');
 console.log('Fix done');
 // Verify
 const lines = fs.readFileSync(path, 'utf8').split('\n');
 console.log('Line 99:', lines[98]);
