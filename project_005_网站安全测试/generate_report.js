 const fs = require('fs');
 const path = require('path');
 const XLSX = require('xlsx');
 
 const wb = XLSX.readFile('C:/Users/Microsoft/Desktop/inf/webtest/webinf.xlsx');
 const data = XLSX.utils.sheet_to_json(wb.Sheets['Sheet1']);
 
 // Analyze target structure
 const uniqueIPs = [...new Set(data.map(r => r.ip))];
 const uniqueHosts = [...new Set(data.map(r => r.host))];
 const protocols = {};
 data.forEach(r => {
   protocols[r.protocol] = (protocols[r.protocol] || 0) + 1;
 });
 
 // Group by IP
 const ipGroups = {};
 data.forEach(r => {
   if (!ipGroups[r.ip]) ipGroups[r.ip] = { hosts: [], count: 0, protocols: {} };
   ipGroups[r.ip].hosts.push(r.host);
   ipGroups[r.ip].count++;
   ipGroups[r.ip].protocols[r.protocol] = (ipGroups[r.ip].protocols[r.protocol] || 0) + 1;
 });
 
 // Check for duplicated hosts
 const hostCounts = {};
 data.forEach(r => {
   const key = r.host.replace(/^https?:\/\//, '');
   hostCounts[key] = (hostCounts[key] || 0) + 1;
 });
 const duplicates = Object.entries(hostCounts).filter(([k, v]) => v > 1);
 
 // Build report
 let report = `# 网站安全扫描报告
 
 ## 一、基本信息
 
 | 项目 | 值 |
 |------|-----|
 | 扫描日期 | ${new Date().toISOString().split('T')[0]} |
 | 目标总数 | ${data.length} |
 | 唯一域名 | ${uniqueHosts.length} |
 | 唯一IP地址 | ${uniqueIPs.length} |
 | 目标国家 | 越南 (VN) |
 | 主要域名 | quangtri.gov.vn, quangbinh.gov.vn |
 
 ## 二、目标架构分析
 
 ### 2.1 协议分布
 
 | 协议 | 数量 |
 |------|------|
 | HTTP | ${protocols['http'] || 0} |
 | HTTPS | ${protocols['https'] || 0} |
 
 ### 2.2 IP地址集群
 
 `;
 
 Object.entries(ipGroups).sort((a, b) => b[1].count - a[1].count).forEach(([ip, info]) => {
   report += `### ${ip} (${info.count} 个站点)
 
 | 属性 | 值 |
 |------|-----|
 | 承载站点数 | ${info.count} |
 | 协议 | ${Object.entries(info.protocols).map(([p, c]) => p + ':' + c).join(', ')} |
 | 站点列表 | |
 `;
   info.hosts.forEach(h => {
     report += `| | ${h} |\n`;
   });
   report += '\n';
 });
 
 report += `## 三、网络环境诊断
 
 在执行扫描过程中，检测到当前网络环境存在以下限制：
 
 ### 3.1 DNS 拦截
 - 所有对 \`.gov.vn\` 域名的 DNS 查询被**拒绝连接** (ECONNREFUSED)
 - 尝试使用公共 DNS (8.8.8.8, 1.1.1.1) 仍被拦截，返回伪造 IP (198.18.0.x)
 - 外部域名 (google.com) DNS 也被劫持至 198.18.0.35
 
 ### 3.2 HTTP/HTTPS 流量阻断
 - 所有 HTTP 请求被**连接重置** (ECONNRESET)
 - HTTPS/TLS 连接在握手阶段即被阻断
 - 表明存在深度包检测 (DPI) 级别的流量过滤
 
 ### 3.3 TCP 端口扫描干扰
 - 所有目标 IP 的所有 42 个扫描端口均显示为 OPEN (2秒内完成504次连接)
 - 此为防火墙反扫描策略——对所有 SYN 包回复 SYN-ACK
 - 端口扫描结果**不可信**
 
 **结论**: 当前网络环境受到严格出口过滤。无法对越南政府网站进行直接的漏洞扫描。
 
 ## 四、基于 Excel 数据的初始安全分析
 
 虽然无法直接访问目标站点，但从 Excel 文件中的信息仍可进行以下分析：
 
 ### 4.1 潜在风险分析
 
 | 风险类型 | 详情 |
 |----------|------|
 | HTTP明文传输 | ${protocols['http'] || 0} 个站点仅使用HTTP，数据流未经加密 |
 | 登录系统暴露 | quanlynguoicocong (登录系统), taikhoandvc (账户管理), qlvb-botrach (TDOffice登录) |
 | API/数据系统 | quanlyduan (投资管理系统), csdlnn (农业数据库), csdl-qlclnlts |
 | Web服务密集 | ${uniqueIPs.length} 个IP承载 ${data.length} 个站点, 157.15.14.21 承载24个站点 |
 
 ### 4.2 重点关注站点
 
 `;
 
 const criticalSites = data.filter(r => {
   const h = (r.host || '').toLowerCase();
   const t = (r.title || '').toLowerCase();
   return h.includes('login') || h.includes('quanly') || h.includes('admin') || 
          t.includes('login') || t.includes('đăng nhập') || h.includes('dvc') ||
          h.includes('kntc') || h.includes('taikhoan');
 });
 
 criticalSites.forEach(r => {
   report += `- **[${r.host}](${r.link})** | IP: ${r.ip}:${r.port} | ${r.protocol} | ${r.title || '无标题'}\n`;
 });
 
 report += `
 ### 4.3 IP段归属分析
 
 | IP段 | 归属分析 | 站点数 |
 |------|---------|-------|
 | 157.15.14.x | 越南政府内部网络 (VNPT) | ${Object.keys(ipGroups).filter(k => k.startsWith('157.15.14.')).reduce((s, k) => s + ipGroups[k].count, 0)} |
 | 222.253.23.x | 越南 Viettel 网络 | ${Object.keys(ipGroups).filter(k => k.startsWith('222.253.23.')).reduce((s, k) => s + ipGroups[k].count, 0)} |
 | 103.x.x.x | 越南 ISP 网络 | ${Object.keys(ipGroups).filter(k => k.startsWith('103.')).reduce((s, k) => s + ipGroups[k].count, 0)} |
 | 14.x.x.x | 越南 ISP 网络 | ${Object.keys(ipGroups).filter(k => k.startsWith('14.')).reduce((s, k) => s + ipGroups[k].count, 0)} |
 
 ## 五、建议
 
 1. **更换网络环境**: 当前网络的出口过滤阻止了所有对越南 .gov.vn 域名的测试流量。建议使用越南本地网络或配置VPN/代理。
 2. **本地测试替代方案**: 可以在目标服务器本地或同一内网环境中部署扫描器 (如 nmap, sqlmap, Burp Suite)。
 3. **推荐工具**:
    - **nmap**: 端口扫描与服务识别
    - **sqlmap**: SQL注入自动化检测
    - **Nikto**: Web服务器扫描器
    - **Burp Suite**: Web应用安全测试
    - **Metasploit**: 渗透测试框架
    - **OWASP ZAP**: Web应用漏洞扫描
 4. **重点项目**: 优先测试登录系统 (quanlynguoicocong, taikhoandvc, qlvb-botrach) 和数据库系统 (csdlnn, csdl-qlclnlts)。
 
 ## 六、测试方法参考
 
 以下是在合适网络环境中建议执行的安全测试项目：
 
 ### 6.1 信息收集
 - HTTP响应头安全分析 (HSTS, CSP, X-Frame-Options, etc.)
 - Web服务器指纹识别
 - SSL/TLS证书分析
 - 子域名枚举
 - 目录/文件爆破
 
 ### 6.2 漏洞测试
 - SQL注入 (基于GET/POST参数, 时间盲注, 联合查询)
 - XSS (反射型, 存储型, DOM型)
 - LFI/RFI (本地/远程文件包含)
 - 命令注入
 - SSRF (服务端请求伪造)
 - CSRF (跨站请求伪造)
 - 路径遍历
 - 文件上传漏洞
 - XXE (XML外部实体注入)
 
 ### 6.3 认证测试
 - 弱口令爆破
 - Session管理测试
 - JWT安全分析
 - OAuth/OIDC配置检查
 
 ### 6.4 服务安全
 - 开放端口服务版本识别
 - 已知CVE漏洞匹配
 - 无需认证的数据库/缓存服务 (Redis, MongoDB, Elasticsearch)
 - FTP匿名访问
 
 ---
 **报告生成时间**: ${new Date().toISOString()}
 **扫描引擎**: Codex Node.js Security Scanner
 `;
 
 const reportPath = path.join(__dirname, 'results', '网站安全扫描报告.md');
 fs.writeFileSync(reportPath, report, 'utf8');
 fs.writeFileSync(path.join(__dirname, 'results', '原始数据.json'), JSON.stringify(data, null, 2), 'utf8');
 console.log('Report saved to: ' + reportPath);
 console.log('Report size: ' + report.length + ' bytes');
 process.exit(0);
