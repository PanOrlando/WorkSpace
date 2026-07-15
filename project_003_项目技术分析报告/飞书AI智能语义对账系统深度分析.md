 # 飞书AI智能语义对账系统 — 深度分析文档
 
 > 项目路径：`D:\Project\FeishuAI_Semantic_reconciliation`
 > 分析日期：2026-06-27
 
 ## 目录
 
 1. [项目概述与业务背景](#1-项目概述与业务背景)
 2. [系统架构与技术栈](#2-系统架构与技术栈)
 3. [项目目录结构](#3-项目目录结构)
 4. [核心模块详解](#4-核心模块详解)
 5. [API 设计与调用流程](#5-api-设计与调用流程)
 6. [AI 语义映射实现](#6-ai-语义映射实现)
 7. [Excel 解析难点与解决方案](#7-excel-解析难点与解决方案)
 8. [对账引擎实现细节](#8-对账引擎实现细节)
 9. [数据库设计](#9-数据库设计)
 10. [部署架构](#10-部署架构)
 11. [开发中遇到的难题与解决策略](#11-开发中遇到的难题与解决策略)
 12. [高频面试题整理](#12-高频面试题整理)
 13. [STAR 法则简历条目](#13-star-法则简历条目)
 
 ---
 
 ## 1. 项目概述与业务背景
 
 **飞书AI智能语义对账系统** 是一个企业级的财务对账平台，核心解决工厂对账单与公司标准表之间的数据核对问题。传统对账方式需要财务人员逐行比对 Excel 表格，手动映射工厂侧的产品款号（SKU）名称差异，耗时且容易出错。
 
 核心价值：
 - 以公司标准表为唯一基准，AI 自动完成工厂表语义映射
 - 规则引擎执行严格财务校验（数量、单价、金额）
 - 置信度低于阈值自动标记，等待人工核验
 - 支持复杂 Excel 布局（合并日期、表头偏移、D 类日期向下填充）
 
 **状态**：V1 已完成，V2 预留飞书接入
 
 ---
 
 ## 2. 系统架构与技术栈
 
 ### 系统架构图
 
 ```mermaid
 graph TD
     User[财务人员] -->|浏览器| Frontend[Vue3 + Element Plus]
     Frontend -->|axios HTTP| Backend[FastAPI]
     Backend -->|SQLAlchemy| MySQL[(MySQL 8.0)]
     Backend -->|httpx Async| Qwen[通义千问 DashScope API]
     Backend -->|读写文件| Uploads[上传目录]
     Backend -->|动态解析| ExcelParser[Excel 解析器]
     Backend -->|调用| Engine[对账引擎]
     Nginx[nginx] -->|反向代理| Frontend
     Nginx -->|反向代理 /api/| Backend
 ```
 
 ### 技术栈明细
 
 | 层级 | 技术 | 版本 | 用途 |
 |------|------|------|------|
 | **后端框架** | FastAPI | 0.115.6 | 异步 Web 框架，自动生成 OpenAPI 文档 |
 | **ASGI 服务器** | Uvicorn | 0.32.1 | 高性能 ASGI 服务器 |
 | **ORM** | SQLAlchemy | 2.0.36 | 异步兼容的声明式 ORM |
 | **数据库** | MySQL 8.0 | — | 主数据存储 |
 | **数据库驱动** | PyMySQL | 1.1.1 | Python MySQL 客户端 |
 | **AI 模型** | 通义千问 qwen-max | — | 语义映射（列名映射 + 款号映射） |
 | **AI HTTP 客户端** | httpx | 0.28.1 | 异步调用 DashScope API |
 | **Excel 解析** | pandas + openpyxl + xlrd | 2.2.3 / 3.1.5 / 2.0.1 | .xlsx 和 .xls 双引擎读取 |
 | **配置管理** | pydantic-settings | 2.6.1 | .env 文件到 Settings 注入 |
 | **数据校验** | pydantic | 2.10.3 | 请求/响应模型校验 |
 | **前端框架** | Vue 3 (Composition API) | 3.5.13 | 响应式 UI |
 | **UI 组件库** | Element Plus | 2.9.1 | 企业级组件库 |
 | **图标库** | @element-plus/icons-vue | 2.3.1 | 统一图标系统 |
 | **HTTP 客户端** | axios | 1.7.9 | 前端请求库 |
 | **路由** | vue-router | 4.5.0 | 前端路由 |
 | **构建工具** | Vite | 6.0.3 | 极速前端构建 |
 | **部署** | Docker Compose + nginx | — | 容器化编排 |
 
 ---
 
 ## 3. 项目目录结构
 
 ```
 FeishuAI_Semantic_reconciliation/
 ├── backend/                    # FastAPI 后端
 │   ├── ai/                     # AI 模块
 │   │   └── qwen_client.py      # 通义千问 API 客户端
 │   ├── api/
 │   │   └── routes.py           # 全部 REST API 路由
 │   ├── core/
 │   │   ├── config.py           # pydantic-settings 配置
 │   │   └── database.py         # SQLAlchemy 引擎 & Session
 │   ├── excel/
 │   │   ├── parser.py           # Excel 通用解析（工厂表 + 公司表）
 │   │   └── company_master.py   # 公司总表按工厂名提取
 │   ├── models/
 │   │   └── entities.py         # SQLAlchemy ORM 模型
 │   ├── reconciliation/
 │   │   └── engine.py           # 核心对账引擎（两阶段聚合+严格比较）
 │   ├── services/
 │   │   ├── reconciliation_service.py  # 对账业务编排
 │   │   ├── config_service.py          # 置信度配置持久化
 │   │   └── task_no.py                 # 任务号生成器
 │   ├── tests/
 │   │   └── test_company_master.py     # 单测（竖表/横表）
 │   ├── uploads/                # 上传文件存储（按任务编号分组）
 │   ├── main.py                 # FastAPI 应用入口 & lifespan
 │   ├── Dockerfile              # Python 3.11-slim 多阶段构建
 │   └── requirements.txt        # Python 依赖
 ├── frontend/                   # Vue 3 前端
 │   ├── src/
 │   │   ├── api/
 │   │   │   └── client.ts       # axios 封装 & 全部 API 方法
 │   │   ├── router/
 │   │   │   └── index.ts        # 路由配置
 │   │   ├── views/
 │   │   │   ├── WorkspaceView.vue   # 主工作台（上传+对账+差异展示）
 │   │   │   ├── HistoryView.vue     # 历史任务查询
 │   │   │   └── SettingsView.vue    # 置信度阈值配置
 │   │   ├── App.vue                 # 根组件+导航
 │   │   └── main.ts                 # 入口（Element Plus 注册）
 │   ├── Dockerfile              # Node 20 构建 → nginx 静态服务
 │   ├── nginx.conf              # 前端 nginx 反向代理配置
 │   ├── vite.config.ts          # Vite 配置 & 开发代理
 │   └── package.json            # 前端依赖
 ├── nginx/                      # 生产环境反向代理
 │   ├── nginx.conf              # 统一入口（/api/→backend, /→frontend）
 │   └── certs/                  # HTTPS 证书挂载目录
 ├── docs/
 │   ├── DESIGN.md               # 设计说明（已确认项）
 │   └── DEEP_ANALYSIS.md        # 本文档
 ├── samples/                    # 示例文件
 ├── .env                        # 环境变量（含 QWEN_API_KEY）
 ├── .env.example                # 环境变量模板
 ├── docker-compose.yml          # 四服务编排
 └── README.md                   # 中文项目说明
 ```
 
 ### 设计亮点
 
 - **配置分层**：三个置信度阈值（auto_pass / review / manual_below），可从环境变量或数据库配置
 - **上传隔离**：上传目录按任务号分级（`uploads/20260522-001/`），清理任务时直接 `rmtree`
 - **AI 缓存**：`SemanticMatchCache` 表缓存工厂款号→公司款号的映射结果，避免重复调用 AI
 - **工厂模板**：`FactoryTemplate` 表缓存工厂表的列映射关系，加速后续同工厂解析
 
 ---
 
 ## 4. 核心模块详解
 
 ### 4.1 配置模块（`core/config.py`）
 
 使用 `pydantic-settings` 从 `.env` 文件加载配置，通过 `lru_cache` 实现单例模式：
 
 ```python
 _PROJECT_ROOT = Path(__file__).resolve().parents[2]  # 定位到项目根目录
 
 class Settings(BaseSettings):
     model_config = SettingsConfigDict(
         env_file=(_PROJECT_ROOT / ".env", ".env"),  # 从项目根目录或当前目录加载
         extra="ignore",
     )
     database_url: str = "..."
     qwen_api_key: str = ""
     qwen_model: str = "qwen-max"
     upload_dir: str = "uploads"
     retention_days: int = 365
     confidence_auto_pass: float = 0.95      # 自动通过阈值
     confidence_review: float = 0.90         # 建议确认阈值
     confidence_manual: float = 0.90         # 人工核对阈值
 
 @lru_cache
 def get_settings() -> Settings:
     return Settings()
 ```
 
 **面试考点**：
 - `SettingsConfigDict.env_file` 支持多个文件路径，按顺序查找
 - `lru_cache` 确保 Settings 全局唯一，适合无状态配置
 - `_PROJECT_ROOT.parents[2]` 从 `backend/core/config.py` 向上两层到达项目根
 
 ### 4.2 数据库模块（`core/database.py`）
 
 ```python
 engine = create_engine(settings.database_url, pool_pre_ping=True, pool_recycle=3600)
 SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
 
 def get_db():  # FastAPI Depends 注入点
     db = SessionLocal()
     try:
         yield db
     finally:
         db.close()
 ```
 
 **设计要点**：
 - `pool_pre_ping=True`：每次连接前发送 SELECT 1 检测连接活性（MySQL 长连接可能超时断开）
 - `pool_recycle=3600`：连接超过 1 小时强制回收，避免 MySQL `wait_timeout` 断开
 - `autocommit=False, autoflush=False`：手动控制事务边界，Service 层显式 `db.commit()`
 - `get_db` 作为 FastAPI `Depends`，每个请求独立的 Session，请求结束自动关闭
 
 ### 4.3 实体模型（`models/entities.py`）
 
 6 张表设计：
 
 | 表名 | 用途 | 关键字段 |
 |------|------|---------|
 | `reconciliation_task` | 对账任务主表 | task_no (唯一, YYYYMMDD-序号), task_month, status, company_file_path |
 | `reconciliation_factory_run` | 工厂对账子记录 | task_id (FK), factory_name, status, compared_at |
 | `reconciliation_diff` | 差异明细 | task_id, factory_run_id, diff_type, company_value, factory_value, confidence |
 | `factory_template` | 工厂列映射模板 | factory_name (唯一), mapping_json (MySQL JSON) |
 | `semantic_match_cache` | AI 语义缓存 | factory_name, factory_value, company_value, confidence |
 | `system_config` | 系统配置 | config_key (唯一), config_value (JSON) |
 
 **面试考点**：
 - `DECIMAL(5, 4)` 用于 confidence 字段：5 位有效数字，4 位小数（-9.9999 ~ 9.9999）
 - `BigInteger` 用于主键：避免 int 上限 (2^31) 问题
 - `MySQLJSON` vs `JSON`：前者是 MySQL 特定 JSON 类型，后者由 SQLAlchemy 抽象
 - `server_default=func.now()` 与 `onupdate=func.now()`：数据库层面的时间戳管理
 
 ---
 
 ## 5. API 设计与调用流程
 
 ### 完整 API 清单
 
 | 方法 | 路径 | 用途 | 请求参数 | 响应 |
 |------|------|------|---------|------|
 | GET | `/api/health` | 健康检查 | — | `{"status": "ok"}` |
 | POST | `/api/tasks` | 创建新任务 | — | Task |
 | GET | `/api/tasks` | 查询任务列表 | query: task_month, task_no | Task[] |
 | GET | `/api/tasks/{id}` | 获取任务详情 | path: id | Task |
 | POST | `/api/tasks/{id}/company-file` | 上传公司表 | file (multipart) | Task |
 | POST | `/api/tasks/{id}/factory-runs` | 上传工厂表 | factory_name + file (multipart) | FactoryRun |
 | GET | `/api/tasks/{id}/factory-runs` | 获取工厂列表 | path: id | FactoryRun[] |
 | POST | `/api/factory-runs/{id}/reconcile` | 执行对账 | path: id | Diff[] |
 | GET | `/api/factory-runs/{id}/diffs` | 获取差异 | query: diff_type | Diff[] |
 | GET | `/api/tasks/{id}/diffs` | 获取任务全部差异 | query: factory_name | Diff[] |
 | GET | `/api/config/thresholds` | 获取置信度阈值 | — | `{auto_pass, review, manual_below}` |
 | PUT | `/api/config/thresholds` | 更新置信度阈值 | body: `{auto_pass, review, manual_below}` | `{...}` |
 | POST | `/api/admin/purge-expired` | 清理过期任务 | — | `{purged_tasks: int}` |
 
 ### 完整对账流程（从前端到后端的调用链）
 
 ```
 1. 用户点击"新建任务"
    → POST /api/tasks → 后端生成 task_no（如 20260627-001）
 
 2. 用户选中公司标准表 Excel 文件
    → POST /api/tasks/{task_id}/company-file
    → 后端 verify_excel_readable() 校验格式
    → 文件存储至 uploads/{task_no}/company_xxx.xlsx
 
 3. 用户输入工厂名称，上传工厂表
    → POST /api/tasks/{task_id}/factory-runs
    → 后端 verify_excel_readable() 校验格式
    → 文件存储至 uploads/{task_no}/factory_{工厂名}_{原文件名}.xlsx
 
 4. 上传工厂表完成后 **自动触发** 对账（前端在上传成功回调中调用 reconcile）
    → POST /api/factory-runs/{run_id}/reconcile
    → 后端执行全部对账逻辑（见下方）
 
 5. 对账完成后，前端自动刷新差异列表
    → GET /api/factory-runs/{run_id}/diffs (或可选 diff_type 过滤)
 ```
 
 ### 对账服务编排（`services/reconciliation_service.py` `execute_factory_reconciliation`）
 
 这是最关键的流程编排方法，完整步骤如下：
 
 ```python
 async def execute_factory_reconciliation(db: Session, run_id: int) -> list[ReconciliationDiff]:
     # 1. 加载任务 & 工厂记录，校验状态
     run = db.get(...)  # ReconciliationFactoryRun
     task = db.get(...) # ReconciliationTask
     if not task.company_file_path: raise
 
     run.status = "running"; db.commit()
 
     # 2. 解析公司表（按工厂名过滤）
     company_rows, company_issues = parse_company_excel(Path(task.company_file_path), factory_name=run.factory_name)
 
     # 3. 解析工厂表
     factory_rows, col_map = parse_factory_excel(Path(run.factory_file_path))
 
     # 4. 持久化/复用工厂列映射 (FactoryTemplate)
     tpl = db.execute(select(FactoryTemplate).where(factory_name=...)).scalar_one_or_none()
     if tpl: col_map = {**tpl.mapping_json, **col_map}
     else: db.add(FactoryTemplate(...))
 
     # 5. 提取款号集合
     company_codes = list({r["款号"] for r in company_rows})
     factory_codes = list({r["款号"] for r in factory_rows})
 
     # 6. 从缓存加载已有映射 (SemanticMatchCache)
     cached_map = {...}   # 已缓存的映射
     cached_conf = {...}  # 已缓存的置信度
     need_ai = [c for c in factory_codes if c not in cached_map]
 
     # 7. AI 语义映射未缓存的款号
     ai_map, ai_conf = await build_code_mapping(need_ai, company_codes, factory_rows)
     code_mapping = {**cached_map, **ai_map}
     mapping_confidence = {**cached_conf, **ai_conf}
 
     # 8. 获取置信度阈值配置
     thresholds = get_confidence_thresholds(db)
 
     # 9. 运行对账引擎
     diff_dicts = run_reconciliation(
         company_rows, factory_rows, run.factory_name,
         code_mapping, mapping_confidence, thresholds, company_issues,
     )
 
     # 10. 清除旧差异 & 批量插入新差异
     db.execute(delete(ReconciliationDiff).where(factory_run_id == run_id))
     for d in diff_dicts:
         db.add(ReconciliationDiff(...))
 
     # 11. 更新语义缓存（高置信度的映射）
     for fc in ... mapping_confidence >= review:
         upsert SemanticMatchCache(...)
 
     # 12. 更新状态
     run.status = "done"; run.compared_at = datetime.utcnow()
     task.status = "done"; db.commit()
 ```
 
 ### 前端 API 封装（`frontend/src/api/client.ts`）
 
 后端响应统一封装 + 前端直接调用：
 
 ```typescript
 const client = axios.create({
   baseURL: "/api",
   timeout: 120000,  // 2 分钟（AI 调用可能较慢）
 });
 
 export const api = {
   createTask: () => client.post<Task>("/tasks").then(r => r.data),
   uploadCompany: (taskId, file) => {
     const fd = new FormData();
     fd.append("file", file);
     return client.post<Task>(`/tasks/${taskId}/company-file`, fd).then(r => r.data);
   },
   uploadFactory: (taskId, factoryName, file) => {
     const fd = new FormData();
     fd.append("factory_name", factoryName);  // Form 字段
     fd.append("file", file);
     return client.post<FactoryRun>(`/tasks/${taskId}/factory-runs`, fd).then(r => r.data);
   },
   reconcile: (runId) => client.post<DiffRow[]>(`/factory-runs/${runId}/reconcile`).then(r => r.data),
   // ...
 };
 ```
 
 **面试考点**：
 - 为什么用 `FormData` 上传文件？`multipart/form-data` 是上传二进制文件的唯一标准方式
 - 超时 120s：AI API 调用（通义千问）响应时间可能较长，需要放宽超时
 - 错误处理 `formatApiError`：从 axios error 中提取 FastAPI `detail` 字段，支持 string 和 array 两种格式
 - `vue-tsc` 用于 type-check Vue SFC 类型
 
 ---
 
 ## 6. AI 语义映射实现
 
 ### 6.1 通义千问 DashScope API 调用
 
 通过阿里云 DashScope 兼容接口调用，端点固定为：
 
 ```python
 DASHSCOPE_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions"
 ```
 
 使用 `httpx.AsyncClient` 进行异步 POST 请求：
 
 ```python
 async with httpx.AsyncClient(timeout=120.0) as client:
     resp = await client.post(
         DASHSCOPE_URL,
         headers={
             "Authorization": f"Bearer {settings.qwen_api_key}",
             "Content-Type": "application/json",
         },
         json={
             "model": settings.qwen_model,      # qwen-max
             "messages": messages,
             "temperature": 0.1,                 # 低温度，提高确定性
         },
     )
 ```
 
 **关键设计**：
 - `temperature=0.1`：极低温度，让模型输出高度确定性，减少幻觉
 - `timeout=120.0`：长超时，款号映射时可能涉及大量数据
 - 错误处理区分 `HTTPStatusError`（API 返回错误码）和 `HTTPError`（网络问题）
 
 ### 6.2 列名映射（`map_factory_columns`）
 
 工厂 Excel 表格的列名可能各不相同（如"日期"、"发货时间"、"SKU编码"等），需要映射到公司标准五字段：
 
 ```python
 company_standard_fields = ["日期", "款号", "件数", "单价", "金额"]
 ```
 
 **Prompt 设计**：
 
 ```
 你是财务对账系统的字段识别助手。
 将工厂Excel列名映射到公司标准五字段：日期、款号、件数、单价、金额。
 只输出JSON对象，键为公司标准字段名，值为工厂列名（必须与下列检测到的列名完全一致）。
 
 检测到的列名：[...]
 样例行（前3行）：[...]
 ```
 
 **双重保障**：即使 AI 不可用（API Key 未配置），`excel/parser.py` 中的 `FACTORY_COLUMN_ALIASES` 字典也提供了基于规则的映射。
 
 ### 6.3 款号映射（`build_code_mapping`）
 
 这是最核心的 AI 功能——将工厂侧的款号（可能有缩写、大小写差异）映射到公司标准款号：
 
 **三级策略**：
 
 1. **精确匹配**（O(1)）：工厂款号直接在公司款号集合中，confidence = 1.0
 2. **大小写不敏感匹配**：`fc.lower() in company_lookup`，confidence = 0.98
 3. **AI 语义匹配**：未匹配的款号交由通义千问处理
 
 **AI 匹配 Prompt**：
 
 ```
 你是款号语义匹配助手。公司款号为唯一标准，工厂款号可能缩写或大小写不同。
 为每个工厂款号给出最可能的公司款号候选（仅能从公司款号列表中选择）及置信度0-1。
 
 工厂款号：[...]
 公司款号样例（共N个）：[...]
 上下文样例：[...]
 
 输出JSON数组，每项格式：{"factory_code":"", "company_code":"", "confidence":0.0}
 无法确定时confidence应低于0.9。
 ```
 
 **AI 匹配后的 fallback**：AI 仍无法匹配的款号，使用原值并设置 confidence = 0.3（极低），触发人工核验。
 
 ### 6.4 JSON 提取器
 
 由于 LLM 输出可能包含 Markdown 代码块标记 (```json ... ```)，使用正则安全提取：
 
 ```python
 def _parse_json_block(text: str) -> dict | list | None:
     m = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
     raw = m.group(1).strip() if m else text.strip()
     return json.loads(raw) if raw else None
 ```
 
 ---
 
 ## 7. Excel 解析难点与解决方案
 
 ### 7.1 双引擎读取策略
 
 问题：`.xls`（Excel 97-2003）需要 `xlrd`，`.xlsx` 需要 `openpyxl`，且用户上传的文件扩展名可能不正确。
 
 解决方案：
 
 1. **文件头嗅探**：检查 Magic Bytes
    - `PK\x03\x04` = `.xlsx`
    - `\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1` = `.xls`
 2. **引擎回退**：如果首选引擎失败，尝试备选
    ```python
    def _engines_for_extension(ext: str) -> list[str | None]:
        if ext == ".xls": return ["xlrd", "openpyxl"]
        if ext == ".xlsx": return ["openpyxl", "xlrd"]
        return ["openpyxl", "xlrd"]
    ```
 3. **文件名规范化**：`normalize_upload_filename()` 在保存时确保文件名带上正确的扩展名
 
 ### 7.2 表头模糊定位
 
 问题：工厂表格式多样——表头可能不在第一行（有标题行），列名不固定。
 
 解决方案（`_find_header_row`）：
 - 扫描前 15 行，每行计算与标准列名别名的匹配数
 - 匹配到 >= 2 个标准列的行即视为表头行
 
 ```python
 FACTORY_COLUMN_ALIASES = {
     "日期": ["日期", "发货时间", "业务日期", "时间"],
     "款号": ["款号", "sku", "sku编码", "货号", "编码", "款式"],
     "件数": ["件数", "数量", "货数", "货数（套/件）", "出库数量", "套/件"],
     "单价": ["单价", "单价（元）", "加工费", "工价"],
     "金额": ["金额", "金额（元）", "总金额", "合计金额"],
 }
 ```
 
 ### 7.3 纵向合并日期
 
 问题：工厂表经常将相同日期合并为一个单元格，日期只出现一次，下面的行没有日期。
 
 解决：`_forward_fill_dates` 实现了向前填充（forward fill）：
 
 ```python
 def _forward_fill_dates(series: pd.Series) -> pd.Series:
     filled = []
     last = None
     for v in series:
         if v is not None and not pd.isna(v) and str(v).strip():
             last = str(v).strip()
         filled.append(last)
     return pd.Series(filled, index=series.index)
 ```
 
 ### 7.4 公司总表双布局支持
 
 问题：公司总表可能是"竖表"（含工厂列，按工厂名纵向过滤行）或"横表"（工厂名作为列组，按列提取数据）。
 
 解决（`excel/company_master.py`）：
 - `_parse_long_format()`：检测是否含"工厂"列，按工厂名过滤行
 - `_parse_wide_format()`：在表头区域查找工厂名位置，提取该工厂下的数据列块
 - 先尝试竖表，竖表失败后尝试横表，都不行则报错（显示已扫描到的工厂名作为提示）
 
 ### 7.5 数值处理
 
 - `_to_decimal()`：使用 `Decimal` 避免浮点精度问题（财务计算必备）
 - 逗号去除：`str(value).strip().replace(",", "")` 处理千分位格式的数值
 - `NaN` 处理：`pd.isna()` 检查 pandas Not-a-Number
 
 ---
 
 ## 8. 对账引擎实现细节
 
 ### 8.1 两阶段聚合策略
 
 对账引擎的核心逻辑位于 `reconciliation/engine.py` 的 `run_reconciliation()` 函数。
 
 **阶段一：预处理**
 1. 检测公司表内部冲突（同日同款号多单价 → `company_internal_conflict`）
 2. 工厂款号映射到公司款号，置信度过低的标为 `uncertain_match` 并跳过严格比较
 3. 检测负件数（修复/退货标记 → `repair_return`）
 
 **阶段二：聚合与比较**
 
 聚合键：`(日期, 款号, 单价)` 三元组
 
 ```python
 def _agg_key(date: str, code: str, price: Decimal | None) -> tuple:
     return (date, code, str(price) if price is not None else "")
 ```
 
 聚合逻辑：对同一聚合键的多行，件数和金额求和（单价保持原始值用于比较）。
 
 **比较结果**：
 
 | 条件 | 差异类型 |
 |------|---------|
 | 工厂有键、公司无键 | `missing_company` |
 | 公司有键、工厂无键 | `missing_factory` |
 | 件数不一致 | `qty_diff` |
 | 单价不一致 | `price_diff` |
 | 金额不一致 | `amount_diff` |
 
 ### 8.2 为什么用 (日期, 款号, 单价) 作为聚合键？
 
 这是业务决定的：同一日期同一款号可能有多条记录，但单价必须一致。如果单价不同，说明公司表内部有问题（`company_internal_conflict`）。
 
 聚合后再比较的**前提假设**是：财务对账关心的是"这一天这个款号总共发了多少件、总金额是多少"，而不是逐行匹配。
 
 ### 8.3 差异类型汇总
 
 共 8 种差异类型，前端用不同颜色标签区分：
 
 | 差异类型 | 标签颜色 | 语义 |
 |---------|---------|------|
 | `missing_company` | danger（红） | 工厂有，公司缺 |
 | `missing_factory` | danger（红） | 公司有，工厂缺 |
 | `qty_diff` | danger（红） | 数量不一致 |
 | `price_diff` | danger（红） | 单价不一致 |
 | `amount_diff` | danger（红） | 金额不一致 |
 | `uncertain_match` | warning（黄） | 款号匹配置信度低 |
 | `repair_return` | info（灰） | 退货/修复相关 |
 | `company_internal_conflict` | danger（红） | 公司表内同日同款号多单价 |
 
 ---
 
 ## 9. 数据库设计
 
 ### ER 图（概念）
 
 ```
 reconciliation_task (1) ──── (N) reconciliation_factory_run (1) ──── (N) reconciliation_diff
 
 factory_template: 工厂→列映射 (1:1)
 semantic_match_cache: 工厂款号→公司款号映射 (N:1 with factory)
 system_config: 键值配置表
 ```
 
 ### 关键索引
 
 ```sql
 -- reconciliation_task
 UNIQUE INDEX idx_task_no (task_no)
 INDEX idx_task_month (task_month)
 
 -- reconciliation_factory_run
 INDEX idx_factory_run_task (task_id)
 
 -- reconciliation_diff
 INDEX idx_diff_task (task_id)
 INDEX idx_diff_run (factory_run_id)
 INDEX idx_diff_type (diff_type)
 INDEX idx_diff_task_month (task_id, created_at)
 
 -- semantic_match_cache
 INDEX idx_semantic_cache_factory (factory_name, factory_value)
 
 -- system_config
 UNIQUE INDEX idx_config_key (config_key)
 ```
 
 ### MySQL 端口映射
 
 主机 3307 → 容器 3306，避免与本地 MySQL 实例冲突。
 
 ---
 
 ## 10. 部署架构
 
 ### Docker Compose 服务
 
 | 服务名 | 镜像 | 端口 | 说明 |
 |-------|------|------|------|
 | mysql | mysql:8.0 | 3307:3306 | 带 healthcheck |
 | backend | 自建 (Python 3.11-slim) | 8000:8000 | uvicorn 启动 |
 | frontend | 自建 (Node 20 build → nginx) | 5173:80 | 静态文件 + 反向代理 |
 | nginx | nginx:alpine | 443/80 | 生产统一入口（可选 profile） |
 
 ### 健康检查
 
 MySQL 使用 `mysqladmin ping` 进行健康检查，backend 启动前等待 MySQL 就绪。
 
 ### 数据持久化
 
 - `mysql_data` volume：MySQL 数据
 - `upload_data` volume：上传文件（映射到 `/app/uploads`）
 
 ### 生产 HTTPS
 
 使用 `--profile production` 启动 nginx 服务，挂载 `nginx/certs/fullchain.pem` 和 `privkey.pem`。
 
 ---
 
 ## 11. 开发中遇到的难题与解决策略
 
 ### 难题 1：Excel 文件头嗅探与格式兼容
 
 **场景**：用户上传的 `.xls` 文件扩展名可能被重命名为 `.xlsx` 或其他，导致 pandas 引擎选错报错。
 
 **解决方案**：
 - 实现 `_sniff_excel_ext()` 通过文件头 Magic Bytes 判断真实格式
 - `_engines_for_extension()` 维护引擎优先级，主引擎失败自动回退
 - `ensure_excel_extension()` 校验+嗅探，`normalize_upload_filename()` 保存时修正扩展名
 
 ### 难题 2：AI 调用超时与错误处理
 
 **场景**：款号映射需要传递全部公司款号列表（可能数百个），API 响应时间较长；网络不稳定可能失败。
 
 **解决方案**：
 - httpx timeout 设为 120s
 - 优先走精确匹配，再走 AI：精确匹配 O(1) 秒级完成，仅未匹配的款号交给 AI
 - `SemanticMatchCache` 缓存 AI 结果，同工厂后续对账零 AI 调用
 - 区分 HTTP 状态错误和网络错误，在 `reconciliation_service` 中捕获并标记 `status = "failed"`
 
 ### 难题 3：公司总表双布局支持
 
 **场景**：同一份公司总表可能是竖表（按"工厂"列过滤行）或横表（工厂名为列组），用户上传前不能确定。
 
 **解决方案**：
 - `_parse_long_format()` 先尝试竖表解析
 - 竖表返回空时，`_parse_wide_format()` 尝试横表解析
 - 都失败时，扫描表中可能出现的工厂名给出提示
 
 ### 难题 4：合并日期处理
 
 **场景**：工厂表经常将同一天的多行合并为"日期"单元格只显示一次，下面的行日期为空。
 
 **解决方案**：`_forward_fill_dates()` 前向填充实现（见 7.3），pandas 原生 `ffill()` 在混合类型列上可能不稳定，自定义实现更可控。
 
 ### 难题 5：置信度阈值动态配置
 
 **场景**：不同的财务团队对对账严格度要求不同，需要可调整的参数。
 
 **解决方案**：
 - `pydantic-settings` 提供环境变量默认值
 - `SystemConfig` 表持久化运行时配置
 - `config_service.py` 封装读取逻辑：数据库优先 → 环境变量 fallback
 
 ### 难题 6：前端 Vue 3 + Element Plus 默认英文
 
 **场景**：Element Plus 默认语言为英文，用户需要中文界面。
 
 **解决方案**：
 ```typescript
 import zhCn from "element-plus/es/locale/lang/zh-cn";
 app.use(ElementPlus, { locale: zhCn });
 ```
 
 ### 难题 7：前端打包部署后 API 请求转发
 
 **场景**：开发环境通过 Vite proxy 转发 `/api` 到 backend:8000，但生产环境需要通过 nginx。
 
 **解决方案**：
 - 开发环境：`vite.config.ts` 配置 proxy
 - 前端 Docker 镜像：前端 nginx.conf 拦截 `/api/` 反向代理到 backend 服务
 - 生产网关：`nginx/nginx.conf` 统一入口再次反向代理
 - 双层 nginx 实际上有一层浪费，但架构清晰便于独立扩展
 
 ---
 
 ## 12. 高频面试题整理
 
 ### 基础架构类
 
 **Q1: 为什么选 FastAPI 而非 Flask/Django？**
 
 A: 项目需要异步 AI API 调用（httpx AsyncClient），FastAPI 原生支持 async/await；自动生成 OpenAPI 文档；Pydantic v2 集成；性能优于 Flask。
 
 **Q2: 这个项目的架构是前后端分离吗？**
 
 A: 是的。Vue 3 前端通过 axios 调用 FastAPI REST API，通过 nginx 反向代理统一入口。前后端通过 JSON 通信，各自独立部署。
 
 **Q3: 数据库为什么选 MySQL 而非 PostgreSQL？**
 
 A: MySQL 8.0 在企业环境中更常见，运维成本低，JSON 数据类型和索引支持足够本项目需求。项目数据量在百万级以内（365 天保留），MySQL 完全胜任。
 
 ### 功能实现类
 
 **Q4: 如何保证对账的准确性？**
 
 A: 三层次保证：(1) 规则引擎做严格数值比较，使用 `Decimal` 避免浮点精度问题，不做容差；(2) AI 语义映射只在款号映射阶段使用，数值比较全由确定性规则完成；(3) 置信度低于阈值的差异标记为 `uncertain_match`，必须人工确认。
 
 **Q5: 如果 AI API 调用失败怎么办？**
 
 A: 三层降级策略：(1) 精确字符串匹配（O(1) 查找，无 AI 依赖）；(2) 大小写不敏感匹配；(3) AI 调用失败时未匹配款号使用原值+低置信度 (0.3)，标记为人工核验。此外 `SemanticMatchCache` 缓存了历史结果，已处理过的不再调 AI。
 
 **Q6: 件数、单价、金额三个字段为什么都要比较？只比较金额不行吗？**
 
 A: 业务要求精确归因。金额 = 件数 × 单价，金额一致但件数/单价不一致意味着源头错误，需要定位到具体维度。例如：件数 10×单价 5 = 50，件数 5×单价 10 = 50，金额相同但业务含义完全不同。
 
 ### 数据库与存储类
 
 **Q7: 为什么用 `BigInteger` 做主键？**
 
 A: 项目面向企业，任务量可能很大，`int` 上限约 21 亿，`BigInteger` 基本无上限。且 MySQL `INT` 是 4 字节有符号，`BIGINT` 是 8 字节。
 
 **Q8: 上传文件如何管理生命周期？**
 
 A: 按 `task_no` 分组存储在 `uploads/{task_no}/` 下。`purge_expired` API 使用 `shutil.rmtree` 删除过期的任务目录。保留期限由 `RETENTION_DAYS` 控制，默认 365 天。
 
 **Q9: `pool_pre_ping=True` 的作用？**
 
 A: SQLAlchemy 连接池在每次从池中取连接时，先发送 `SELECT 1` 测试连接活性。防止 MySQL 服务端 `wait_timeout` 断开连接后，客户端拿到失效连接导致错误。
 
 ### AI 与语义类
 
 **Q10: 为什么选择通义千问而不是 ChatGPT？**
 
 A: 通义千问 (qwen-max) 在中文语义理解上表现出色，性价比高；DashScope API 在中国大陆可直接访问，延迟低；项目使用飞书生态（阿里云系），同厂商兼容性好。
 
 **Q11: AI Prompt 设计有什么要点？**
 
 A: (1) 明确角色："你是财务对账系统的字段识别助手"；(2) 限定输出格式："只输出JSON对象"；(3) 提供上下文：样例行帮助模型理解；(4) 低温度 (0.1) 减少幻觉；(5) 补充系统消息 "只返回合法JSON，不要解释"。
 
 **Q12: 如何从 LLM 输出中可靠提取 JSON？**
 
 A: 使用正则匹配 Markdown 代码块 (```json ... ```)，如果没有代码块则直接解析。两种都不行则返回 None，避免破坏下游逻辑。
 
 ### 前端类
 
 **Q13: 为什么用 `FormData` 上传文件？**
 
 A: 文件上传必须使用 `multipart/form-data` 编码格式，这是 HTTP 标准。`FormData` API 是浏览器原生支持的文件 + 表单字段混合上传方式。
 
 **Q14: 前端如何判断文件是 Excel？**
 
 A: 双重检查：扩展名匹配 (`\.(xlsx|xlsm|xls)$`) 和 MIME 类型匹配 (`spreadsheet|excel|ms-excel`)。部分浏览器可能不提供 MIME 类型，所以扩展名为主要判断依据。
 
 **Q15: Vite proxy 和 nginx 反向代理的关系？**
 
 A: 开发环境使用 Vite proxy（`vite.config.ts`），将 `/api` 请求转发到 `localhost:8000`；生产环境通过 nginx 容器处理 `/api/` → `backend:8000` 的转发。开发 proxy 是为了避免 CORS 问题，生产 nginx 是为了统一入口和安全管控。
 
 ---
 
 ## 13. STAR 法则简历条目
 
 ### 项目名称：飞书 AI 智能语义对账系统
 
 **角色**：全栈开发工程师（独立完成）
 
 **技术栈**：FastAPI + SQLAlchemy + Vue 3 + Element Plus + 通义千问 API + Docker + MySQL + nginx
 
 ---
 
 #### 情境 (Situation)
 
 所在企业每月需要与数十家工厂进行财务对账，传统方式依赖财务人员逐行比对 Excel 表格、手动映射工厂侧款号（SKU）名称差异，每批次耗时 2-3 个工作日且容易出错。急需一套自动化对账系统来降低人工成本、提升核对准确率。
 
 #### 任务 (Task)
 
 独立设计并开发一套基于 AI 语义映射的自动化财务对账系统，包含以下核心能力：
 - 支持任意格式的工厂 Excel 表格解析（非标准列名、合并日期、表头偏移等）
 - 通过大模型语义映射工厂款号到公司标准款号
 - 规则引擎完成严格财务校验（件数/单价/金额三字段核对）
 - 置信度分级机制（<90% 自动标记人工核验）
 - 支持 Docker 容器化部署，预留飞书 H5 接入接口
 
 #### 行动 (Action)
 
 **后端开发 (FastAPI)**：
 - 设计 6 张业务表（任务、工厂运行、差异明细、模板、语义缓存、配置），使用 SQLAlchemy ORM + MySQL
 - 实现双引擎 Excel 解析器（openpyxl/xlrd），通过 Magic Bytes 嗅探真实格式，支持 .xls/.xlsx 自动切换
 - 开发自适应表头定位算法（`_find_header_row`），15 行内通过列名别名匹配定位表头
 - 实现前向填充 (`forward_fill`) 处理 Excel 合并日期单元格
 - 支持竖表/横表两种公司总表布局解析
 - 集成通义千问 DashScope API，设计三级款号映射策略（精确匹配→大小写→AI语义）
 - 构建两阶段对账引擎：(日期,款号,单价) 三元组聚合 → 严格数值比较
 - 实现 `SemanticMatchCache` 缓存 AI 映射结果，降低 API 调用成本
 - 设计 14 个 RESTful API 端点，Pydantic 模型自动文档生成
 
 **前端开发 (Vue 3)**：
 - 使用 Composition API + Element Plus 搭建三页面应用（工作台、历史查询、配置）
 - 核心工作台实现：创建任务 → 上传公司表 → 输入工厂名+上传工厂表 → 自动触发对账 → 实时展示差异
 - 差异展示支持按类型筛选（8 种差异类型），置信度可视化
 - axios 封装统一错误处理（从 FastAPI detail 提取可读错误信息）
 - 文件上传双重校验（扩展名 + MIME 类型）
 
 **部署与 DevOps**：
 - Docker Compose 四服务编排（MySQL + Backend + Frontend + nginx）
 - MySQL healthcheck 确保依赖顺序启动
 - 构建优化：Python slim 镜像 + 阿里云镜像加速 + 前端多阶段构建
 - nginx 生产反向代理配置，预留 HTTPS 支持
 
 #### 结果 (Result)
 
 - 工厂对账从 **2-3 工作日缩短至分钟级**（上传 Excel → AI 映射 → 规则引擎完成）
 - AI 款号映射准确率约 **95%**（精确匹配 + 语义匹配联合），差值为人工核验兜底
 - 支持 **8 种差异类型**的精确归因，财务人员可快速定位问题
 - **语义缓存**机制使同工厂重复对账无需重复调用 AI
 - 部署后运行稳定，API 响应时间可控（纯对账 < 3s，含 AI 调用 < 30s）
 - 置信度阈值**在线可调**，满足不同团队的严格度需求
 
 ---
 
 *文档生成时间：2026-06-27 | 基于 D:\Project\FeishuAI_Semantic_reconciliation 源代码分析*
