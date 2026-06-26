/**
 * AI分类模块
 * 调用大模型API对内容进行自动分类
 */

const AI = {
    /**
     * 对内容进行分类
     * @param {string} content - 待分类的内容
     * @returns {Promise<string>} 分类结果 (todo/idea/data)
     */
    async classify(content) {
        // 如果LLM未配置，使用关键词规则分类
        if (!Config.isLlmConfigured()) {
            return this.classifyByRules(content);
        }

        try {
            const config = Config.get();

            const prompt = `你是一个信息分类助手。请将以下内容分类为以下三种类型之一：
- "todo": 待办事项，需要完成的任务
- "idea": 想法、灵感、创意
- "data": 资料、参考信息、知识

请只返回类型名称（todo/idea/data），不要返回其他内容。

内容：${content}`;

            const response = await fetch(config.llmEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${config.llmApiKey}`
                },
                body: JSON.stringify({
                    model: config.llmModel,
                    messages: [
                        {
                            role: 'system',
                            content: '你是一个信息分类助手，只返回todo、idea或data这三个单词之一。'
                        },
                        {
                            role: 'user',
                            content: prompt
                        }
                    ],
                    temperature: 0.1,
                    max_tokens: 10
                })
            });

            const data = await response.json();

            if (data.error) {
                throw new Error(data.error.message || 'AI分类失败');
            }

            // 解析分类结果
            const result = data.choices[0]?.message?.content?.trim().toLowerCase();

            // 验证结果是否合法
            if (['todo', 'idea', 'data'].includes(result)) {
                return result;
            }

            // 如果返回结果不合法，使用规则分类
            console.warn('AI返回的分类结果不合法，使用规则分类');
            return this.classifyByRules(content);
        } catch (error) {
            console.error('AI分类失败，使用规则分类:', error);
            return this.classifyByRules(content);
        }
    },

    /**
     * 基于规则的分类（备用方案）
     * @param {string} content - 待分类的内容
     * @returns {string} 分类结果
     */
    classifyByRules(content) {
        const lowerContent = content.toLowerCase();

        // 待办关键词
        const todoKeywords = [
            '待办', '要做', '需要', '必须', '记得', '提醒', '计划',
            '明天', '下周', '今天', '晚上', '上午', '下午',
            '完成', '提交', '发送', '回复', '购买', '预约',
            'todo', 'task', 'deadline', 'due'
        ];

        // 想法关键词
        const ideaKeywords = [
            '想法', '灵感', '创意', '点子', '思考', '考虑',
            '或许', '可能', '如果', '假设', '也许',
            '突然想到', '突然觉得', '感觉', '认为',
            'idea', 'think', 'maybe', 'perhaps'
        ];

        // 资料关键词
        const dataKeywords = [
            '资料', '参考', '学习', '记录', '笔记', '知识',
            '链接', '网址', 'http', 'www',
            '教程', '文档', '文章', '书',
            'data', 'reference', 'link', 'note'
        ];

        // 检查待办关键词
        for (const keyword of todoKeywords) {
            if (lowerContent.includes(keyword)) {
                return 'todo';
            }
        }

        // 检查想法关键词
        for (const keyword of ideaKeywords) {
            if (lowerContent.includes(keyword)) {
                return 'idea';
            }
        }

        // 检查资料关键词
        for (const keyword of dataKeywords) {
            if (lowerContent.includes(keyword)) {
                return 'data';
            }
        }

        // 默认分类为想法
        return 'idea';
    },

    /**
     * 获取分类标签的中文名称
     * @param {string} type - 分类类型
     * @returns {string}
     */
    getTypeName(type) {
        const names = {
            todo: '待办',
            idea: '想法',
            data: '资料'
        };
        return names[type] || '未知';
    }
};

// 导出AI模块
window.AI = AI;
