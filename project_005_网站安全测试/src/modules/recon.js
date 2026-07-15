const http = require('http');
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
 
 module.exports = { httpReq, checkSSL, scanPort };