/**
 * OCR识别模块
 * 调用百度OCR API识别图片中的文字
 */

const OCR = {
    // 百度OCR API地址
    TOKEN_URL: 'https://aip.baidubce.com/oauth/2.0/token',
    OCR_URL: 'https://aip.baidubce.com/rest/2.0/ocr/v1/general_basic',

    // 缓存的access_token
    accessToken: null,
    tokenExpiry: 0,

    /**
     * 获取access_token
     * @returns {Promise<string>}
     */
    async getAccessToken() {
        // 检查缓存的token是否有效
        if (this.accessToken && Date.now() < this.tokenExpiry) {
            return this.accessToken;
        }

        const config = Config.get();
        if (!config.ocrApiKey || !config.ocrSecretKey) {
            throw new Error('请先配置百度OCR API Key和Secret Key');
        }

        try {
            const response = await fetch(this.TOKEN_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: `grant_type=client_credentials&client_id=${config.ocrApiKey}&client_secret=${config.ocrSecretKey}`
            });

            const data = await response.json();

            if (data.error) {
                throw new Error(data.error_description || '获取token失败');
            }

            // 缓存token（提前5分钟过期）
            this.accessToken = data.access_token;
            this.tokenExpiry = Date.now() + (data.expires_in - 300) * 1000;

            return this.accessToken;
        } catch (error) {
            console.error('获取OCR token失败:', error);
            throw error;
        }
    },

    /**
     * 识别图片中的文字
     * @param {File|Blob|string} image - 图片文件、Blob或base64字符串
     * @returns {Promise<string>} 识别出的文字
     */
    async recognize(image) {
        try {
            const token = await this.getAccessToken();

            // 将图片转换为base64
            let base64Image;
            if (typeof image === 'string') {
                // 如果已经是base64字符串，去掉前缀
                base64Image = image.replace(/^data:image\/\w+;base64,/, '');
            } else {
                base64Image = await this.fileToBase64(image);
            }

            // 调用OCR API
            const response = await fetch(`${this.OCR_URL}?access_token=${token}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: `image=${encodeURIComponent(base64Image)}`
            });

            const data = await response.json();

            if (data.error_code) {
                throw new Error(data.error_msg || 'OCR识别失败');
            }

            // 合并识别结果
            if (data.words_result && data.words_result.length > 0) {
                return data.words_result.map(item => item.words).join('\n');
            }

            return '';
        } catch (error) {
            console.error('OCR识别失败:', error);
            throw error;
        }
    },

    /**
     * 将文件转换为base64
     * @param {File|Blob} file - 文件对象
     * @returns {Promise<string>}
     */
    fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const base64 = reader.result.split(',')[1];
                resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    },

    /**
     * 从剪贴板事件中提取图片
     * @param {ClipboardEvent} event - 剪贴板事件
     * @returns {File|null}
     */
    getImageFromClipboard(event) {
        const items = event.clipboardData?.items;
        if (!items) return null;

        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
                return items[i].getAsFile();
            }
        }

        return null;
    },

    /**
     * 从文件输入中提取图片
     * @param {HTMLInputElement} input - 文件输入元素
     * @returns {File|null}
     */
    getImageFromInput(input) {
        if (input.files && input.files[0]) {
            return input.files[0];
        }
        return null;
    }
};

// 导出OCR模块
window.OCR = OCR;
