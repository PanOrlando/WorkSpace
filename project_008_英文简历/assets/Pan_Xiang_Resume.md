# Pan Xiang

**AI Agent Application Development Engineer**

+86 159-8977-7316 | panorlando@126.com

---

## Education

**Zhuhai College of Science and Technology** — *B.E. in Software Engineering*
Sep 2026 – Jun 2026 | School of Computer Science | GPA: 3.35/4.0 | Top 10%
- Relevant Coursework: Java Web Development, Python Data Analysis, Computer Organization, Data Structures & Algorithms
- Awards: Second-Class Academic Scholarship (3 consecutive years), Merit Scholarship, Outstanding Graduate
- Student Representative, 4th Student Congress, Zhuhai College of Science and Technology

**Zhuhai College of Science and Technology** — *Minor in Economics*
Apr 2024 – Jun 2026 | School of Business (Accounting)
- Relevant Coursework: Principles of Accounting, Financial Management, Economic Law

---

## Internship Experience

**Guangzhou Mengma Fashion Co., Ltd.** — *AI Agent Development Engineer*
Feb 2026 – Jun 2026

### Feishu AI-Powered Smart Semantic Reconciliation System (Mar 2026 – Jun 2026)
Enterprise-grade financial reconciliation platform using the company's standard spreadsheet as a single source of truth, leveraging AI (Tongyi Qianwen) to semantically map factory-side style/SKU discrepancies, with a rule engine for strict financial validation (quantity / unit price / total amount) and automatic manual-review flagging when confidence falls below threshold.

**Tech Stack:** FastAPI + SQLAlchemy + MySQL + Vue 3 + Element Plus + qwen-max + Docker Compose + nginx

- **AI Semantic Mapping Optimization:** Designed a three-tier SKU matching strategy (exact match → case-insensitive match → AI semantic match), set Tongyi Qianwen temperature to 0.1 for improved determinism, and built a `SemanticMatchCache` table to cache AI results, eliminating redundant API calls for repeated reconciliation with the same factory.
- **Prompt Engineering:** Implemented a four-layer reliability framework — role setting, output format constraints, contextual example rows, and original text validation — ensuring AI output consistency.
- **Complex Excel Parsing:** Built a dual-engine parser (openpyxl / xlrd) with magic-byte auto-detection for .xls/.xlsx fallback; developed an adaptive header-location algorithm with forward-fill for merged date cells, supporting both vertical and horizontal factory spreadsheet layouts, covering over 90% of real-world factory table formats.
- **Results:** Factory reconciliation reduced from 2–3 business days to minutes; AI SKU mapping accuracy approx. 95%; confidence threshold adjustable online; zero data loss incidents since deployment.

### AI-Powered Business Process Automation Agent — CostCapturePush (Feb 2026 – Apr 2026)
Designed an AI-driven business process automation system to address the problem of pricing information scattered across instant messaging tools, requiring manual effort to aggregate quotes, calculate selling prices, and sync data to ERP.

- Led AI parsing pipeline design, API development, and enterprise system integration.
- Integrated with Feishu Open Platform to monitor business messages and leveraged LLMs to parse natural-language pricing information, automatically extracting key fields (style/SKU, color, price, etc.).
- Designed prompt constraints to convert unstructured chat text into structured JSON data.
- Integrated Jushuitan ERP API for automated quote synchronization.
- Built a local SQLite audit log for message deduplication, anomaly tracing, and data recovery.
- **Results:** End-to-end quote processing latency < 3 seconds; overall parsing accuracy > 99%; zero silent data loss incidents; AI anomalies detectable and resolvable within 1 hour.

---

## Project Experience

### ZhiSaoTong Intelligent Customer Service Agent System (Jan 2026 – Feb 2026)
Designed and developed an LLM-powered intelligent customer service agent application enabling enterprise knowledge base retrieval, multi-turn dialogue, and automated Q&A capabilities.

**Core Contribution:** AI application architecture design and core functionality development, including RAG pipeline setup, agent task flow design, LLM call optimization, and production-level deployment.

- Built a RAG pipeline using LangChain + Chroma + Embedding models for document parsing, text chunking, vector storage, similarity search, and LLM answer generation.
- Designed an agent task execution flow with intelligent decision-making mechanisms for user intent understanding, tool invocation, knowledge retrieval, and multi-turn context management.
- Optimized prompt templates with role setting, context constraints, and output format restrictions to address LLM output instability.
- Established a model invocation logging system to track user requests, retrieval results, and agent execution processes, enabling issue diagnosis and performance analysis.
- **Results:** Delivered a functional enterprise knowledge base Q&A agent prototype with multi-turn dialogue and knowledge-augmented Q&A capabilities; completed the end-to-end AI application pipeline from data processing and vector retrieval through LLM inference to frontend interaction.

---

## Leadership and Extracurricular

**Student Association Federation — Department Head** | Zhuhai College of Science and Technology (Sep 2023 – Jun 2024)
- Managed evaluation, awards, and budget reimbursement for all 65 campus clubs; streamlined material review processes, improving efficiency by 30%.
- Led university-wide large-scale club events, coordinating requirements communication and resource allocation with club leaders, strengthening cross-team collaboration and requirement decomposition skills.
- Organized and audited all paper/digital materials and annual review submissions, cultivating rigorous document management and attention to detail.

**Computer Science Student Dormitory Self-Management Committee — Department Head** | Zhuhai College of Science and Technology (Sep 2023 – Jun 2024)
- Conducted student needs research, led revisions to dormitory management policies and disciplinary rules to improve policy adaptability, developing needs research and planning skills.
- Coordinated with 15 college-level branches across the university to set annual work plans and task decomposition, strengthening cross-organizational collaboration and project planning.
- Managed holiday dormitory access reporting, tracking whereabouts of all students to ensure data accuracy and completeness.

---

## Skills and Certifications

**Certifications:**
- National College Computer Ability Challenge (Java Group) — South China First Prize
- CET-4: 452

**Technical Skills:**
- **Core Knowledge:** Computer Networks, Data Structures, Database Systems, Operating Systems, Artificial Intelligence
- **Programming:** Python; proficient in using Cursor, Codex, and ChatGPT for efficient code development and debugging
- **Machine Learning:** Understanding of OpenCV, SVM, KNN, Decision Tree fundamentals and applicable scenarios
- **Product Design:** Requirements analysis, user research, competitive analysis, PRD writing; able to translate business needs from user scenarios into functional design; led product solution and business plan delivery in multiple campus projects
- **Data Analysis:** Proficient in Python (NumPy, Pandas) and Excel for data cleaning, statistical analysis, and visualization
- **Project Management:** Experience with team development and independent client-facing project delivery; skilled in work breakdown, progress tracking, and documentation
- **Toolchain:** Axure RP (prototyping), ProcessOn (flowcharts), XMind (mind mapping), Notion (knowledge management), Git (version control basics), Excel / PPT (analysis and presentations)

**Software:** Microsoft Office Suite, particularly Excel and PowerPoint

---

