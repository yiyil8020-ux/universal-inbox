/**
 * 语音输入模块
 * 使用Web Speech API进行语音识别
 */

const Speech = {
    // 语音识别实例
    recognition: null,

    // 是否正在录音
    isRecording: false,

    // 回调函数
    onResult: null,
    onStart: null,
    onEnd: null,
    onError: null,

    /**
     * 初始化语音识别
     * @returns {boolean} 是否支持语音识别
     */
    init() {
        // 检查浏览器支持
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            console.warn('当前浏览器不支持语音识别');
            return false;
        }

        this.recognition = new SpeechRecognition();

        // 配置
        this.recognition.lang = 'zh-CN'; // 中文
        this.recognition.continuous = false; // 单次识别
        this.recognition.interimResults = true; // 显示中间结果
        this.recognition.maxAlternatives = 1;

        // 事件监听
        this.recognition.onstart = () => {
            this.isRecording = true;
            if (this.onStart) this.onStart();
        };

        this.recognition.onresult = (event) => {
            let finalTranscript = '';
            let interimTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalTranscript += transcript;
                } else {
                    interimTranscript += transcript;
                }
            }

            if (this.onResult) {
                this.onResult(finalTranscript || interimTranscript, !!finalTranscript);
            }
        };

        this.recognition.onerror = (event) => {
            console.error('语音识别错误:', event.error);
            this.isRecording = false;
            if (this.onError) this.onError(event.error);
        };

        this.recognition.onend = () => {
            this.isRecording = false;
            if (this.onEnd) this.onEnd();
        };

        return true;
    },

    /**
     * 开始录音
     * @returns {boolean} 是否成功开始
     */
    start() {
        if (!this.recognition) {
            if (!this.init()) {
                return false;
            }
        }

        try {
            this.recognition.start();
            return true;
        } catch (error) {
            console.error('启动语音识别失败:', error);
            return false;
        }
    },

    /**
     * 停止录音
     */
    stop() {
        if (this.recognition && this.isRecording) {
            this.recognition.stop();
        }
    },

    /**
     * 切换录音状态
     * @returns {boolean} 当前是否在录音
     */
    toggle() {
        if (this.isRecording) {
            this.stop();
            return false;
        } else {
            return this.start();
        }
    },

    /**
     * 检查是否支持语音识别
     * @returns {boolean}
     */
    isSupported() {
        return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    }
};

// 导出语音模块
window.Speech = Speech;
