/**
 * IndexedDB 存储模块
 * 负责数据的增删改查操作
 */

const DB = {
    // 数据库配置
    DB_NAME: 'universal_inbox',
    DB_VERSION: 1,
    STORE_NAME: 'items',

    // 数据库实例
    db: null,

    /**
     * 初始化数据库
     * @returns {Promise<IDBDatabase>}
     */
    init() {
        return new Promise((resolve, reject) => {
            if (this.db) {
                resolve(this.db);
                return;
            }

            const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);

            request.onerror = () => {
                console.error('打开数据库失败:', request.error);
                reject(request.error);
            };

            request.onsuccess = () => {
                this.db = request.result;
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // 创建对象存储
                if (!db.objectStoreNames.contains(this.STORE_NAME)) {
                    const store = db.createObjectStore(this.STORE_NAME, { keyPath: 'id' });

                    // 创建索引
                    store.createIndex('type', 'type', { unique: false });
                    store.createIndex('createdAt', 'createdAt', { unique: false });
                    store.createIndex('remindAt', 'remindAt', { unique: false });
                }
            };
        });
    },

    /**
     * 获取事务
     * @param {string} mode - 事务模式 (readonly/readwrite)
     * @returns {IDBObjectStore}
     */
    getStore(mode = 'readonly') {
        const transaction = this.db.transaction([this.STORE_NAME], mode);
        return transaction.objectStore(this.STORE_NAME);
    },

    /**
     * 生成UUID
     * @returns {string}
     */
    generateId() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0;
            const v = c === 'x' ? r : (r & 0x3) | 0x8;
            return v.toString(16);
        });
    },

    /**
     * 添加记录
     * @param {Object} item - 记录对象
     * @returns {Promise<Object>}
     */
    async add(item) {
        await this.init();

        return new Promise((resolve, reject) => {
            const newItem = {
                id: this.generateId(),
                content: item.content || '',
                type: item.type || 'idea', // 默认为"想法"
                createdAt: Date.now(),
                remindAt: item.remindAt || null,
                isReminded: false,
                images: item.images || []
            };

            const store = this.getStore('readwrite');
            const request = store.add(newItem);

            request.onsuccess = () => {
                resolve(newItem);
            };

            request.onerror = () => {
                console.error('添加记录失败:', request.error);
                reject(request.error);
            };
        });
    },

    /**
     * 更新记录
     * @param {Object} item - 记录对象（必须包含id）
     * @returns {Promise<Object>}
     */
    async update(item) {
        await this.init();

        return new Promise((resolve, reject) => {
            const store = this.getStore('readwrite');
            const request = store.put(item);

            request.onsuccess = () => {
                resolve(item);
            };

            request.onerror = () => {
                console.error('更新记录失败:', request.error);
                reject(request.error);
            };
        });
    },

    /**
     * 删除记录
     * @param {string} id - 记录ID
     * @returns {Promise<void>}
     */
    async delete(id) {
        await this.init();

        return new Promise((resolve, reject) => {
            const store = this.getStore('readwrite');
            const request = store.delete(id);

            request.onsuccess = () => {
                resolve();
            };

            request.onerror = () => {
                console.error('删除记录失败:', request.error);
                reject(request.error);
            };
        });
    },

    /**
     * 获取单条记录
     * @param {string} id - 记录ID
     * @returns {Promise<Object>}
     */
    async get(id) {
        await this.init();

        return new Promise((resolve, reject) => {
            const store = this.getStore('readonly');
            const request = store.get(id);

            request.onsuccess = () => {
                resolve(request.result);
            };

            request.onerror = () => {
                console.error('获取记录失败:', request.error);
                reject(request.error);
            };
        });
    },

    /**
     * 获取所有记录
     * @returns {Promise<Array>}
     */
    async getAll() {
        await this.init();

        return new Promise((resolve, reject) => {
            const store = this.getStore('readonly');
            const request = store.getAll();

            request.onsuccess = () => {
                // 按创建时间倒序排列
                const items = request.result.sort((a, b) => b.createdAt - a.createdAt);
                resolve(items);
            };

            request.onerror = () => {
                console.error('获取所有记录失败:', request.error);
                reject(request.error);
            };
        });
    },

    /**
     * 按类型获取记录
     * @param {string} type - 记录类型 (todo/idea/data)
     * @returns {Promise<Array>}
     */
    async getByType(type) {
        await this.init();

        return new Promise((resolve, reject) => {
            const store = this.getStore('readonly');
            const index = store.index('type');
            const request = index.getAll(type);

            request.onsuccess = () => {
                const items = request.result.sort((a, b) => b.createdAt - a.createdAt);
                resolve(items);
            };

            request.onerror = () => {
                console.error('按类型获取记录失败:', request.error);
                reject(request.error);
            };
        });
    },

    /**
     * 搜索记录（带防抖优化）
     * @param {string} keyword - 搜索关键词
     * @returns {Promise<Array>}
     */
    async search(keyword) {
        await this.init();

        return new Promise((resolve, reject) => {
            const store = this.getStore('readonly');
            const request = store.getAll();

            request.onsuccess = () => {
                const lowerKeyword = keyword.toLowerCase();
                const results = request.result.filter(item =>
                    item.content.toLowerCase().includes(lowerKeyword)
                ).sort((a, b) => b.createdAt - a.createdAt);
                resolve(results);
            };

            request.onerror = () => {
                console.error('搜索失败:', request.error);
                reject(request.error);
            };
        });
    },

    /**
     * 搜索防抖包装器
     * @param {string} keyword - 搜索关键词
     * @param {number} delay - 防抖延迟（毫秒）
     * @returns {Promise<Array>}
     */
    _searchTimeout: null,
    searchDebounced(keyword, delay = 300) {
        return new Promise((resolve) => {
            if (this._searchTimeout) {
                clearTimeout(this._searchTimeout);
            }
            this._searchTimeout = setTimeout(async () => {
                const results = await this.search(keyword);
                resolve(results);
            }, delay);
        });
    },

    /**
     * 获取需要提醒的记录
     * @returns {Promise<Array>}
     */
    async getPendingReminders() {
        const allItems = await this.getAll();
        const now = Date.now();

        return allItems.filter(item =>
            item.remindAt &&
            !item.isReminded &&
            item.remindAt <= now
        );
    },

    /**
     * 标记记录为已提醒
     * @param {string} id - 记录ID
     * @returns {Promise<void>}
     */
    async markReminded(id) {
        const item = await this.get(id);
        if (item) {
            item.isReminded = true;
            await this.update(item);
        }
    }
};

// 导出数据库模块
window.DB = DB;
