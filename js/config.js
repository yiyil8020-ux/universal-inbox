/**
 * 配置管理模块
 * 负责存储和读取用户配置
 */

const Config = {
    // 默认配置
    defaults: {
        ocrApiKey: '',
        ocrSecretKey: '',
        llmEndpoint: 'https://api.openai.com/v1/chat/completions',
        llmApiKey: '',
        llmModel: 'glm-4',
        wechatWebhook: '',
        enableNotification: true
    },

    // 存储键名
    STORAGE_KEY: 'universal_inbox_config',

    /**
     * 获取配置
     * @returns {Object} 配置对象
     */
    get() {
        try {
            const stored = localStorage.getItem(this.STORAGE_KEY);
            if (stored) {
                return { ...this.defaults, ...JSON.parse(stored) };
            }
            return { ...this.defaults };
        } catch (error) {
            console.error('读取配置失败:', error);
            return { ...this.defaults };
        }
    },

    /**
     * 保存配置
     * @param {Object} config - 配置对象
     */
    set(config) {
        try {
            const current = this.get();
            const updated = { ...current, ...config };
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(updated));
            return true;
        } catch (error) {
            console.error('保存配置失败:', error);
            return false;
        }
    },

    /**
     * 获取单个配置项
     * @param {string} key - 配置键名
     * @returns {*} 配置值
     */
    getItem(key) {
        const config = this.get();
        return config[key];
    },

    /**
     * 设置单个配置项
     * @param {string} key - 配置键名
     * @param {*} value - 配置值
     */
    setItem(key, value) {
        const config = this.get();
        config[key] = value;
        this.set(config);
    },

    /**
     * 检查OCR配置是否完整
     * @returns {boolean}
     */
    isOcrConfigured() {
        const config = this.get();
        return config.ocrApiKey && config.ocrSecretKey;
    },

    /**
     * 检查LLM配置是否完整
     * @returns {boolean}
     */
    isLlmConfigured() {
        const config = this.get();
        return config.llmEndpoint && config.llmApiKey;
    },

    /**
     * 检查企业微信配置是否完整
     * @returns {boolean}
     */
    isWechatConfigured() {
        const config = this.get();
        return config.wechatWebhook && config.wechatWebhook.startsWith('http');
    }
};

// 导出配置模块
window.Config = Config;
