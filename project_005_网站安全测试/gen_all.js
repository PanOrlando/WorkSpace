 const fs = require('fs');
 const path = require('path');
 const BASE = 'D:/Project/WorkSpace/project_005_网站安全测试';
 
 const files = {};
 
 // ─── config.js ─────────────────────────────
 files['src/config.js'] = `const path = require('path');
 const CONFIG = {
   CONCURRENCY: 10,
   TIMEOUT: 15000,
   COMMON_PORTS: [21,22,23,25,53,80,110,143,389,443,445,465,587,993,995,1433,1521,2049,2375,3306,3389,5432,5433,5500,5900,5901,5984,6379,7001,8080,8081,8443,9000,9090,9200,9300,11211,27017,50000,50070],
   SENSITIVE_PATHS: ['/admin','/administrator','/wp-admin','/manager','/phpMyAdmin','/phpmyadmin','/pma',
     '/mysql','/config.php','/config','/.env','/.git/config','/robots.txt','/sitemap.xml',
     '/crossdomain.xml','/backup','/bak','/old','/test','/temp','/api','/api/v1',
     '/swagger','/docs','/README.md','/readme.html','/info.php','/server-status','/server-info',
     '/phpinfo.php','/php-info.php','/admin.php','/login.php','/login',
     '/wp-config.php.bak','/wp-config.php.old','/dump.sql','/db.sql','/database.sql',
     '/web.xml','/WEB-INF/web.xml','/.aws/credentials','/.svn/entries','/.DS_Store',
     '/actuator','/actuator/info','/actuator/health','/console','/solr','/zabbix','/jenkins','/grafana'],
   SQLI_TESTS: [
     {payload:"'", type:"Single Quote"},
     {payload:'"', type:"Double Quote"},
     {payload:"';", type:"Semicolon"},
     {payload:"';--", type:"MySQL Comment"},
     {payload:"'--", type:"MySQL Comment2"},
     {payload:"' OR '1'='1", type:"Basic OR"},
     {payload:"' OR '1'='1'--", type:"OR with comment"},
     {payload:"' OR 1=1--", type:"OR Equals"},
     {payload:"OR 1=1--", type:"OR numeric"},
     {payload:"' UNION SELECT 1--", type:"UNION 1"},
     {payload:"' UNION SELECT NULL--", type:"UNION NULL"},
     {payload:"' UNION SELECT 1,2--", type:"UNION cols"},
     {payload:"admin'--", type:"Admin bypass"},
     {payload:"admin' #", type:"MySQL hash"},
     {payload:"' OR SLEEP(5)--", type:"Time-based"},
     {payload:"1' AND SLEEP(5)--", type:"Time-based2"},
     {payload:"1' AND 1=1--", type:"AND true"},
     {payload:"1' AND 1=2--", type:"AND false"},
     {payload:"' OR '1'='1' /*", type:"Open comment"},
   ],
   XSS_PAYLOADS: [
     '<script>alert(1)</script>',
     '<img src=x onerror=alert(1)>',
     '<svg onload=alert(1)>',
     '"><script>alert(1)</script>',
     '<body onload=alert(1)>',
   ],
   TRAVERSAL_PATHS: [
     '../../../etc/passwd',
     '..\\\\..\\\\..\\\\windows\\\\win.ini',
     '....//....//....//etc/passwd',
     '%2e%2e%2fetc%2fpasswd',
   ],
   LFI_PATHS: ['/etc/passwd','/windows/win.ini','/proc/self/environ','/proc/self/cmdline'],
   CMDI_PAYLOADS: ['; ls','| ls','&& ls','; dir','| dir','&& dir','$(whoami)','; ping -c 1 127.0.0.1','| ping -n 1 127.0.0.1'],
   XLSX_PATH: 'C:/Users/Microsoft/Desktop/inf/webtest/webinf.xlsx',
   RESULT_DIR: path.join(__dirname,'results'),
 };
 module.exports = { CONFIG };`;
 
 // ─── modules/recon.js ──────────────────────
 files['src/modules/recon.js'] = `const http = require('http');
 const https = require('https');
 const tls = require('tls');
 const net = require('net');
 const { CONFIG } = require('../config');
 
 function httpReq(urlStr, timeout) {
   return new Promise((resolve) => {
     try {
       const opts = new URL(urlStr);
       const lib = opts.protocol === 'https:' ? https : http;
       const req = lib.get(urlStr, {
         timeout, rejectUnauthorized: false,
         headers: { 'User-Agent': 'Mozilla/5.0 (Win64; x64) AppleWebKit/537.36' }
       }, (res) => {
         let body = '';
         res.on('data', (c) => { body += c; if (body.length > 10000) req.destroy(); });
         res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
       });
       req.on('error', (e) => resolve({ error: e.message }));
       req.on('timeout', () => { req.destroy(); resolve({ error: 'timeout' }); });
     } catch (e) { resolve({ error: e.message }); }
   });
 }
 
 function checkSSL(host, port, timeout) {
   return new Promise((resolve) => {
     try {
       const s = tls.connect({ host, port, rejectUnauthorized: false, timeout }, () => {
         const cert = s.getPeerCertificate();
         const r = {
           protocol: s.getProtocol(),
           valid: s.authorized,
           subject: cert.subject,
           issuer: cert.issuer,
           valid_from: cert.valid_from,
           valid_to: cert.valid_to,
           days_left: cert.valid_to ? Math.floor((new Date(cert.valid_to) - Date.now()) / 86400000) : 0,
           serial: cert.serialNumber,
         };
         s.end();
         resolve(r);
       });
       s.on('error', (e) => resolve({ error: 'SSL: ' + e.message }));
       s.on('timeout', () => { s.destroy(); resolve({ error: 'SSL timeout' }); });
     } catch (e) { resolve({ error: e.message }); }
   });
 }
 
 function scanPort(host, port, timeout) {
   return new Promise((resolve) => {
     const s = new net.Socket();
     s.setTimeout(timeout);
     s.on('connect', () => { s.destroy(); resolve(true); });
     s.on('error', () => { s.destroy(); resolve(false); });
     s.on('timeout', () => { s.destroy(); resolve(false); });
     s.connect(port, host);
   });
 }
 
 module.exports = { httpReq, checkSSL, scanPort };`;
 
 // ─── modules/scanner.js ────────────────────
 files['src/modules/scanner.js'] = `const { httpReq } = require('./recon');
 const { CONFIG } = require('../config');
 
 async function checkSensitivePaths(targetUrl) {
   const results = [];
   for (const p of CONFIG.SENSITIVE_PATHS) {
     try {
       const url = targetUrl.replace(/\\/+$/, '') + p;
       const resp = await httpReq(url, CONFIG.TIMEOUT);
       if (resp.error) continue;
       if (resp.status && resp.status < 400 && resp.status >= 200) {
         const size = (resp.body || '').length;
         results.push({ path: p, status: resp.status, size, snippet: (resp.body || '').slice(0, 100) });
       }
     } catch(e) {}
   }
   return results;
 }
 
 async function testSQLi(targetUrl) {
   const results = [];
   const baseUrl = targetUrl.replace(/\\/+$/, '');
   for (const t of CONFIG.SQLI_TESTS) {
     const testUrl = baseUrl + '?id=' + encodeURIComponent(t.payload);
     try {
       const resp = await httpReq(testUrl, CONFIG.TIMEOUT * 2);
       if (resp.error) continue;
       const body = (resp.body || '').toLowerCase();
       const errorIndicators = ['sql','mysql','ora-','syntax error','unclosed','quotation mark','odbc',
         'you have an error','warning: mysql','driver','db2','postgresql','microsoft ole db',
         'microsoft jet','microsoft access','sqlite','sql server'];
       const foundErrors = errorIndicators.filter(e => body.includes(e));
       if (foundErrors.length > 0) {
         results.push({ payload: t.payload, type: t.type, error_hints: foundErrors, status: resp.status });
       } else if (resp.status && resp.status >= 500) {
         results.push({ payload: t.payload, type: t.type, error_hints: ['HTTP 500 - possible error'], status: resp.status });
       }
     } catch(e) {}
   }
   return results;
 }
 
 async function testFormsSQLi(targetUrl, formBody) {
   const results = [];
   if (!formBody) return results;
   const formInputs = formBody.match(/<input[^>]*name=["']([^"']+)["'][^>]*>/gi) || [];
   const names = formInputs.map(i => {
     const m = i.match(/name=["']([^"']+)["']/i);
     return m ? m[1] : null;
   }).filter(Boolean).slice(0, 5);
   if (names.length === 0) return results;
   for (const payloadObj of CONFIG.SQLI_TESTS.slice(0, 8)) {
     const params = new URLSearchParams();
     names.forEach((n, i) => { params.set(n, i === 0 ? payloadObj.payload : 'test'); });
     try {
       const u = new URL(targetUrl);
       const resp = await httpReq({
         hostname: u.hostname, port: u.port || (u.protocol === 'https:' ? 443 : 80),
         path: u.pathname, method: 'POST',
         headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': params.toString().length },
         body: params.toString(),
       }, CONFIG.TIMEOUT);
       if (resp.error) continue;
       const body = (resp.body || '').toLowerCase();
       if (body.includes('sql') || body.includes('syntax') || body.includes('unclosed')) {
         results.push({ payload: payloadObj.payload, type: 'POST-' + payloadObj.type, snippet: (resp.body || '').slice(0, 200) });
       }
     } catch(e) {}
   }
   return results;
 }
 
 async function checkCORS(targetUrl) {
   try {
     const resp = await httpReq(targetUrl, CONFIG.TIMEOUT);
     if (resp.error) return null;
     const acao = resp.headers['access-control-allow-origin'];
     const acac = resp.headers['access-control-allow-credentials'];
     if (acao) {
       return {
         'Access-Control-Allow-Origin': acao,
         'Access-Control-Allow-Credentials': acac,
         vulnerable: acao === '*' || acao === 'null' || (acac === 'true' && acao !== 'null')
       };
     }
   } catch(e) {}
   return null;
 }
 
 async function detectTechnologies(body, headers) {
   const tech = [];
   const server = headers['server'] || '';
   const xp = headers['x-powered-by'] || '';
   const gen = headers['x-generator'] || '';
   if (server) tech.push('Server: '+server);
   if (xp) tech.push('Powered: '+xp);
   if (gen) tech.push('Generator: '+gen);
   if (server.toLowerCase().includes('apache')) tech.push('Apache');
   if (server.toLowerCase().includes('nginx')) tech.push('Nginx');
   if (server.toLowerCase().includes('iis')) tech.push('IIS');
   if (server.toLowerCase().includes('caddy')) tech.push('Caddy');
   if (xp.toLowerCase().includes('php')) tech.push('PHP');
   if (xp.toLowerCase().includes('asp.net')) tech.push('ASP.NET');
   if (xp.toLowerCase().includes('express')) tech.push('Express');
   if (body) {
     if (body.includes('wp-content')) tech.push('WordPress');
     if (body.includes('joomla')) tech.push('Joomla');
     if (body.includes('drupal')) tech.push('Drupal');
     if (body.includes('laravel')) tech.push('Laravel');
   }
   return tech;
 }
 
 module.exports = { checkSensitivePaths, testSQLi, testFormsSQLi, checkCORS, detectTechnologies };`;
 
 // ─── modules/portscan.js ───────────────────
 files['src/modules/portscan.js'] = `const { scanPort } = require('./recon');
 const { CONFIG } = require('../config');
 
 const PORT_NAMES = {
   21:'FTP',22:'SSH',23:'Telnet',25:'SMTP',53:'DNS',80:'HTTP',
   110:'POP3',143:'IMAP',389:'LDAP',443:'HTTPS',445:'SMB',
   465:'SMTPS',587:'SMTP',993:'IMAPS',995:'POP3S',
   1433:'MSSQL',1521:'Oracle',2049:'NFS',2375:'Docker',
   3306:'MySQL',3389:'RDP',5432:'PostgreSQL',5433:'PgBouncer',
   5500:'VNC',5900:'VNC',5901:'VNC',5984:'CouchDB',
   6379:'Redis',7001:'WebLogic',8080:'HTTP-Proxy',8081:'HTTP-Alt',
   8443:'HTTPS-Alt',9000:'PHP-FPM',9090:'WebSphere',
   9200:'Elasticsearch',9300:'ES-Transport',11211:'Memcached',
   27017:'MongoDB',50000:'SAP',50070:'HDFS',
 };
 
 async function runPortScan(host, concurrency = 20) {
   const openPorts = [];
   const queue = [...CONFIG.COMMON_PORTS];
   async function worker() {
     while (queue.length > 0) {
       const port = queue.shift();
       const open = await scanPort(host, port, 3000);
       if (open) openPorts.push({ port, service: PORT_NAMES[port] || 'unknown' });
     }
   }
   const workers = Array.from({ length: Math.min(concurrency, 10) }, () => worker());
   await Promise.all(workers);
   return openPorts.sort((a, b) => a.port - b.port);
 }
 
 module.exports = { runPortScan };`;
 
 // ─── index.js ──────────────────────────────
 files['src/index.js'] = `const fs = require('fs');
 const path = require('path');
 const XLSX = require('xlsx');
 const { CONFIG } = require('./config');
 const { httpReq, checkSSL } = require('./modules/recon');
 const { checkSensitivePaths, testSQLi, checkCORS, detectTechnologies } = require('./modules/scanner');
 const { runPortScan } = require('./modules/portscan');
 
 const RESULT_DIR = path.join(__dirname, '..', 'results');
 fs.mkdirSync(RESULT_DIR, { recursive: true });
 
 function loadTargets() {
   const wb = XLSX.readFile(CONFIG.XLSX_PATH);
   const data = XLSX.utils.sheet_to_json(wb.Sheets['Sheet1']);
   return data.map(r => ({
     host: (r.host || '').trim(),
     ip: (r.ip || '').trim(),
     port: r.port || 80,
     protocol: (r.protocol || 'http').trim(),
     title: r.title || '',
     domain: r.domain || '',
     link: r.link || '',
   }));
 }
 
 function secScore(r) {
   let score = 100;
   if (r.error) score -= 20;
   if (r.security_headers) {
     Object.values(r.security_headers).forEach(h => { if (h.critical && !h.present) score -= 5; });
   }
   if (r.openPorts && r.openPorts.length > 5) score -= 10;
   if (r.sqliFindings && r.sqliFindings.length > 0) score -= r.sqliFindings.length * 8;
   if (r.sensitivePaths && r.sensitivePaths.length > 0) score -= r.sensitivePaths.length * 3;
   if (r.cors && r.cors.vulnerable) score -= 10;
   if (r.ssl && r.ssl.days_left < 30) score -= 10;
   return Math.max(0, score);
 }
 
 function vulnLevel(score) {
   if (score >= 80) return 'LOW';
   if (score >= 50) return 'MEDIUM';
   return 'HIGH';
 }
 
 async function scanTarget(t, index, total) {
   console.log('[' + index + '/' + total + '] Scanning: ' + t.host + ' (' + t.protocol + '://' + t.host + ':' + t.port + ')');
   const result = {
     host: t.host, ip: t.ip, port: t.port, protocol: t.protocol, title: t.title,
     errors: [], warnings: [], infos: [], findings: [],
     reachable: false, status_code: null, server: null,
     security_headers: {}, ssl: null, openPorts: [],
     sensitivePaths: [], sqliFindings: [], cors: null,
     technologies: [], response_time: 0,
   };
 
   const baseUrl = (t.protocol || 'http') + '://' + t.host + (t.port && t.port !== 80 && t.port !== 443 ? ':' + t.port : '');
 
   // Phase 1: Reconnaissance
   try {
     const resp = await httpReq(baseUrl, CONFIG.TIMEOUT);
     if (resp.error) {
       result.reachable = false;
       result.errors.push('UNREACHABLE: ' + resp.error);
       return result;
     }
     result.reachable = true;
     result.status_code = resp.status;
     result.server = resp.headers['server'] || 'unknown';
     result.body = resp.body || '';
 
     // Security headers
     const SH = {
       'strict-transport-security': 'HSTS',
       'x-frame-options': 'X-Frame-Options',
       'x-content-type-options': 'X-Content-Type-Options',
       'x-xss-protection': 'X-XSS-Protection',
       'content-security-policy': 'CSP',
       'referrer-policy': 'Referrer-Policy',
     };
     Object.keys(SH).forEach(k => {
       result.security_headers[SH[k]] = { present: !!resp.headers[k], value: resp.headers[k] || null };
       if (!resp.headers[k] && ['HSTS','X-Frame-Options','X-Content-Type-Options','CSP'].includes(SH[k])) {
         result.warnings.push('MISSING_SEC_HEADER: ' + SH[k]);
       }
     });
 
     // Technologies
     if (resp.headers['x-powered-by']) result.technologies.push('Powered: ' + resp.headers['x-powered-by']);
     if (resp.body) {
       if (resp.body.includes('wp-content')) result.technologies.push('WordPress');
       if (resp.body.includes('joomla')) result.technologies.push('Joomla');
       if (resp.body.includes('drupal')) result.technologies.push('Drupal');
       if (resp.body.includes('laravel')) result.technologies.push('Laravel');
     }
 
     // SSL for HTTPS
     if (t.protocol === 'https') {
       const hostname = t.host.replace(/https?:\/\//,'').split('/')[0].split(':')[0];
       result.ssl = await checkSSL(hostname, t.port, CONFIG.TIMEOUT);
       if (result.ssl && !result.ssl.error) {
         if (result.ssl.days_left < 30) {
           result.warnings.push('SSL_EXPIRY: Certificate expires in ' + result.ssl.days_left + ' days');
         }
         if (!result.ssl.valid) {
           result.errors.push('SSL_INVALID: Certificate not trusted');
         }
       }
     }
 
     // Phase 2: Port Scanning
     result.openPorts = await runPortScan(t.ip, 15);
     const dangerousPorts = [23, 445, 3389, 1433, 3306, 6379, 27017, 2375];
     const foundDangerous = result.openPorts.filter(p => dangerousPorts.includes(p.port));
     foundDangerous.forEach(p => {
       result.warnings.push('DANGEROUS_PORT: Port ' + p.port + ' (' + p.service + ') open');
     });
 
     // Phase 3: Sensitive Paths
     result.sensitivePaths = await checkSensitivePaths(baseUrl);
     result.sensitivePaths.forEach(p => {
       result.findings.push('SENSITIVE_PATH: ' + p.path + ' (' + p.status + ')');
     });
 
     // Phase 4: SQL Injection
     result.sqliFindings = await testSQLi(baseUrl);
     result.sqliFindings.forEach(s => {
       result.errors.push('SQL_INJECTION: payload=' + s.payload + ' indicators=' + s.error_hints.join(','));
     });
 
     // Phase 5: CORS check
     result.cors = await checkCORS(baseUrl);
     if (result.cors && result.cors.vulnerable) {
       result.errors.push('CORS_MISCONFIG: ACAO=' + result.cors['Access-Control-Allow-Origin'] + ' Credentials=' + result.cors['Access-Control-Allow-Credentials']);
     }
 
   } catch (e) {
     result.errors.push('SCAN_ERROR: ' + e.message);
   }
 
   result.security_score = secScore(result);
   result.risk_level = vulnLevel(result.security_score);
   return result;
 }
 
 async function main() {
   const targets = loadTargets();
   console.log('Loaded ' + targets.length + ' targets from Excel.');
   const allResults = [];
 
   for (let i = 0; i < targets.length; i++) {
     const r = await scanTarget(targets[i], i + 1, targets.length);
     allResults.push(r);
     console.log('  -> ' + r.host + ' | Score: ' + r.security_score + ' | Risk: ' + r.risk_level);
     console.log('     Issues: ' + r.errors.length + ' errors, ' + r.warnings.length + ' warnings');
   }
 
   // Save results
   const reportPath = path.join(RESULT_DIR, 'full_report.json');
   fs.writeFileSync(reportPath, JSON.stringify(allResults, null, 2), 'utf8');
   console.log('\\nFull report saved to: ' + reportPath);
   return allResults;
 }
 
 main().then(r => {
   console.log('\\n=== SCAN COMPLETE ===');
   console.log('Total targets scanned: ' + r.length);
   const high = r.filter(x => x.risk_level === 'HIGH');
   const med = r.filter(x => x.risk_level === 'MEDIUM');
   const low = r.filter(x => x.risk_level === 'LOW');
   console.log('Risk: HIGH=' + high.length + ' MEDIUM=' + med.length + ' LOW=' + low.length);
 }).catch(e => console.error('Fatal:', e));`;
 
 // ─── Write all files ───────────────────────
 Object.keys(files).forEach(f => {
   const fp = path.join(BASE, f);
   const dir = path.dirname(fp);
   if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
   fs.writeFileSync(fp, files[f], 'utf8');
   console.log('Created: ' + fp);
 });
 console.log('\\nAll source files generated!');
 process.exit(0);
