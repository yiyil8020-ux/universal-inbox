/**
 * 主应用模块
 * 负责初始化应用、事件绑定和UI交互
 */

const App = {
    // 当前筛选类型
    currentType: 'all',

    // 当前搜索关键词
    searchKeyword: '',

    // 当前编辑的记录ID
    editingItemId: null,

    // 批量操作相关
    isEditMode: false,
    selectedItems: new Set(),

    /**
     * 初始化应用
     */
    async init() {
        // 初始化数据库
        await DB.init();

        // 初始化语音识别
        Speech.init();

        // 初始化通知模块
        Notify.init();

        // 绑定事件
        this.bindEvents();

        // 恢复草稿
        this.loadDraft();

        // 渲染列表
        await this.renderItems();

        console.log('万能收件箱初始化完成');
    },

    /**
     * 保存草稿到localStorage
     */
    saveDraft() {
        const content = document.getElementById('mainInput').value;
        if (content.trim()) {
            localStorage.setItem('inbox_draft', content);
            localStorage.setItem('inbox_draft_time', Date.now().toString());
        } else {
            localStorage.removeItem('inbox_draft');
            localStorage.removeItem('inbox_draft_time');
        }
    },

    /**
     * 从localStorage恢复草稿
     */
    loadDraft() {
        const draft = localStorage.getItem('inbox_draft');
        const draftTime = localStorage.getItem('inbox_draft_time');

        if (draft) {
            // 检查草稿是否在24小时内
            const hoursDiff = (Date.now() - parseInt(draftTime || '0')) / (1000 * 60 * 60);
            if (hoursDiff < 24) {
                document.getElementById('mainInput').value = draft;
                this.showToast('已恢复草稿', 'success');
            } else {
                // 超过24小时，清除草稿
                localStorage.removeItem('inbox_draft');
                localStorage.removeItem('inbox_draft_time');
            }
        }
    },

    /**
     * 清除草稿
     */
    clearDraft() {
        localStorage.removeItem('inbox_draft');
        localStorage.removeItem('inbox_draft_time');
    },

    /**
     * 绑定事件监听
     */
    bindEvents() {
        // 提交按钮
        document.getElementById('submitBtn').addEventListener('click', () => this.handleSubmit());

        // 输入框回车提交
        document.getElementById('mainInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.handleSubmit();
            }
        });

        // 输入框变化时自动保存草稿
        document.getElementById('mainInput').addEventListener('input', () => {
            this.saveDraft();
        });

        // 语音按钮
        document.getElementById('voiceBtn').addEventListener('click', () => this.handleVoice());

        // 图片按钮
        document.getElementById('imageBtn').addEventListener('click', () => {
            document.getElementById('imageInput').click();
        });

        // 文件选择
        document.getElementById('imageInput').addEventListener('change', (e) => this.handleImageInput(e));

        // 粘贴事件
        document.getElementById('mainInput').addEventListener('paste', (e) => this.handlePaste(e));

        // 提醒按钮
        document.getElementById('remindBtn').addEventListener('click', () => this.toggleRemindSettings());

        // 清除提醒
        document.getElementById('clearRemind').addEventListener('click', () => this.clearRemindTime());

        // 标签页切换
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', (e) => this.switchTab(e.target.dataset.type));
        });

        // 搜索输入（带防抖）
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.searchKeyword = e.target.value;
            this.debouncedRender();
        });

        // 防抖渲染
        this._renderTimeout = null;
        this.debouncedRender = () => {
            if (this._renderTimeout) {
                clearTimeout(this._renderTimeout);
            }
            this._renderTimeout = setTimeout(() => {
                this.renderItems();
            }, 300);
        };

        // 设置按钮
        document.getElementById('settingsBtn').addEventListener('click', () => this.openSettings());

        // 关闭设置
        document.getElementById('closeSettings').addEventListener('click', () => this.closeSettings());

        // 保存设置
        document.getElementById('saveSettings').addEventListener('click', () => this.saveSettings());

        // 导出数据按钮
        document.getElementById('exportDataBtn').addEventListener('click', () => this.exportData());

        // 导入数据按钮
        document.getElementById('importDataBtn').addEventListener('click', () => {
            document.getElementById('importFileInput').click();
        });

        // 导入文件选择
        document.getElementById('importFileInput').addEventListener('change', (e) => this.importData(e));

        // 点击模态框外部关闭
        document.getElementById('settingsModal').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) {
                this.closeSettings();
            }
        });

        // 列表区域的触摸事件（左滑删除）
        document.getElementById('itemsList').addEventListener('touchstart', (e) => this.handleTouchStart(e));
        document.getElementById('itemsList').addEventListener('touchmove', (e) => this.handleTouchMove(e));
        document.getElementById('itemsList').addEventListener('touchend', (e) => this.handleTouchEnd(e));

        // 列表区域的右键菜单
        document.getElementById('itemsList').addEventListener('contextmenu', (e) => this.handleContextMenu(e));

        // 点击其他地方关闭编辑菜单
        document.addEventListener('click', (e) => this.closeEditMenu(e));

        // 编辑模式按钮
        document.getElementById('editModeBtn').addEventListener('click', () => this.toggleEditMode());

        // 全选复选框
        document.getElementById('selectAll').addEventListener('change', (e) => this.selectAllItems(e.target.checked));

        // 批量删除按钮
        document.getElementById('batchDeleteBtn').addEventListener('click', () => this.batchDelete());

        // 取消批量操作按钮
        document.getElementById('cancelBatchBtn').addEventListener('click', () => this.exitEditMode());
    },

    /**
     * 处理提交
     */
    async handleSubmit() {
        const input = document.getElementById('mainInput');
        const content = input.value.trim();

        if (!content) {
            return;
        }

        try {
            // 显示加载状态
            const submitBtn = document.getElementById('submitBtn');
            submitBtn.textContent = '识别中...';
            submitBtn.disabled = true;

            // AI分类
            const type = await AI.classify(content);

            // 获取提醒时间
            const remindTimeInput = document.getElementById('remindTime');
            const remindAt = remindTimeInput.value ? new Date(remindTimeInput.value).getTime() : null;

            // 保存记录
            await DB.add({
                content: content,
                type: type,
                remindAt: remindAt
            });

            // 清空输入
            input.value = '';
            remindTimeInput.value = '';
            document.getElementById('remindSettings').classList.add('hidden');

            // 清除草稿
            this.clearDraft();

            // 刷新列表
            await this.renderItems();

            // 显示成功提示
            this.showToast('保存成功');
        } catch (error) {
            console.error('提交失败:', error);
            this.showToast('保存失败: ' + error.message, 'error');
        } finally {
            const submitBtn = document.getElementById('submitBtn');
            submitBtn.textContent = '保存';
            submitBtn.disabled = false;
        }
    },

    /**
     * 处理语音输入
     */
    handleVoice() {
        const voiceBtn = document.getElementById('voiceBtn');

        if (!Speech.isSupported()) {
            this.showToast('当前浏览器不支持语音识别', 'error');
            return;
        }

        if (Speech.isRecording) {
            Speech.stop();
            voiceBtn.classList.remove('recording');
            voiceBtn.classList.remove('active');
        } else {
            // 设置回调
            Speech.onResult = (transcript, isFinal) => {
                const input = document.getElementById('mainInput');
                if (isFinal) {
                    input.value += transcript;
                }
            };

            Speech.onStart = () => {
                voiceBtn.classList.add('recording');
                voiceBtn.classList.add('active');
                this.showToast('正在录音...');
            };

            Speech.onEnd = () => {
                voiceBtn.classList.remove('recording');
                voiceBtn.classList.remove('active');
                this.showToast('录音结束');
            };

            Speech.onError = (error) => {
                voiceBtn.classList.remove('recording');
                voiceBtn.classList.remove('active');
                if (error === 'not-allowed') {
                    this.showToast('请允许麦克风权限', 'error');
                } else {
                    this.showToast('语音识别失败: ' + error, 'error');
                }
            };

            Speech.start();
        }
    },

    /**
     * 处理图片输入
     */
    async handleImageInput(event) {
        const file = OCR.getImageFromInput(event.target);
        if (!file) return;

        await this.processImage(file);

        // 清空文件输入
        event.target.value = '';
    },

    /**
     * 处理粘贴事件
     */
    async handlePaste(event) {
        const file = OCR.getImageFromClipboard(event);
        if (!file) return;

        event.preventDefault();
        await this.processImage(file);
    },

    /**
     * 处理图片OCR识别
     * @param {File} file - 图片文件
     */
    async processImage(file) {
        if (!Config.isOcrConfigured()) {
            this.showToast('请先配置百度OCR API', 'error');
            return;
        }

        try {
            this.showToast('正在识别图片文字...');

            const text = await OCR.recognize(file);

            if (text) {
                const input = document.getElementById('mainInput');
                input.value += (input.value ? '\n' : '') + text;
                this.showToast('识别完成');
            } else {
                this.showToast('未识别到文字', 'warning');
            }
        } catch (error) {
            console.error('图片识别失败:', error);
            this.showToast('图片识别失败: ' + error.message, 'error');
        }
    },

    /**
     * 切换提醒设置显示
     */
    toggleRemindSettings() {
        const settings = document.getElementById('remindSettings');
        settings.classList.toggle('hidden');

        if (!settings.classList.contains('hidden')) {
            // 设置默认时间为1小时后
            const defaultTime = new Date(Date.now() + 60 * 60 * 1000);
            const timeStr = defaultTime.toISOString().slice(0, 16);
            document.getElementById('remindTime').value = timeStr;
        }
    },

    /**
     * 清除提醒时间
     */
    clearRemindTime() {
        document.getElementById('remindTime').value = '';
        document.getElementById('remindSettings').classList.add('hidden');
    },

    /**
     * 切换标签页
     * @param {string} type - 标签类型
     */
    switchTab(type) {
        this.currentType = type;

        // 更新标签页样式
        document.querySelectorAll('.tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.type === type);
        });

        // 刷新列表
        this.renderItems();
    },

    /**
     * 渲染列表
     */
    async renderItems() {
        const listContainer = document.getElementById('itemsList');

        try {
            // 获取数据
            let items;
            if (this.searchKeyword) {
                items = await DB.search(this.searchKeyword);
                // 如果有类型筛选，进一步过滤
                if (this.currentType !== 'all') {
                    items = items.filter(item => item.type === this.currentType);
                }
            } else if (this.currentType === 'all') {
                items = await DB.getAll();
            } else {
                items = await DB.getByType(this.currentType);
            }

            // 渲染列表
            if (items.length === 0) {
                const hintText = this.searchKeyword ? '未找到匹配的内容' : '开始记录你的第一条信息吧';
                listContainer.innerHTML = `
                    <div class="empty-state">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 12h-2v-2h2v2zm0-4h-2V6h2v4z"/>
                        </svg>
                        <p>${this.searchKeyword ? '无搜索结果' : '暂无内容'}</p>
                        <p class="empty-hint">${hintText}</p>
                    </div>
                `;
            } else {
                listContainer.innerHTML = items.map(item => this.renderItem(item)).join('');

                // 绑定列表项事件
                this.bindItemEvents();
            }
        } catch (error) {
            console.error('渲染列表失败:', error);
            listContainer.innerHTML = '<div class="empty-state"><p>加载失败</p></div>';
        }
    },

    /**
     * 渲染单个列表项
     * @param {Object} item - 记录对象
     * @returns {string} HTML字符串
     */
    renderItem(item) {
        const date = new Date(item.createdAt);
        const dateStr = date.toLocaleDateString('zh-CN', {
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });

        const typeName = AI.getTypeName(item.type);

        let remindHtml = '';
        if (item.remindAt) {
            const remindDate = new Date(item.remindAt);
            const remindStr = remindDate.toLocaleDateString('zh-CN', {
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            });
            remindHtml = `<div class="item-remind">⏰ ${remindStr}</div>`;
        }

        const editModeClass = this.isEditMode ? ' edit-mode' : '';

        return `
            <div class="item-card${editModeClass}" data-id="${item.id}">
                <div class="item-checkbox-wrapper">
                    <input type="checkbox" class="item-checkbox" data-id="${item.id}"
                        onchange="App.toggleItemSelection('${item.id}', this.checked)"
                        ${this.selectedItems.has(item.id) ? 'checked' : ''}>
                </div>
                <div class="item-content">${this.escapeHtml(item.content)}</div>
                <div class="item-meta">
                    <span class="item-type ${item.type}">${typeName}</span>
                    <span class="item-date">${dateStr}</span>
                </div>
                ${remindHtml}
                <div class="item-actions">
                    <button class="delete-btn" data-id="${item.id}">删除</button>
                </div>
            </div>
        `;
    },

    /**
     * 绑定列表项事件
     */
    bindItemEvents() {
        // 删除按钮
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteItem(btn.dataset.id);
            });
        });
    },

    /**
     * 删除记录
     * @param {string} id - 记录ID
     */
    async deleteItem(id) {
        if (!confirm('确定要删除这条记录吗？')) {
            return;
        }

        try {
            // 添加删除动画
            const card = document.querySelector(`.item-card[data-id="${id}"]`);
            if (card) {
                card.classList.add('deleting');
                // 等待动画完成
                await new Promise(resolve => setTimeout(resolve, 300));
            }

            await DB.delete(id);
            await this.renderItems();
            this.showToast('已删除');
        } catch (error) {
            console.error('删除失败:', error);
            this.showToast('删除失败', 'error');
        }
    },

    /**
     * 处理触摸开始
     */
    handleTouchStart(e) {
        const card = e.target.closest('.item-card');
        if (!card) return;

        card.touchStartX = e.touches[0].clientX;
        card.touchStartY = e.touches[0].clientY;
        card.isSwiping = false;
    },

    /**
     * 处理触摸移动
     */
    handleTouchMove(e) {
        const card = e.target.closest('.item-card');
        if (!card || !card.touchStartX) return;

        const deltaX = e.touches[0].clientX - card.touchStartX;
        const deltaY = e.touches[0].clientY - card.touchStartY;

        // 判断是否为水平滑动
        if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
            card.isSwiping = true;
            e.preventDefault();

            // 限制滑动范围
            const translateX = Math.min(0, Math.max(-80, deltaX));
            card.style.transform = `translateX(${translateX}px)`;
        }
    },

    /**
     * 处理触摸结束
     */
    handleTouchEnd(e) {
        const card = e.target.closest('.item-card');
        if (!card || !card.touchStartX) return;

        const deltaX = e.changedTouches[0].clientX - card.touchStartX;

        if (card.isSwiping) {
            if (deltaX < -50) {
                // 显示删除按钮
                card.classList.add('swiped');
                card.style.transform = 'translateX(-80px)';
            } else {
                // 恢复原位
                card.classList.remove('swiped');
                card.style.transform = 'translateX(0)';
            }
        }

        delete card.touchStartX;
        delete card.touchStartY;
        delete card.isSwiping;
    },

    /**
     * 处理右键菜单
     */
    handleContextMenu(e) {
        const card = e.target.closest('.item-card');
        if (!card) return;

        e.preventDefault();

        const itemId = card.dataset.id;
        this.showEditMenu(e.clientX, e.clientY, itemId);
    },

    /**
     * 显示编辑菜单
     */
    showEditMenu(x, y, itemId) {
        // 关闭已有的菜单
        this.closeEditMenu();

        const menu = document.createElement('div');
        menu.className = 'edit-menu';
        menu.id = 'editMenu';
        menu.innerHTML = `
            <button onclick="App.editReminder('${itemId}')">设置提醒</button>
            <button onclick="App.changeType('${itemId}')">修改分类</button>
            <button onclick="App.deleteItem('${itemId}')">删除</button>
        `;

        // 定位菜单
        menu.style.left = `${x}px`;
        menu.style.top = `${y}px`;

        document.body.appendChild(menu);

        // 调整菜单位置，确保不超出视窗
        const rect = menu.getBoundingClientRect();
        if (rect.right > window.innerWidth) {
            menu.style.left = `${window.innerWidth - rect.width - 10}px`;
        }
        if (rect.bottom > window.innerHeight) {
            menu.style.top = `${window.innerHeight - rect.height - 10}px`;
        }
    },

    /**
     * 关闭编辑菜单
     */
    closeEditMenu(e) {
        const menu = document.getElementById('editMenu');
        if (menu && (!e || !menu.contains(e.target))) {
            menu.remove();
        }
    },

    /**
     * 编辑提醒
     */
    async editReminder(itemId) {
        this.closeEditMenu();

        const item = await DB.get(itemId);
        if (!item) return;

        const remindTime = prompt('请输入提醒时间（格式：YYYY-MM-DD HH:mm）',
            item.remindAt ? new Date(item.remindAt).toISOString().slice(0, 16).replace('T', ' ') : '');

        if (remindTime === null) return;

        if (remindTime === '') {
            await Notify.clearReminder(itemId);
            this.showToast('已清除提醒');
        } else {
            const remindDate = new Date(remindTime.replace(' ', 'T'));
            if (isNaN(remindDate.getTime())) {
                this.showToast('时间格式不正确', 'error');
                return;
            }

            await Notify.setReminder(itemId, remindDate.toISOString());
            this.showToast('提醒已设置');
        }

        await this.renderItems();
    },

    /**
     * 修改分类
     */
    async changeType(itemId) {
        this.closeEditMenu();

        const item = await DB.get(itemId);
        if (!item) return;

        const types = ['todo', 'idea', 'data'];
        const typeNames = ['待办', '想法', '资料'];

        const currentIndex = types.indexOf(item.type);
        const newIndex = (currentIndex + 1) % types.length;
        const newType = types[newIndex];

        item.type = newType;
        await DB.update(item);

        await this.renderItems();
        this.showToast(`已改为${typeNames[newIndex]}`);
    },

    /**
     * 打开设置
     */
    openSettings() {
        const modal = document.getElementById('settingsModal');
        modal.classList.remove('hidden');

        // 加载当前配置
        const config = Config.get();
        document.getElementById('ocrApiKey').value = config.ocrApiKey || '';
        document.getElementById('ocrSecretKey').value = config.ocrSecretKey || '';
        document.getElementById('llmEndpoint').value = config.llmEndpoint || '';
        document.getElementById('llmApiKey').value = config.llmApiKey || '';
        document.getElementById('llmModel').value = config.llmModel || '';
        document.getElementById('wechatWebhook').value = config.wechatWebhook || '';
        document.getElementById('enableNotification').checked = config.enableNotification;
    },

    /**
     * 关闭设置
     */
    closeSettings() {
        document.getElementById('settingsModal').classList.add('hidden');
    },

    /**
     * 保存设置
     */
    saveSettings() {
        const config = {
            ocrApiKey: document.getElementById('ocrApiKey').value.trim(),
            ocrSecretKey: document.getElementById('ocrSecretKey').value.trim(),
            llmEndpoint: document.getElementById('llmEndpoint').value.trim(),
            llmApiKey: document.getElementById('llmApiKey').value.trim(),
            llmModel: document.getElementById('llmModel').value.trim(),
            wechatWebhook: document.getElementById('wechatWebhook').value.trim(),
            enableNotification: document.getElementById('enableNotification').checked
        };

        if (Config.set(config)) {
            this.showToast('设置已保存');
            this.closeSettings();
        } else {
            this.showToast('保存失败', 'error');
        }
    },

    /**
     * 显示提示信息
     * @param {string} message - 提示信息
     * @param {string} type - 提示类型 (success/error/warning)
     */
    showToast(message, type = 'success') {
        // 移除已有的toast
        const existingToast = document.querySelector('.toast');
        if (existingToast) {
            existingToast.remove();
        }

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            bottom: 80px;
            left: 50%;
            transform: translateX(-50%);
            background: ${type === 'error' ? '#f44336' : type === 'warning' ? '#ff9800' : '#4caf50'};
            color: white;
            padding: 12px 24px;
            border-radius: 8px;
            font-size: 14px;
            z-index: 2000;
            animation: fadeInOut 2s ease-in-out;
        `;

        document.body.appendChild(toast);

        setTimeout(() => {
            toast.remove();
        }, 2000);
    },

    /**
     * HTML转义
     * @param {string} text - 原始文本
     * @returns {string} 转义后的文本
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    /**
     * 切换编辑模式
     */
    toggleEditMode() {
        if (this.isEditMode) {
            this.exitEditMode();
        } else {
            this.enterEditMode();
        }
    },

    /**
     * 进入编辑模式
     */
    enterEditMode() {
        this.isEditMode = true;
        this.selectedItems.clear();

        // 更新UI
        document.getElementById('editModeBtn').classList.add('active');
        document.getElementById('batchActions').classList.remove('hidden');
        document.getElementById('selectAll').checked = false;
        this.updateSelectedCount();

        // 为所有列表项添加编辑模式
        document.querySelectorAll('.item-card').forEach(card => {
            card.classList.add('edit-mode');
        });

        this.showToast('已进入编辑模式');
    },

    /**
     * 退出编辑模式
     */
    exitEditMode() {
        this.isEditMode = false;
        this.selectedItems.clear();

        // 更新UI
        document.getElementById('editModeBtn').classList.remove('active');
        document.getElementById('batchActions').classList.add('hidden');
        document.getElementById('selectAll').checked = false;

        // 移除编辑模式
        document.querySelectorAll('.item-card').forEach(card => {
            card.classList.remove('edit-mode');
            const checkbox = card.querySelector('.item-checkbox');
            if (checkbox) {
                checkbox.checked = false;
            }
        });

        this.showToast('已退出编辑模式');
    },

    /**
     * 选择/取消选择单个项目
     * @param {string} itemId - 项目ID
     * @param {boolean} selected - 是否选中
     */
    toggleItemSelection(itemId, selected) {
        if (selected) {
            this.selectedItems.add(itemId);
        } else {
            this.selectedItems.delete(itemId);
        }
        this.updateSelectedCount();
    },

    /**
     * 全选/取消全选
     * @param {boolean} selectAll - 是否全选
     */
    selectAllItems(selectAll) {
        const checkboxes = document.querySelectorAll('.item-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = selectAll;
            const itemId = checkbox.dataset.id;
            if (selectAll) {
                this.selectedItems.add(itemId);
            } else {
                this.selectedItems.delete(itemId);
            }
        });
        this.updateSelectedCount();
    },

    /**
     * 更新已选数量显示
     */
    updateSelectedCount() {
        const count = this.selectedItems.size;
        document.getElementById('selectedCount').textContent = `已选 ${count} 项`;
        document.getElementById('batchDeleteBtn').disabled = count === 0;
    },

    /**
     * 批量删除
     */
    async batchDelete() {
        const count = this.selectedItems.size;
        if (count === 0) {
            this.showToast('请先选择要删除的项目', 'warning');
            return;
        }

        if (!confirm(`确定要删除选中的 ${count} 条记录吗？`)) {
            return;
        }

        try {
            const deletePromises = Array.from(this.selectedItems).map(id => DB.delete(id));
            await Promise.all(deletePromises);

            this.showToast(`已删除 ${count} 条记录`);
            this.exitEditMode();
            await this.renderItems();
        } catch (error) {
            console.error('批量删除失败:', error);
            this.showToast('删除失败', 'error');
        }
    },

    /**
     * 导出数据
     */
    async exportData() {
        try {
            const items = await DB.getAll();

            // 添加导出元数据
            const exportData = {
                version: '1.0',
                exportDate: new Date().toISOString(),
                count: items.length,
                items: items
            };

            // 创建Blob并下载
            const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `万能收件箱_${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            this.showToast(`已导出 ${items.length} 条记录`);
        } catch (error) {
            console.error('导出失败:', error);
            this.showToast('导出失败', 'error');
        }
    },

    /**
     * 导入数据
     */
    async importData(event) {
        const file = event.target.files[0];
        if (!file) return;

        // 清空文件输入，允许重复导入同一文件
        event.target.value = '';

        try {
            const text = await file.text();
            const importData = JSON.parse(text);

            // 验证数据格式
            if (!importData.items || !Array.isArray(importData.items)) {
                throw new Error('无效的数据格式');
            }

            // 确认导入
            const count = importData.items.length;
            if (!confirm(`确定要导入 ${count} 条记录吗？\n注意：这会添加到现有数据中，不会覆盖。`)) {
                return;
            }

            // 导入数据
            let importedCount = 0;
            for (const item of importData.items) {
                // 确保有ID
                if (!item.id) {
                    item.id = DB.generateId();
                }
                await DB.update(item);
                importedCount++;
            }

            // 刷新列表
            await this.renderItems();

            this.showToast(`成功导入 ${importedCount} 条记录`);
        } catch (error) {
            console.error('导入失败:', error);
            this.showToast('导入失败: ' + error.message, 'error');
        }
    }
};

// 添加toast动画和交互反馈样式
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeInOut {
        0% { opacity: 0; transform: translateX(-50%) translateY(20px) scale(0.9); }
        10% { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
        90% { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
        100% { opacity: 0; transform: translateX(-50%) translateY(-20px) scale(0.9); }
    }

    .toast {
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
    }

    .item-card {
        transition: transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
    }

    .item-card.deleting {
        animation: deleteCard 0.3s ease forwards;
    }

    @keyframes deleteCard {
        0% { transform: scale(1); opacity: 1; }
        50% { transform: scale(0.95); opacity: 0.5; background-color: rgba(244, 67, 54, 0.1); }
        100% { transform: scale(0.9); opacity: 0; height: 0; padding: 0; margin: 0; overflow: hidden; }
    }
`;
document.head.appendChild(style);

// 导出应用模块
window.App = App;

// 页面加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
