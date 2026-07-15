# project_005 网站安全测试

## 概述
对越南 quangtri.gov.vn 和 quangbinh.gov.vn 域下 53 个政府网站进行多维度安全测试。

## 目标
- 解析 Excel 文件中的网站列表
- 对每个网站进行 HTTP/HTTPS 连接测试
- 端口扫描（41个常用端口）
- SQL 注入检测
- 敏感路径/文件爆破
- CORS 配置检查
- SSL/TLS 证书分析
- 安全响应头审计

## 项目结构
`
project_005_网站安全测试/
├── README.md                 # 本文件
├── 需求文档.md                # 功能需求文档
├── package.json              # Node.js 依赖
├── gen_all.js                # 源代码生成器
├── fix_regex.js              # 正则修复脚本
├── fix_regex2.js             # 正则修复脚本2
├── generate_report.js        # 报告生成器
├── src/
│   ├── config.js             # 扫描配置
│   ├── index.js              # 主入口
│   └── modules/
│       ├── recon.js          # 信息收集/网络探测
│       ├── scanner.js        # 漏洞扫描引擎
│       └── portscan.js       # 端口扫描
└── results/
    ├── 网站安全扫描报告.md      # 扫描报告
    ├── full_report.json       # 完整JSON结果
    └── 原始数据.json           # Excel原始数据
`

## 技术栈
- Node.js v24.15.0
- xlsx (Excel 解析)
- axios (HTTP 请求)
- 模块: http, https, tls, net, dns (Node.js 内置)

## 运行
`ash
cd project_005_网站安全测试
node src/index.js
`

## 测试结果
详见 esults/网站安全扫描报告.md

## 网络环境
当前网络存在严格出口过滤（DNS劫持+DPI阻断），无法直接对目标进行HTTP/HTTPS层面的漏洞测试。
建议在越南本地网络或配置VPN后重新执行扫描。
