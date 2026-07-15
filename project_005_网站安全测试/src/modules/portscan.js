const { scanPort } = require('./recon');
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
 
 module.exports = { runPortScan };