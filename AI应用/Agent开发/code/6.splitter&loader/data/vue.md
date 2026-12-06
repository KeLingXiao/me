Vue 的设计是 ==组件级 watcher/effect== 每个组件都属一个 watcher/effect 没有采用一个属性对应一个 watcher/effect 因为这样设计可以有效减少 watcher/effect 的数量 降低性能损耗. 由于没有每个属性都有对应的 `watcher/effect` 所以需要 DOMDiff 来进行 差异检测 最后 组件进行更新

## Vue2/3 响应式的理解

响应式数据概念: 增加/修改/取值/删除 的时候 都可以通知框架 做了是什么操作

### 如何实现响应式 & 弊端

Vue2 采用 `Object.defineProperty` API 来实现数据劫持, 相关实现方法是 [defineReactive](https://github.com/vuejs/vue/blob/9e88707940088cb1f4cd7dd210c9168a50dc347c/src/core/observer/index.ts#L128) 而 Object.defineProperty 是属性级别劫持 只能对已存在属性进行劫持 无法对新增或删除属性进行劫持 所以 Vue2 额外实现了 `$set/$delete`, 还有一个问题就是 对数组劫持性能差且缺陷多, 所以 Vue2 采用 函数劫持/重写数组方法 的形式来实现 劫持, 这里就是Vue2响应式的缺陷

- 由于无法监听 新增索引/length 属性变化/删除索引 并 且性能差(需要劫持数组则需要逐一遍历数组每个元素 并为其创建 getter/setter 存在一定的内存开销)
- 无法监听新增或删除属性
- 不支持 ES6 新型数据结构

这里我们实现了一个简单的 [defineReactive](../../../../../开发技术/前端/框架/vue/code/1.Responsive/vue2-defineReactiveV1.js) 函数, 由于需要重写 `getter/setter` 所以性能差, 另外对数组 实现函数劫持, 另外 对于 ES6 Map/Set 数据结构不支持

---

Vue3 采用 `ES6 Proxy` 天生支持 对 新增/删除 等属性 进行劫持
Proxy 无需重写属性 而是 增加一层代理, 是对象级的劫持 所以不会涉及到 无法监听 新增/删除 属性无法监听, 同时 支持 数组劫持
这里我们简单的实现一个 Vue3 的 [Reactive](../../../../../开发技术/前端/框架/vue/code/1.Responsive/vue3-reactive.js) 代理方法
