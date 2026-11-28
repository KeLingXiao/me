<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { loadLearning, useLearning } from '../learning'
const questions = [
  { id: 'vue-render', topic: '前端开发', question: '为什么 Vue 有了响应式系统，还需要虚拟 DOM？', answer: '响应式系统追踪数据依赖，决定哪些组件需要更新。虚拟 DOM 描述组件渲染结果，Diff 与 patch 将新旧结果的差异应用到真实 DOM。两者分别解决更新的触发与执行；虚拟 DOM 的额外计算也有成本，不能据此认为它总比手写 DOM 更快。', source: '/notes/开发技术/前端/框架/vue/Vue2-3.html', title: 'Vue 的理解' },
  { id: 'prototype', topic: '语言与运行时', question: '读取对象属性时，原型链是如何参与查找的？', answer: '先查找对象自身的属性；如果不存在，则沿对象的原型逐级查找，直到找到属性或原型为 null。构造函数的 prototype 与实例的原型有关，实例本身并不通过名为 prototype 的属性完成查找。', source: '/notes/编程语言/JavaScript/原型与原型链.html', title: '原型与原型链' },
  { id: 'http', topic: '计算机基础', question: 'HTTP 的无状态性与长连接是否矛盾？', answer: '无状态描述的是协议不会自动记住前后请求之间的业务状态。长连接描述的是底层连接可以被复用。连接复用不会自动产生会话；需要使用 Cookie、会话或 Token 等机制显式管理业务状态。', source: '/notes/计算机基础/计算机网络/HTTP.html', title: 'HTTP' },
  { id: 'array-list', topic: '数据结构与算法', question: '为什么链表插入可以是 O(1)，却不一定比数组更快？', answer: 'O(1) 的前提是已经获得插入位置的节点，查找位置通常仍需 O(n)。实际运行还受内存分配、指针追踪和缓存局部性影响。应根据访问方式和操作比例选择结构，而不能只比较某个操作的渐进复杂度。', source: '/notes/计算机基础/数据结构与算法/链表/README.html', title: '链表' },
  { id: 'rag', topic: 'AI 应用开发', question: 'RAG 中为什么需要分块？chunk overlap 有什么作用？', answer: '分块让文档能够按片段建立索引并检索，同时控制输入上下文的长度。适当重叠可以保留跨片段的语义联系，但也会增加存储、检索冗余和上下文成本。分块大小和重叠应结合文档结构与检索评估调整。', source: '/notes/AI应用/Agent开发/Splitter%20%26%20Loader.html', title: 'Splitter 和 Loader' },
  { id: 'adapter', topic: '工程实践', question: '什么情况下适合使用适配器模式？', answer: '当已有接口与调用方期望的接口不一致，同时需要复用已有实现时，可以增加适配层来转换调用、参数或结果。适配器应围绕明确边界设计，并验证错误和返回值的语义，避免只改方法名而忽略行为差异。', source: '/notes/工程能力/设计模式/适配器模式.html', title: '适配器模式' },
]
const { state, review } = useLearning()
const category = ref('全部'), index = ref(0), show = ref(false)
const categories = ['全部', ...new Set(questions.map(q => q.topic))]
const filtered = computed(() => questions.filter(q => category.value === '全部' || q.topic === category.value))
const current = computed(() => filtered.value[index.value])
function move(delta: number) { index.value = (index.value + delta + filtered.value.length) % filtered.value.length; show.value = false }
onMounted(loadLearning)
</script>
<template>
  <main class="learning-page review-page"><div class="eyebrow">把看过，变成记得</div><h1>面试复习</h1><p class="page-intro">先独立回答，再展开参考要点。发现薄弱之处，就回到原文重新理解。</p><div class="collection-tools"><label>知识方向 <select v-model="category" @change="index = 0; show = false"><option v-for="item in categories" :key="item">{{ item }}</option></select></label><span class="muted" role="status">已复习 {{ questions.filter(q => state.reviewed.includes(q.id)).length }} / {{ questions.length }} 题</span></div>
    <section class="review-question" aria-live="polite"><div class="section-heading"><span class="eyebrow">{{ current.topic }}</span><span class="muted">{{ index + 1 }} / {{ filtered.length }}</span></div><h2>{{ current.question }}</h2><p v-if="!show" class="muted">给自己一点思考时间，试着说出原因和例子。</p><button class="primary-action" :aria-expanded="show" aria-controls="review-answer" @click="show = !show">{{ show ? '收起参考要点' : '查看参考要点' }}</button><div v-if="show" id="review-answer" class="review-answer"><p>{{ current.answer }}</p><a :href="withBase(current.source)">回到原文：{{ current.title }}</a><div><button class="secondary-action" :disabled="state.reviewed.includes(current.id)" @click="review(current.id)">{{ state.reviewed.includes(current.id) ? '本题已复习' : '标记已复习' }}</button></div></div></section><div class="review-navigation"><button class="secondary-action" @click="move(-1)">上一题</button><button class="secondary-action" @click="move(1)">下一题</button></div><p class="learning-notice">复习记录仅表示做过这道题，文章掌握状态由你在阅读或学习路线中单独确认。</p>
  </main>
</template>
