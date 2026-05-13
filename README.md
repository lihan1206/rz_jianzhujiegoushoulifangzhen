# 建筑结构受力仿真分析软件

一套支持登录、项目管理、结构建模、荷载输入、受力分析和结果导出的建筑结构受力分析工具。

## 技术栈

- 前端：React 19 + TypeScript + Vite + Ant Design + D3.js
- 后端：FastAPI + SQLAlchemy + Pydantic
- 数据库：SQLite
- 部署：Docker Compose

## 启动方式

1. 确保 Docker Desktop 已启动。
2. 在项目根目录执行：

```bash
docker compose up --build
```

3. 访问以下地址：

- 前端：http://localhost:3000
- 后端文档：http://localhost:8000/docs
- 健康检查：http://localhost:8000/api/health

## 登录账号

- 用户名：admin
- 密码：123456

## 功能说明

- 登录后进入左侧导航工作台
- 左侧导航支持切换项目概览、项目管理、结构建模、荷载输入、受力分析、结果展示
- 项目数据、用户数据和登录会话均保存在 SQLite 中
- 支持创建、选择、删除项目
- 支持导出结果图片

## 说明

- 首次启动时会自动写入示例项目和默认管理员账号
- 所有接口均为真实后端调用，不使用 Mock 数据
