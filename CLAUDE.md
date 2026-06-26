# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

万能收件箱是一个极简的个人效率工具，用于快速收集和管理碎片信息。采用纯原生HTML/CSS/JavaScript实现，无框架依赖，所有数据存储在浏览器本地。

## 核心架构

### 技术栈
- **前端**：原生HTML/CSS/JavaScript（ES6+）
- **存储**：浏览器IndexedDB
- **API集成**：百度OCR、OpenAI兼容格式的LLM API、企业微信Webhook
- **浏览器API**：Web Speech API、Notification API

### 模块结构
```
js/
├── app.js      # 主应用逻辑（1034行）- UI交互、事件处理、状态管理
├── db.js       # IndexedDB封装（303行）- 数据CRUD、搜索、防抖
├── ai.js       # AI分类模块（149行）- LLM API调用、规则分类备用
├── ocr.js      # OCR识别模块（150行）- 百度OCR API集成
├── notify.js   # 通知模块（206行）- 浏览器通知、企业微信推送
├── speech.js   # 语音输入（130行）- Web Speech API封装
└── config.js   # 配置管理（104行）- localStorage存储
```

### 数据流
1. 用户输入（文本/语音/图片） → `app.js` 处理
2. 图片 → `ocr.js` 识别文字 → 填入输入框
3. 内容 → `ai.js` 自动分类 → `db.js` 存储
4. 提醒设置 → `notify.js` 定时检查 → 浏览器通知/企业微信推送

## 开发命令

### 本地运行
```bash
# 在项目根目录下启动HTTP服务器（必需，因为使用了ES6模块）
cd universal-inbox
python3 -m http.server 8080

# 或使用Node.js
npx serve .
```
然后访问 `http://localhost:8080`

### 测试
- 无自动化测试框架，需手动在浏览器中测试
- 使用浏览器开发者工具（F12）查看日志和调试

## 关键实现细节

### 搜索优化
- `db.js` 中的 `search()` 方法使用防抖机制（300ms延迟）
- 搜索在内存中执行，先获取所有数据再过滤

### AI分类
- 优先使用配置的LLM API（OpenAI兼容格式）
- 未配置时回退到关键词规则分类（`ai.js` 的 `classifyByRules` 方法）
- 规则包含：待办关键词、想法关键词、资料关键词

### 数据存储
- 使用IndexedDB存储所有记录
- 数据结构：`{id, content, type, createdAt, remindAt, isReminded, images}`
- 类型枚举：`todo`（待办）、`idea`（想法）、`data`（资料）

### 配置管理
- 所有API密钥存储在 `localStorage` 中
- 配置项：`ocrApiKey`、`ocrSecretKey`、`llmEndpoint`、`llmApiKey`、`llmModel`、`wechatWebhook`、`enableNotification`

### 批量操作
- 编辑模式：点击搜索框右侧的编辑按钮
- 支持全选、批量删除
- 删除操作有动画反馈（300ms）

### 草稿保护
- 输入内容自动保存到 `localStorage`（键：`inbox_draft`）
- 24小时内有效，刷新页面自动恢复
- 提交成功后自动清除草稿

## 修改指南

### 添加新的输入方式
1. 在 `app.js` 的 `bindEvents()` 中添加事件监听
2. 创建对应的处理方法
3. 更新 `index.html` 中的UI

### 修改AI分类规则
- 编辑 `js/ai.js` 中的 `classifyByRules` 方法
- 修改对应的关键词数组

### 添加新的通知渠道
1. 在 `js/notify.js` 中添加发送方法
2. 在 `sendReminder()` 中调用新方法
3. 在设置页面添加配置项

### 修改样式
- 主要样式：`css/style.css`
- 动画样式：在 `app.js` 底部的动态 `<style>` 标签中
- 深色模式变量：CSS变量（`--bg-primary`、`--accent`等）

## 浏览器兼容性

- Chrome 60+：完全支持
- Edge 79+：完全支持
- Firefox 55+：基本支持（语音识别有限制）
- Safari 14+：基本支持（语音识别有限制）

## 常见问题排查

### 语音识别不工作
- 检查浏览器是否支持Web Speech API
- 确认已允许麦克风权限
- 网络连接是否正常（语音识别需要网络）

### OCR识别失败
- 检查百度OCR API配置是否正确
- 确认API Key和Secret Key有效
- 查看控制台错误信息

### 数据丢失
- 数据存储在浏览器本地，清除浏览器数据会丢失
- 建议定期使用"导出数据"功能备份
- 不同浏览器之间的数据不互通
