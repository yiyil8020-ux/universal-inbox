# 万能收件箱

一个极简的个人效率工具，用于快速收集和管理碎片信息。

## 功能特点

- ✨ **快速输入**：支持文本输入、语音输入、粘贴图片（自动OCR识别）
- 🤖 **AI自动分类**：自动将内容分类为"待办"、"想法"或"资料"
- ⏰ **提醒功能**：支持设置提醒，浏览器通知 + 企业微信推送
- 🔒 **本地存储**：所有数据存储在浏览器本地，无需登录，保护隐私
- 🔍 **搜索筛选**：支持按类型、关键词搜索记录
- 🌙 **深色模式**：护眼的深色界面设计

## 快速开始

### 1. 下载项目

```bash
git clone https://github.com/your-username/universal-inbox.git
```

或者直接下载 ZIP 文件并解压。

### 2. 打开应用

直接在浏览器中打开 `index.html` 文件即可使用。

推荐使用 Chrome 或 Edge 浏览器以获得最佳体验。

### 3. 配置 API（可选）

点击右下角的设置按钮 ⚙️，可以配置以下 API：

#### 百度 OCR（图片文字识别）

1. 访问 [百度智能云](https://cloud.baidu.com/)
2. 注册账号并创建文字识别应用
3. 获取 API Key 和 Secret Key
4. 在设置中填入对应的 Key

#### 大模型 API（AI 自动分类）

1. 获取大模型 API 服务（如智谱 GLM、OpenAI 等）
2. 在设置中填入：
   - API 端点（如 `https://api.openai.com/v1/chat/completions`）
   - API Key
   - 模型名称（如 `glm-4`、`gpt-4`）

**支持的 API 格式**：OpenAI 兼容格式

#### 企业微信机器人（消息推送）

1. 在企业微信群中添加机器人
2. 获取 Webhook URL
3. 在设置中填入 Webhook URL

## 使用方法

### 添加内容

1. 在顶部输入框输入文字
2. 点击"保存"按钮或按 Enter 键
3. 系统会自动分类并保存

### 语音输入

1. 点击麦克风按钮 🎤
2. 允许浏览器使用麦克风
3. 说出要记录的内容
4. 再次点击按钮停止录音

### 图片识别

1. 点击图片按钮 🖼️ 或直接粘贴图片
2. 系统自动识别图片中的文字
3. 识别结果会填入输入框

### 设置提醒

1. 点击提醒按钮 🔔
2. 选择提醒时间
3. 保存记录
4. 到时间后会收到浏览器通知和/或企业微信消息

### 筛选和搜索

- 点击标签页（全部/待办/想法/资料）筛选类型
- 在搜索框输入关键词搜索内容

### 删除记录

- 在手机上：左滑记录显示删除按钮
- 在电脑上：右键记录选择删除

## 项目结构

```
universal-inbox/
├── index.html          # 主页面
├── css/
│   └── style.css       # 样式文件
├── js/
│   ├── app.js          # 主应用逻辑
│   ├── config.js       # 配置管理
│   ├── db.js           # IndexedDB 存储
│   ├── ai.js           # AI 分类
│   ├── ocr.js          # OCR 识别
│   ├── speech.js       # 语音输入
│   └── notify.js       # 通知提醒
├── README.md           # 项目说明
└── USER_GUIDE.md       # 使用手册
```

## 技术栈

- **前端**：原生 HTML/CSS/JavaScript（无框架依赖）
- **存储**：浏览器 IndexedDB
- **语音识别**：Web Speech API
- **OCR**：百度 OCR API
- **AI 分类**：OpenAI 兼容格式的大模型 API
- **通知**：浏览器 Notification API + 企业微信 Webhook

## 浏览器兼容性

| 浏览器 | 支持情况 |
|--------|----------|
| Chrome 60+ | ✅ 完全支持 |
| Edge 79+ | ✅ 完全支持 |
| Firefox 55+ | ✅ 基本支持（语音识别有限制） |
| Safari 14+ | ✅ 基本支持（语音识别有限制） |

## 常见问题

### Q: 语音识别不工作？

A: 请确保：
1. 使用支持 Web Speech API 的浏览器（推荐 Chrome）
2. 已允许浏览器使用麦克风
3. 网络连接正常（语音识别需要网络）

### Q: OCR 识别不准确？

A: 请确保：
1. 图片清晰，文字对比度高
2. 图片方向正确
3. 已正确配置百度 OCR API

### Q: 如何备份数据？

A: 目前数据存储在浏览器本地存储中。如需备份，可以：
1. 打开浏览器开发者工具（F12）
2. 进入 Application -> IndexedDB
3. 导出数据

## 开发说明

### 本地开发

由于使用了 ES6 模块和现代 API，建议使用本地服务器运行：

```bash
# 使用 Python
python -m http.server 8000

# 使用 Node.js
npx serve .

# 使用 VS Code Live Server 插件
```

然后访问 `http://localhost:8000`

### 自定义修改

- **修改样式**：编辑 `css/style.css`
- **修改分类规则**：编辑 `js/ai.js` 中的 `classifyByRules` 方法
- **修改默认配置**：编辑 `js/config.js` 中的 `defaults` 对象

## 许可证

MIT License

## 反馈与建议

如有问题或建议，欢迎提交 Issue 或 Pull Request。
