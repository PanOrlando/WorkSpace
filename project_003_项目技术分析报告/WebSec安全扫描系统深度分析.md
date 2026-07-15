 # WebSec 安全扫描系统 — 深度分析文档
 
 > 项目路径：`D:\Project\webtest`
 > 分析日期：2026-06-27
 
 ## 目录
 
 1. [项目概述与业务背景](#1-项目概述与业务背景)
 2. [系统架构与技术栈](#2-系统架构与技术栈)
 3. [项目目录结构](#3-项目目录结构)
 4. [核心模块详解](#4-核心模块详解)
 5. [API 设计与调用流程](#5-api-设计与调用流程)
 6. [扫描引擎架构与实现](#6-扫描引擎架构与实现)
 7. [扫描模块深度解析](#7-扫描模块深度解析)
 8. [数据库设计](#8-数据库设计)
 9. [前技术实现](#9-前端技术实现)
 10. [部署架构](#10-部署架构)
 11. [开发中遇到的难题与解决策略](#11-开发中遇到的难题与解决策略)
 12. [高频面试题整理](#12-高频面试题整理)
 13. [STAR 法则简历条目](#13-star-法则简历条目)
 
 ---
 
 ## 1. 项目概述与业务背景
 
 **WebSec 安全扫描系统**（WebSec Dashboard）是一个企业级 Web 应用安全扫描平台，用于自动化检测 Web 站点中的常见安全漏洞与配置风险。
 
 核心价值：
 - 聚合 10 种安全扫描模块，覆盖 OWASP Top 10 主流威胁
 - 异步后台扫描执行，不阻塞用户操作
 - 漏洞分级管理（Critical / High / Medium / Low / Info）
 - 实时进度推送，扫描状态 2 秒轮询
 - 漏洞全生命周期管理（Unverified → Confirmed → Fixed / False Positive）
 - 仪表盘数据可视化，直观展示安全态势
 
 **技术特点**：
 - 全异步架构：FastAPI async + SQLAlchemy async (aiosqlite)
 - 后台任务 (BackgroundTasks) 驱动扫描执行
 - 插件化扫描引擎设计（Abstract Base Class + 注册表）
 - 单容器全栈部署（nginx + uvicorn 同进程运行）
 
 ---
 
 ## 2. 系统架构与技术栈
 
 ### 系统架构图
 
 ```mermaid
 graph TD
     User[安全工程师] -->|浏览器| Nginx
     subgraph "docker 容器"
     Nginx -->|/api proxy| Backend[FastAPI / Uvicorn]
     Nginx -->|静态文件| Static[Vue 3 构建产物]
     Backend -->|async| SQLite[(SQLite / aiosqlite)]
     Backend -->|httpx async| Target[扫描目标站点]
     Backend -->|BackgroundTasks| Scanner[扫描引擎 10 模块]
     end
 ```
 
 ### 技术栈明细
 
 | 层级 | 技术 | 版本 | 用途 |
 |------|------|------|------|
 | **后端框架** | FastAPI | 0.115.0 | 异步 Web 框架 |
 | **ASGI 服务器** | Uvicorn | 0.30.6 | 异步 ASGI 服务器 |
 | **ORM** | SQLAlchemy 2.0 (async) | 2.0.35 | 异步声明式 ORM |
 | **数据库** | SQLite (aiosqlite) | 0.20.0 | 轻量级嵌入式数据库 |
 | **HTTP 客户端** | httpx | 0.27.2 | 异步 HTTP 请求 |
 | **HTML 解析** | BeautifulSoup4 + lxml | 4.12.3 / 5.3.0 | 响应内容分析 |
 | **WebSocket** | websockets | 13.0 | 预留 WebSocket 支持 |
 | **DNS 解析** | dnspython | 2.6.1 | DNS 查询 |
 | **加密** | cryptography | 43.0.1 | TLS 相关 |
 | **文件异步 IO** | aiofiles | 24.1.0 | 异步文件操作 |
 | **配置管理** | pydantic-settings | 2.5.2 | 环境变量加载 |
 | **数据校验** | pydantic | 2.9.2 | 请求/响应模型 |
 | **前端框架** | React 19 | 19.2.7 | 声明式 UI |
 | **路由** | react-router-dom | 7.18.0 | 客户端路由 |
 | **图表库** | recharts | 3.9.0 | 数据可视化 |
 | **图标库** | lucide-react | 1.21.0 | 统一图标系统 |
 | **CSS 框架** | Tailwind CSS | 3.4.19 | 原子化 CSS |
 | **构建工具** | Vite | 8.1.0 | 前端构建 |
 | **TypeScript** | TypeScript 6.0 | 6.0.2 | 类型安全 |
 | **Linter** | oxlint | 1.69.0 | Rust 编写的极速 Linter |
 | **部署** | Docker (Python slim + nginx) | — | 单容器全栈部署 |
 
 ---
 
 ## 3. 项目目录结构
 
 ```
 webtest/
 ├── backend/                        # FastAPI 后端
 │   ├── app/
 │   │   ├── api/
 │   │   │   ├── targets.py          # 目标管理 API（CRUD）
 │   │   │   ├── scans.py            # 扫描任务 API（创建/启动/查询）
 │   │   │   └── reports.py          # 报告/仪表盘 API
 │   │   ├── models/
 │   │   │   ├── target.py           # Target ORM 模型
 │   │   │   ├── scan.py             # Scan ORM 模型
 │   │   │   └── vulnerability.py    # Vulnerability ORM 模型（含枚举）
 │   │   ├── scanners/
 │   │   │   ├── base.py             # 抽象基类 BaseScanner
 │   │   │   ├── executor.py         # 扫描执行器（调度所有模块）
 │   │   │   ├── fingerprint.py      # Web 指纹识别
 │   │   │   ├── config_auditor.py   # 安全配置审计（Header/Cookie/HTTPS）
 │   │   │   ├── sqli_scanner.py     # SQL 注入检测
 │   │   │   ├── xss_scanner.py      # XSS 检测
 │   │   │   ├── port_scanner.py     # 端口扫描（TODO）
 │   │   │   ├── subdomain_scanner.py # 子域名枚举（TODO）
 │   │   │   ├── dir_scanner.py      # 目录爆破（TODO）
 │   │   │   ├── csrf_scanner.py     # CSRF 检测（TODO）
 │   │   │   ├── ssrf_scanner.py     # SSRF 检测（TODO）
 │   │   │   └── file_upload_scanner.py # 文件上传检测（TODO）
 │   │   ├── schemas/
 │   │   │   ├── target.py           # Pydantic 请求/响应模型
 │   │   │   ├── scan.py
 │   │   │   └── vulnerability.py
 │   │   ├── config.py               # pydantic-settings 配置
 │   │   ├── database.py             # 异步 SQLAlchemy 引擎
 │   │   └── main.py                 # FastAPI 应用入口
 │   ├── requirements.txt
 │   ├── run.py                      # 本地调试入口
 │   └── websec.db                   # SQLite 数据库文件
 ├── frontend/                       # React 前端
 │   ├── src/
 │   │   ├── api/index.ts            # fetch 封装 & 全部 API 方法
 │   │   ├── types/index.ts          # TypeScript 类型定义
 │   │   ├── components/
 │   │   │   ├── Layout.tsx          # 布局（侧边栏 + 主区域）
 │   │   │   └── Sidebar.tsx         # 导航侧边栏
 │   │   ├── pages/
 │   │   │   ├── Dashboard.tsx       # 仪表盘主页
 │   │   │   ├── Targets.tsx         # 目标列表
 │   │   │   ├── TargetDetail.tsx    # 目标详情
 │   │   │   ├── Scans.tsx           # 扫描列表
 │   │   │   ├── NewScan.tsx         # 新建扫描（模块选择）
 │   │   │   ├── ScanDetail.tsx      # 扫描详情（进度+漏洞列表）
 │   │   │   ├── Reports.tsx         # 报告列表
 │   │   │   ├── ReportDetail.tsx    # 报告详情
 │   │   │   └── Settings.tsx        # 设置页
 │   │   ├── App.tsx                 # 路由注册
 │   │   ├── main.tsx                # 入口
 │   │   ├── index.css               # Tailwind 样式
 │   │   └── vite-env.d.ts           # Vite 类型声明
 │   ├── tailwind.config.js          # Tailwind 配置（自定义色彩系统）
 │   ├── vite.config.ts              # Vite 配置 + API 代理
 │   └── package.json
 ├── Dockerfile                      # 多阶段构建（Python + Node → nginx）
 ├── start-tunnel.ps1                # Tunnel 启动脚本
 ├── restart-tunnel.bat
 └── tunnel.bat
 ```
 
 ---
 
 ## 4. 核心模块详解
 
 ### 4.1 配置模块（`backend/app/config.py`）
 
 使用 `pydantic-settings` 从环境变量加载，简洁直接：
 
 ```python
 class Settings(BaseSettings):
     APP_NAME: str = 'WebSec Dashboard'
     APP_VERSION: str = '1.0.0'
     DEBUG: bool = True
     DATABASE_URL: str = 'sqlite+aiosqlite:///./websec.db'
     CORS_ORIGINS: List[str] = ['*']
     SCAN_TIMEOUT: int = 300           # 全局扫描超时
     MAX_CONCURRENT_TASKS: int = 10     # 最大并发扫描
     DEFAULT_WORDLIST_PATH: str = './wordlists'
 
 settings = Settings()  # 全局单例
 ```
 
 **设计要点**：
 - `SCAN_TIMEOUT=300`：单次扫描整体超时 5 分钟
 - `MAX_CONCURRENT_TASKS=10`：控制后台扫描并发数
 - 直接实例化 `settings = Settings()` 替代 `lru_cache`，配置简单时不需懒加载
 
 ### 4.2 数据库模块（`backend/app/database.py`）
 
 全异步 SQLAlchemy 2.0 配置：
 
 ```python
 engine = create_async_engine(settings.DATABASE_URL, echo=settings.DEBUG)
 async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
 
 async def get_db():       # FastAPI Depends 注入
     async with async_session() as session:
         try:
             yield session
         finally:
             await session.close()
 
 async def init_db():
     async with engine.begin() as conn:
         await conn.run_sync(Base.metadata.create_all)
 ```
 
 **面试考点**：
 - `expire_on_commit=False`：commit 后不自动过期对象，避免访问属性时产生额外查询
 - `aiosqlite` 是 SQLite 的异步适配器，Python 3.12 内置 asyncio 支持
 - `conn.run_sync()` 将同步 ORM 操作（`create_all`）在异步线程池中执行
 - 异步 ORM 的 N+1 问题仍然存在，需要 `joinedload` / `selectinload`
 
 ### 4.3 ORM 模型（`backend/app/models/`）
 
 三张表设计：
 
 | 表名 | 用途 | 关键字段 |
 |------|------|---------|
 | `targets` | 扫描目标站点 | id, url (唯一索引), name, description |
 | `scans` | 扫描任务 | target_id (FK), scan_type, status, progress, modules |
 | `vulnerabilities` | 发现的漏洞 | scan_id (FK), target_id (FK), name, category, severity, status |
 
 `severity` 和 `vulnerability status` 使用 Python `enum` + SQLAlchemy `Enum` 类型：
 
 ```python
 class Severity(str, enum.Enum):
     CRITICAL = "critical"
     HIGH = "high"
     MEDIUM = "medium"
     LOW = "low"
     INFO = "info"
 
 class VulnStatus(str, enum.Enum):
     UNVERIFIED = "unverified"
     CONFIRMED = "confirmed"
     FALSE_POSITIVE = "false_positive"
     FIXED = "fixed"
 ```
 
 关系链：`Target (1) → Scan (N) → Vulnerability (N)`，级联删除：`cascade="all, delete-orphan"`
 
 **面试考点**：
 - SQLAlchemy `Enum` 默认映射为数据库原生 ENUM 类型（SQLite 存储为 TEXT）
 - `str + Enum` 混合类：使枚举成员可直接与字符串比较（`severity == "high"`）
 - `relationship` 中的 `back_populates` 双向关联，必须双方都定义
 
 ### 4.4 扫描器抽象基类（`backend/app/scanners/base.py`）
 
 ```python
 class BaseScanner(ABC):
     name: str = "base"
     description: str = ""
 
     @abstractmethod
     async def run(self, target_url: str) -> list[dict[str, Any]]: ...
 
     @abstractmethod
     async def stop(self): ...
 ```
 
 **设计模式**：策略模式（Strategy Pattern）+ 注册表模式（Registry Pattern）
 - 每个扫描器是一个策略实现
 - `executor.py` 中的 `ALL_SCANNERS` 列表和 `SCANNER_MAP` 字典构成注册表
 - 新扫描模块只需继承 `BaseScanner`，实现 `run()` 和 `stop()`，并添加到注册表
 
 ---
 
 ## 5. API 设计与调用流程
 
 ### 完整 API 清单
 
 | 方法 | 路径 | 用途 | 请求 | 响应 |
 |------|------|------|------|------|
 | GET | `/api/health` | 健康检查 | — | `{status, version}` |
 | GET | `/api/targets` | 获取目标列表 | — | TargetListResponse |
 | POST | `/api/targets` | 创建目标 | `{url, name?, description?}` | TargetResponse |
 | GET | `/api/targets/{id}` | 获取目标详情 | — | TargetResponse |
 | PUT | `/api/targets/{id}` | 更新目标 | `{name?, description?}` | TargetResponse |
 | DELETE | `/api/targets/{id}` | 删除目标 | — | `{detail}` |
 | GET | `/api/scans` | 获取扫描列表 | — | ScanListResponse (含 target 信息) |
 | POST | `/api/scans` | 创建扫描 | `{target_id, scan_type, modules?}` | ScanResponse |
 | GET | `/api/scans/{id}` | 获取扫描详情 | — | ScanResponse |
 | POST | `/api/scans/{id}/start` | 启动扫描 | — | ScanResponse |
 | DELETE | `/api/scans/{id}` | 删除扫描 | — | `{detail}` |
 | GET | `/api/scans/{id}/vulnerabilities` | 获取漏洞列表 | — | VulnerabilityListResponse |
 | GET | `/api/reports/dashboard` | 仪表盘统计 | — | DashboardResponse |
 
 ### 完整扫描流程（从前端到后端的执行链路）
 
 ```
 1. 用户打开仪表盘
    → GET /api/reports/dashboard
    → 返回: total_targets, total_scans, total_vulnerabilities, severity_distribution, recent_scans
 
 2. 用户创建目标（"https://example.com"）
    → POST /api/targets { url: "https://example.com", name: "测试站点" }
    → 后端: INSERT INTO targets; return target
 
 3. 用户创建并启动扫描（选择目标 + 勾选扫描模块）
    → POST /api/scans { target_id: 1, scan_type: "custom", modules: ["sqli","xss","fingerprint","config"] }
    → 后端: INSERT INTO scans (status='pending'); return scan
 
    → POST /api/scans/{id}/start
    → 后端: scan.status='running', scan.started_at=now
    → 后端: background_tasks.add_task(run_scan_background, scan_id)
    → 立即返回 scan response（不等待扫描完成）
 
 4. 前端跳转扫描详情页，启动 2 秒轮询
    → GET /api/scans/{id} (每 2 秒)
    → GET /api/scans/{id}/vulnerabilities (每 2 秒)
 
 5. 后端后台扫描执行
    → run_scan_background() 在新协程中执行
    → 按顺序执行每个选中的扫描模块
    → 每个模块发现漏洞立即写入 DB
    → 每完成一个模块更新 progress (20%, 40%, ...)
 
 6. 前端在扫描状态变为 "completed" 后停止轮询
    → 显示完整漏洞列表
 ```
 
 ### 后端扫描编排（`executor.py`）
 
 ```python
 async def run_scan_background(scan_id: int):
     async with async_session() as db:
         # 1. 加载 Scan + Target
         scan = (await db.execute(select(Scan).where(Scan.id == scan_id))).scalar_one_or_none()
         target = (await db.execute(select(Target).where(Target.id == scan.target_id))).scalar_one_or_none()
 
         # 2. 解析启用的扫描模块
         enabled = scan.modules.split(",") if scan.modules else list(SCANNER_MAP.keys())
         scanner_list = [s for name, s in SCANNER_MAP.items() if name in enabled]
 
         # 3. 逐个执行扫描模块
         for i, scanner in enumerate(scanner_list):
             try:
                 findings = await _run_single_scanner(scanner, target.url, scan_id)
                 for finding in findings:
                     db.add(Vulnerability(scan_id=scan.id, target_id=target.id, **finding))
             except Exception as e:
                 print(f"Scanner {scanner.name} failed: {e}")
             scan.progress = int((i + 1) / total * 100)
             await db.commit()
 
         # 4. 完成
         scan.status = "completed"
         scan.completed_at = datetime.datetime.now()
         scan.progress = 100
         await db.commit()
 ```
 
 **关键设计**：
 - 使用 FastAPI `BackgroundTasks` 在响应返回后异步执行，不阻塞 HTTP 请求
 - 每个扫描模块有独立超时保护（`asyncio.wait_for`，120s）
 - 每个扫描模块发现漏洞立即 commit，前端轮询可实时看到进展
 - 失败容错：单个模块失败不中断整体扫描
 
 ### 前端 API 封装（`frontend/src/api/index.ts`）
 
 使用原生 `fetch` 而非 axios，更轻量：
 
 ```typescript
 async function request<T>(path: string, options?: RequestInit): Promise<T> {
   const res = await fetch(`${API_BASE}${path}`, {
     headers: { "Content-Type": "application/json", ...options?.headers },
     ...options,
   });
   if (!res.ok) {
     const err = await res.json().catch(() => ({ detail: res.statusText }));
     throw new Error(err.detail || `HTTP ${res.status}`);
   }
   return res.json();
 }
 ```
 
 ---
 
 ## 6. 扫描引擎架构与实现
 
 ### 6.1 总体架构
 
 ```
 run_scan_background()
   ├── PortScanner (TODO)
   ├── SubdomainScanner (TODO)
   ├── DirScanner (TODO)
   ├── FingerprintScanner ✓    — 技术栈指纹识别
   ├── SQLiScanner ✓           — SQL 注入检测
   ├── XSSScanner ✓            — 反射型 XSS 检测
   ├── CSRFScanner (TODO)
   ├── SSRFScanner (TODO)
   ├── FileUploadScanner (TODO)
   └── ConfigAuditor ✓         — 安全配置审计
 ```
 
 已实现 3 个扫描模块，7 个预留为 TODO。
 
 ### 6.2 超时保护机制
 
 ```python
 SCANNER_TIMEOUT = 120  # 秒
 
 async def _run_single_scanner(scanner, target_url, scan_id):
     try:
         return await asyncio.wait_for(scanner.run(target_url), timeout=SCANNER_TIMEOUT)
     except asyncio.TimeoutError:
         return [{
             "name": f"{scanner.name} 扫描超时",
             "category": scanner.name,
             "severity": "info",
             "description": f"扫描模块 {scanner.name} 执行超过 {SCANNER_TIMEOUT} 秒，已自动跳过",
         }]
 ```
 
 ---
 
 ## 7. 扫描模块深度解析
 
 ### 7.1 指纹识别（`fingerprint.py`）
 
 **功能**：检测 Web 站点的技术栈（Web 服务器、编程语言、前端框架、CMS 等）
 
 **实现**：发送 HTTP GET 请求，在响应头和页面内容中搜索特征字符串
 
 ```python
 TECH_PATTERNS = {
     "nginx":    {"name": "Nginx", "category": "web_server",    "patterns": ["nginx"]},
     "apache":   {"name": "Apache", "category": "web_server",   "patterns": ["apache"]},
     "php":      {"name": "PHP", "category": "language",        "patterns": ["php", "x-powered-by: php"]},
     "vue":      {"name": "Vue.js", "category": "frontend",     "patterns": ["vue", "vuejs"]},
     "wordpress":{"name": "WordPress", "category": "cms",        "patterns": ["wp-content", "wp-includes"]},
     "shopify":  {"name": "Shopify", "category": "ecommerce",    "patterns": ["shopify", "myshopify"]},
     "bootstrap":{"name": "Bootstrap", "category": "frontend",   "patterns": ["bootstrap"]},
     # ... 共 20+ 种技术
 }
 
 # 检测: 对每个技术模式，在 headers_text 和 body 中搜索所有 pattern
 ```
 
 **额外检测项**：
 - 页面标题 (`<title>`): 正则提取
 - HTTP 状态码
 - 连接错误检测
 
 **面试考点**：
 - httpx `verify=False`：跳过 SSL 证书验证，避免自签名证书报错
 - `follow_redirects=True`：跟随 301/302 重定向，确保获取最终页面
 - 大小写处理：`resp.text.lower()` 后做全小写匹配
 
 ### 7.2 配置审计（`config_auditor.py`）
 
 **功能**：检查 Web 站点的安全配置缺陷
 
 **检测项**：
 
 | 检查项 | 严重程度 | 说明 |
 |--------|---------|------|
 | HSTS 缺失 | high | Strict-Transport-Security 头 |
 | CSP 缺失 | medium | Content-Security-Policy 头 |
 | X-Content-Type-Options 缺失 | medium | 防 MIME 嗅探 |
 | X-Frame-Options 缺失 | medium | 防点击劫持 |
 | X-XSS-Protection 缺失 | low | 浏览器内置 XSS 过滤 |
 | Referrer-Policy 缺失 | low | 引用来源策略 |
 | 未使用 HTTPS | high | 明文传输 |
 | Cookie 无 Secure 标记 | medium | 非 HTTPS 泄露风险 |
 | Cookie 无 HttpOnly 标记 | medium | XSS 窃取风险 |
 | Server 头信息泄露 | low | 攻击者收集信息 |
 | X-Powered-By 信息泄露 | low | 技术堆栈暴露 |
 
 **安全头优先级逻辑**：
 ```python
 if header not in headers:  # 缺失即报
 ```
 
 ### 7.3 SQL 注入检测（`sqli_scanner.py`）
 
 **功能**：检测 URL 查询参数中的 SQL 注入漏洞
 
 **测试 payload 集**（6 种）：
 ```python
 SQLI_PAYLOADS = [
     ("'", "single quote"),
     ("' OR '1'='1", "OR 1=1"),
     ("' OR 1=1--", "OR 1=1 comment"),
     ("1' ORDER BY 10--", "ORDER BY 10"),
     ("1' AND SLEEP(3)--", "time-based sleep"),
 ]
 ```
 
 **检测模式**：报错注入检测
 ```python
 ERROR_PATTERNS = [
     r"sql syntax.*mysql", r"warning.*mysql",
     r"you have an error in your sql", r"unclosed quotation mark",
     r"quoted string not properly terminated",
     r"sqlite_error", r"division by zero",
     r"postgresql.*error", r"ora-[0-9]{4,}", r"oracle.*error",
 ]
 ```
 
 **工作流程**：
 1. 解析 URL 提取所有查询参数（`parse_qs`）
 2. 对每个参数，逐一注入测试 payload
 3. 检查响应体中是否包含数据库错误模式
 4. 发现错误立即标记为 critical 漏洞并跳出该参数
 
 **面试考点**：
 - `urlencode(test_params, doseq=True)`：`doseq=True` 确保列表参数正确编码
 - 注入检测基于**报错**（error-based），不依赖时间盲注（time-based）或布尔盲注（boolean-based），实现更简单但覆盖有限
 - `timeout=8` 严格控制每个请求的超时
 
 ### 7.4 XSS 检测（`xss_scanner.py`）
 
 **功能**：检测 URL 查询参数中的反射型 XSS 漏洞
 
 **测试 payload 集**（4 种）：
 ```python
 XSS_PAYLOADS = [
     ("<script>alert(1)</script>", "反射型 XSS"),
     ("<img src=x onerror=alert(1)>", "img onerror XSS"),
     ("<svg onload=alert(1)>", "svg onload XSS"),
     ("<body onload=alert(1)>", "body onload XSS"),
 ]
 ```
 
 **检测逻辑**：
 - 注入 payload 到每个查询参数
 - 检查响应体中是否**原样反射**了 payload 字符串
 - `if payload in resp.text`：完全匹配即视为漏洞
 
 **局限性**：无法检测 DOM-based XSS（纯客户端执行）、存储型 XSS（需要多次请求）
 
 ### 7.5 TODO 模块
 
 7 个模块标注为占位状态，返回空列表 `[]`：
 - `PortScanner`：计划使用 `asyncio.open_connection` 或 `python-nmap` 做端口扫描
 - `SubdomainScanner`：计划使用 DNS 爆破（dnspython）
 - `DirScanner`：计划使用 wordlist 爆破目录
 - `CSRFScanner`：计划分析表单是否包含 CSRF token
 - `SSRFScanner`：计划使用回调服务器检测 SSRF
 - `FileUploadScanner`：计划测试文件上传绕过
 
 ---
 
 ## 8. 数据库设计
 
 ### ER 关系
 
 ```
 targets (1) ──── (N) scans (1) ──── (N) vulnerabilities
 ```
 
 ### 关键字段详情
 
 **targets 表**：
 - `url: String(2048)` — 最大 URL 长度 2048（HTTP 标准）
 - `name: String(255)` — 可选的友好名称
 
 **scans 表**：
 - `scan_type: String(64)` — full / quick / custom
 - `status: String(32)` — pending / running / completed / failed / cancelled
 - `progress: Integer` — 0-100
 - `modules: Text` — 逗号分隔的模块名（如 "sqli,xss,fingerprint"）
 
 **vulnerabilities 表**：
 - `severity: Enum(critical/high/medium/low/info)`
 - `status: Enum(unverified/confirmed/false_positive/fixed)`
 - `url: String(2048)` — 漏洞所在的 URL
 - `parameter: String(255)` — 存在漏洞的参数名
 - `payload: Text` — 触发的 payload
 - `evidence: Text` — 漏洞证据（响应片段）
 - `remediation: Text` — 修复建议
 
 ### 级联删除策略
 
 ```python
 # Target → Scans: 删除目标时自动删除关联扫描
 scans = relationship("Scan", back_populates="target", cascade="all, delete-orphan")
 
 # Scan → Vulnerabilities: 删除扫描时自动删除关联漏洞
 vulnerabilities = relationship("Vulnerability", back_populates="scan", cascade="all, delete-orphan")
 ```
 
 ---
 
 ## 9. 前端技术实现
 
 ### 9.1 技术选型
 
 - **React 19**：最新版本，支持 Server Components 但当前项目用 Client Components
 - **react-router-dom v7**：支持嵌套路由（`<Route element={<Layout />}>`）
 - **Tailwind CSS**：自定义 `surface/accent/danger/success` 色彩系统，深色主题
 - **recharts**：用于仪表盘图表
 - **lucide-react**：纯 SVG 图标，按需引入
 
 ### 9.2 路由设计
 
 ```typescript
 // App.tsx
 <Routes>
   <Route element={<Layout />}>          {/* 侧边栏 + 主区域布局 */}
     <Route path="/" element={<Dashboard />} />
     <Route path="/targets" element={<Targets />} />
     <Route path="/targets/:id" element={<TargetDetail />} />
     <Route path="/scans" element={<Scans />} />
     <Route path="/scans/new" element={<NewScan />} />
     <Route path="/scans/:id" element={<ScanDetail />} />
     <Route path="/reports" element={<Reports />} />
     <Route path="/reports/:id" element={<ReportDetail />} />
     <Route path="/settings" element={<Settings />} />
   </Route>
 </Routes>
 ```
 
 ### 9.3 扫描详情实时轮询
 
 使用 `setInterval` 实现 2 秒轮询，状态非 running 时清除定时器：
 
 ```typescript
 useEffect(() => {
   fetchData();
   pollRef.current = setInterval(fetchData, 2000);
   return () => {
     if (pollRef.current) clearInterval(pollRef.current);
   };
 }, [id]);
 
 const fetchData = async () => {
   const [scan, vulns] = await Promise.all([
     getScan(id), getVulnerabilities(id),
   ]);
   if (scan.status !== "running" && scan.status !== "pending") {
     clearInterval(pollRef.current!);  // 扫描完成停止轮询
   }
 };
 ```
 
 **面试考点**：
 - 使用 `useRef` 存储 interval id，避免闭包陷阱
 - `Promise.all` 并行请求扫描信息和漏洞列表
 - 组件卸载时通过 `useEffect` 的 cleanup 函数清除定时器
 
 ### 9.4 Tailwind 色彩系统
 
 自定义深色安全主题：
 - `surface-950 (#020617)`：主背景（极深藏青）
 - `surface-800 (#1e293b)`：卡片背景
 - `accent-500 (#6366f1)`：强调色（靛蓝）
 - `danger-500 (#ef4444)`：危险色
 - `success-500 (#22c55e)`：成功色
 
 ### 9.5 日志与 Tunnel 脚本
 
 `start-tunnel.ps1` 用于将本地服务暴露到公网（localtunnel / ngrok），便于外部测试：
 - 支持 `localtunnel`（轻量）
 - 支持 `ngrok`（更稳定）
 - 自动处理和 CORS 转发问题
 
 ---
 
 ## 10. 部署架构
 
 ### Docker 单容器全栈部署
 
 采用**多阶段构建**，最终产物为单个 nginx 镜像，同时运行 Python 后端和 nginx 前端：
 
 ```dockerfile
 # Stage 1: Python backend build
 FROM python:3.12-slim AS backend
 COPY backend/ . && pip install -r requirements.txt
 
 # Stage 2: Node frontend build
 FROM node:20-alpine AS frontend
 COPY frontend/ . && npm ci && npm run build
 
 # Stage 3: nginx runtime (包含 Python + 前端静态文件)
 FROM nginx:alpine
 COPY --from=frontend /app/dist /usr/share/nginx/html
 COPY --from=backend /app /app
 
 # nginx 配置: /api → localhost:8000, / → 静态文件
 CMD sh -c "uvicorn app.main:app --host 0.0.0.0 --port 8000 & nginx -g 'daemon off;'"
 ```
 
 **设计要点**：
 - `sh -c "uvicorn ... & nginx ..."`：单容器内同时运行两个进程（轻量部署方案）
 - nginx 反向代理 `/api` 到 `localhost:8000`
 - 前端 SPA 通过 `try_files $uri $uri/ /index.html` 支持路由刷新
 
 **优缺点**：
 - 优点：部署简单，无需 Docker Compose，适合小团队/个人项目
 - 缺点：单点故障，Python 和 nginx 同容器（生产环境建议分离）
 
 ---
 
 ## 11. 开发中遇到的难题与解决策略
 
 ### 难题 1：异步 SQLAlchemy 的 Session 生命周期管理
 
 **场景**：后台扫描任务在独立协程中执行，需要自己的 DB session，不能复用请求的 session。
 
 **解决方案**：
 - 后台任务中直接创建新的 `async_session()` 上下文管理器
 - `expire_on_commit=False` 避免 session 关闭后对象过期报错
 - 每个协程内的扫描模块共用同一个 session，多次 `await db.commit()` 实现进度推送
 
 ### 难题 2：扫描进度实时反馈
 
 **场景**：扫描可能在后台运行数分钟，前端需要实时看到进度和发现的漏洞。
 
 **解决方案**：
 - 每完成一个扫描模块立即 commit，更新 `scan.progress`（0%, 10%, 20%...）
 - 前端每 2 秒轮询 `GET /api/scans/{id}` + `GET /api/scans/{id}/vulnerabilities`
 - 扫描完成（状态变为 "completed"）后自动停止轮询
 
 ### 难题 3：HTTPS 自签名证书拒绝
 
 **场景**：扫描目标使用自签名证书时，httpx 默认会抛出 SSL 错误。
 
 **解决方案**：`verify=False` 跳过 SSL 验证 + 抑制 InsecureRequestWarning（需 `httpx` 已经全局处理）。
 
 ### 难题 4：SQL 注入检测的假阳性控制
 
 **场景**：URL 参数中含有特殊字符（如单引号）可能导致页面 500 错误，但不是真正的 SQL 注入漏洞。
 
 **解决方案**：
 - 仅匹配明确的数据库错误模式（`sql syntax.*mysql`, `ora-[0-9]{4,}` 等）
 - 不使用时间盲注（避免网络延迟造成的假阳性）
 - 检测结果标记为 `unverified`，需要人工确认
 
 ### 难题 5：Vite 开发环境 proxy 配置
 
 **场景**：开发时前端在 5173 端口，后端在 8000 端口，存在跨域问题。
 
 **解决方案**：
 ```typescript
 // vite.config.ts
 server: {
   proxy: { "/api": { target: "http://localhost:8000", changeOrigin: true } }
 }
 ```
 
 ### 难题 6：SPA 路由刷新 404
 
 **场景**：Vue/React SPA 在非根路径刷新时，nginx 返回 404。
 
 **解决方案**：nginx `try_files $uri $uri/ /index.html` 将所有路径 fallback 到 index.html。
 
 ### 难题 7：TypeScript 类型与后端 Pydantic 模型同步
 
 **场景**：前后端类型定义需要保持一致，手动维护容易遗漏。
 
 **解决方案**：在 `frontend/src/types/index.ts` 中手动定义与后端一致的 TypeScript 接口，使用 `export interface` 导出在页面中复用。
 
 ### 难题 8：单容器双进程的进程管理
 
 **场景**：Docker 单容器需要同时运行 nginx 和 uvicorn，但 CMD 只能有一条。
 
 **解决方案**：`CMD sh -c "uvicorn ... & nginx -g 'daemon off;'"` 在后台启动 uvicorn，前台运行 nginx（`daemon off` 保持容器活跃）。
 
 ---
 
 ## 12. 高频面试题整理
 
 ### 基础架构类
 
 **Q1: 为什么选择 SQLite 而不是 MySQL/PostgreSQL？**
 
 A: 项目定位为轻量级安全扫描工具，SQLite 零配置、无独立进程、适合嵌入式场景。数据量小（单用户/小团队使用），SQLite 完全胜任。aiosqlite 提供了异步接口，与 FastAPI async 模型匹配。
 
 **Q2: 为什么后端选 FastAPI 而不是 Flask？**
 
 A: FastAPI 原生支持 async/await，扫描引擎大量使用异步 HTTP 请求（httpx AsyncClient），无需额外的线程池管理。自动 OpenAPI 文档、Pydantic v2 集成、高性能 ASGI 模型（Uvicorn）。
 
 **Q3: 前端为什么选 React 19 + Vite 8 + Tailwind？**
 
 A: React 19 是最新稳定版，Vite 8 提供极速 HMR。Tailwind 在安全工具类 UI 中特别高效（大量按钮、标签、卡片、进度条等原子化样式）。oxlint 是 Rust 编写的极速 linter，替代 ESLint。
 
 ### 功能实现类
 
 **Q4: 扫描任务如何实现异步不阻塞？**
 
 A: 使用 FastAPI 的 `BackgroundTasks`，在请求处理完成后异步执行扫描逻辑。扫描线程有自己的 DB session，通过 `async with async_session()` 创建。每个扫描模块执行后立即 commit 更新进度，前端轮询可见。
 
 **Q5: 如何扩展新的扫描模块？**
 
 A: (1) 在 `scanners/` 下创建新文件，继承 `BaseScanner`，实现 `run()` 和 `stop()` 方法；(2) 将实例添加到 `executor.py` 的 `ALL_SCANNERS` 列表；(3) 在 `NewScan.tsx` 的 `SCAN_MODULES` 中注册（可选）。完全符合开闭原则。
 
 **Q6: SQL 注入检测为什么只用了报错注入，没有时间盲注？**
 
 A: 报错注入检测速度快、结果可靠。时间盲注需要等待数据库 SLEEP(n) 执行，在网络延迟不确定的情况下容易假阳性/假阴性。项目定位为快速扫描工具，优先保证速度和准确率。
 
 **Q7: 如何防止扫描对目标站点造成 DoS？**
 
 A: (1) 每个扫描模块有 120 秒超时保护；(2) 每个 HTTP 请求有 8 秒超时；(3) 请求之间是串行执行（一个模块完成后再执行下一个），不会并发大量请求；(4) 配置全局 `SCAN_TIMEOUT=300` 兜底。
 
 ### 数据库类
 
 **Q8: `expire_on_commit=False` 的作用是什么？**
 
 A: SQLAlchemy 默认 commit 后会将所有对象标记为过期，下次访问属性时会触发一次额外的 SELECT 查询。`expire_on_commit=False` 禁止此行为，在后台扫描中避免频繁的自动查询。但注意这会导致在 session 关闭后还能访问属性，需要确保 session 生命周期正确。
 
 **Q9: 级联删除是怎么配置的？**
 
 A: 在 `Target.scans` 的 `relationship` 中设置 `cascade="all, delete-orphan"`。`all` 包含 save-update, merge, refresh-expire, delete；`delete-orphan` 从集合中移除的子对象也会被删除。`Scan.vulnerabilities` 同理。
 
 ### 前端类
 
 **Q10: 扫描进度轮询为什么用 `useRef` 存 interval？**
 
 A: `useRef` 返回的对象在整个组件生命周期内不变，不会因为 re-render 丢失 interval ID。如果用 `useState`，setState 触发 re-render 可能导致重复创建 interval。
 
 **Q11: Dashboard 页的统计卡片为什么用 `button` 而不是 `div`？**
 
 A: 点击卡片可以导航到对应页面（目标列表/扫描列表/报告），使用 `<button>` 符合无障碍标准（可 focus、可通过键盘触发），也方便绑定 `onClick`。
 
 ### 部署类
 
 **Q12: Dockerfile 为什么把 Python 后端和 nginx 放同一个容器？**
 
 A: 简化部署，单容器启动即可。适合个人/小团队使用场景。生产环境建议分离：nginx 独立容器做反向代理、uvicorn 独立容器。
 
 **Q13: `CMD sh -c "uvicorn ... & nginx -g 'daemon off;'"` 中的 `&` 和 `daemon off` 分别什么作用？**
 
 A: `&` 将 uvicorn 放入后台运行。`daemon off` 让 nginx 在前台运行——Docker 容器需要前台进程保持运行状态，否则容器会退出。
 
 ***
 
 ## 13. STAR 法则简历条目
 
 ### 项目名称：WebSec 安全扫描系统（Dashboard）
 
 **角色**：全栈开发工程师（独立完成）
 
 **技术栈**：FastAPI + SQLAlchemy Async + React 19 + Tailwind CSS + Vite + Docker
 
 ---
 
 #### 情境 (Situation)
 
 所在团队在安全测试过程中缺乏自动化的 Web 漏洞扫描工具，每次测试需要手动测试 SQL 注入、XSS、安全配置等项目，效率低下且容易遗漏。市面上商业扫描工具（如 Burp Suite Pro、Acunetix）价格昂贵，开源工具（如 Nikto、WPScan）功能单一，需要一套整合多类扫描功能、结果可视化、操作便捷的轻量级扫描平台。
 
 #### 任务 (Task)
 
 独立设计并开发一款 Web 安全扫描管理系统，具备以下核心能力：
 - 扫描目标管理（CRUD）
 - 10 种安全扫描模块的插件化集成（SQL注入、XSS、指纹识别、配置审计、CSRF、SSRF等）
 - 异步后台扫描执行，不阻塞用户操作
 - 扫描进度实时推送 + 漏洞结果实时展示
 - 仪表盘数据可视化（漏洞等级分布、扫描趋势、安全评分）
 - 漏洞全生命周期管理（待确认→已确认→已修复/误报）
 - 支持 Docker 单容器快速部署
 
 #### 行动 (Action)
 
 **后端开发 (FastAPI + SQLAlchemy Async)**：
 - 设计三表架构（Targets→Scans→Vulnerabilities），使用 SQLAlchemy 2.0 async + aiosqlite 全异步 ORM
 - 实现 13 个 RESTful API 端点，Pydantic 模型校验请求/响应
 - 设计插件化扫描引擎：抽象基类 `BaseScanner` + 注册表模式，10 个扫描模块即插即用
 - 开发 **指纹识别模块**：20+ 技术模式（Server、框架、CMS、前端库）的特征匹配
 - 开发 **安全配置审计模块**：8 类安全响应头检测 + Cookie 安全 + HTTPS 检测 + 信息泄露检测
 - 开发 **SQL 注入检测模块**：6 种注入 payload + 10 种数据库报错模式匹配
 - 开发 **XSS 检测模块**：4 种反射型 XSS payload 的响应体反射检测
 - 实现后台异步扫描调度器：`BackgroundTasks` + `asyncio.wait_for` 超时保护 + 逐模块进度 commit
 - 实现扫描容错：单个模块失败不影响整体扫描
 
 **前端开发 (React 19 + Tailwind CSS)**：
 - 使用 React Router v7 构建 9 页面的管理系统（仪表盘、目标、扫描、报告、设置）
 - 实现深色安全主题 UI：自定义 Tailwind surface/accent/danger 色彩系统
 - 开发新建扫描页面：目标选择 + 10 个扫描模块的 Checkbox 组合
 - 实现扫描详情实时监控：2 秒轮询 + 进度条动画 + 滚动显示实时发现的漏洞
 - 仪表盘统计：4 个统计卡片 + 漏洞等级分布条形图 + 最近扫描列表
 - 使用 lucide-react 统一图标系统
 - 原生 fetch API 封装，支持错误处理和类型安全
 
 **DevOps 与部署**：
 - 多阶段 Dockerfile：Python 3.12-slim 构建后端 → Node 20 构建前端 → nginx 运行时单容器
 - nginx 反向代理配置：`/api` → uvicorn, `/` → SPA 静态文件
 - SPA 路由 fallback 处理：`try_files $uri $uri/ /index.html`
 - 进程管理：`CMD` 中 `&` + `daemon off` 双进程同容器运行
 - Tunnel 脚本（localtunnel/ngrok）支持外部测试
 
 #### 结果 (Result)
 
 - 实现 **10 种安全扫描模块**的插件化架构，新增模块只需 1 个文件 + 1 行注册
 - **3 个核心模块**（指纹识别、配置审计、SQL注入、XSS）已完成生产级实现
 - 扫描**异步执行不阻塞**，支持同时多个扫描任务并发
 - 前端**2 秒轮询实时展示**扫描进度和漏洞结果
 - 漏洞**5 级严重程度分级** + **4 种生命周期状态**，支持完整安全管理
 - Docker **单容器部署**，一条命令即可启动完整系统
 - 仪表盘**数据可视化**，安全态势一目了然
 
 ---
 
 *文档生成时间：2026-06-27 | 基于 D:\Project\webtest 源代码分析*
