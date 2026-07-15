const fs = require('fs');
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
   console.log('\nFull report saved to: ' + reportPath);
   return allResults;
 }
 
 main().then(r => {
   console.log('\n=== SCAN COMPLETE ===');
   console.log('Total targets scanned: ' + r.length);
   const high = r.filter(x => x.risk_level === 'HIGH');
   const med = r.filter(x => x.risk_level === 'MEDIUM');
   const low = r.filter(x => x.risk_level === 'LOW');
   console.log('Risk: HIGH=' + high.length + ' MEDIUM=' + med.length + ' LOW=' + low.length);
 }).catch(e => console.error('Fatal:', e));
