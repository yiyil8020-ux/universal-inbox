/**
 * 通知提醒模块
 * 支持浏览器通知和企业微信Webhook推送
 */

const Notify = {
    // 定时器
    checkInterval: null,

    /**
     * 初始化通知模块
     */
    init() {
        // 请求浏览器通知权限
        this.requestPermission();

        // 启动定时检查
        this.startChecking();
    },

    /**
     * 请求浏览器通知权限
     * @returns {Promise<boolean>}
     */
    async requestPermission() {
        if (!('Notification' in window)) {
            console.warn('当前浏览器不支持通知');
            return false;
        }

        if (Notification.permission === 'granted') {
            return true;
        }

        if (Notification.permission !== 'denied') {
            const permission = await Notification.requestPermission();
            return permission === 'granted';
        }

        return false;
    },

    /**
     * 发送浏览器通知
     * @param {string} title - 通知标题
     * @param {string} body - 通知内容
     * @param {Object} options - 额外选项
     */
    sendBrowserNotification(title, body, options = {}) {
        const config = Config.get();

        if (!config.enableNotification) {
            return;
        }

        if (Notification.permission === 'granted') {
            const notification = new Notification(title, {
                body: body,
                icon: '/icon.png', // 可选：添加应用图标
                ...options
            });

            // 点击通知时的处理
            notification.onclick = () => {
                window.focus();
                notification.close();
            };

            // 5秒后自动关闭
            setTimeout(() => notification.close(), 5000);
        }
    },

    /**
     * 发送企业微信Webhook通知
     * @param {string} content - 通知内容
     * @returns {Promise<boolean>}
     */
    async sendWechatNotification(content) {
        const config = Config.get();

        if (!config.wechatWebhook) {
            return false;
        }

        try {
            const response = await fetch(config.wechatWebhook, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    msgtype: 'text',
                    text: {
                        content: `【万能收件箱提醒】\n${content}`
                    }
                })
            });

            const data = await response.json();

            if (data.errcode === 0) {
                return true;
            } else {
                console.error('企业微信通知失败:', data.errmsg);
                return false;
            }
        } catch (error) {
            console.error('发送企业微信通知失败:', error);
            return false;
        }
    },

    /**
     * 发送提醒通知
     * @param {Object} item - 记录对象
     */
    async sendReminder(item) {
        // 发送浏览器通知
        this.sendBrowserNotification('万能收件箱提醒', item.content);

        // 发送企业微信通知
        if (Config.isWechatConfigured()) {
            await this.sendWechatNotification(item.content);
        }
    },

    /**
     * 启动定时检查
     */
    startChecking() {
        // 每分钟检查一次
        this.checkInterval = setInterval(() => {
            this.checkReminders();
        }, 60 * 1000);

        // 立即检查一次
        this.checkReminders();
    },

    /**
     * 停止定时检查
     */
    stopChecking() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
    },

    /**
     * 检查待提醒的记录
     */
    async checkReminders() {
        try {
            const pendingReminders = await DB.getPendingReminders();

            for (const item of pendingReminders) {
                await this.sendReminder(item);
                await DB.markReminded(item.id);
            }

            // 如果有待提醒的记录，刷新列表
            if (pendingReminders.length > 0 && window.App) {
                window.App.renderItems();
            }
        } catch (error) {
            console.error('检查提醒失败:', error);
        }
    },

    /**
     * 设置提醒
     * @param {string} itemId - 记录ID
     * @param {string} remindTime - 提醒时间（ISO格式）
     */
    async setReminder(itemId, remindTime) {
        const item = await DB.get(itemId);
        if (!item) return;

        item.remindAt = new Date(remindTime).getTime();
        item.isReminded = false;

        await DB.update(item);

        // 显示确认通知
        this.sendBrowserNotification('提醒已设置', `将在 ${remindTime} 提醒您`);
    },

    /**
     * 清除提醒
     * @param {string} itemId - 记录ID
     */
    async clearReminder(itemId) {
        const item = await DB.get(itemId);
        if (!item) return;

        item.remindAt = null;
        item.isReminded = false;

        await DB.update(item);
    }
};

// 导出通知模块
window.Notify = Notify;
