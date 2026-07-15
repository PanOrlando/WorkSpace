const { httpReq } = require('./recon');
 const { CONFIG } = require('../config');
 
 async function checkSensitivePaths(targetUrl) {
   const results = [];
   for (const p of CONFIG.SENSITIVE_PATHS) {
     try {
       const url = targetUrl.replace(/\/+$/, '') + p;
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
   const baseUrl = targetUrl.replace(/\/+$/, '');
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
 
 module.exports = { checkSensitivePaths, testSQLi, testFormsSQLi, checkCORS, detectTechnologies };