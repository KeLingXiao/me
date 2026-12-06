---
status: 编写中
description: 理解 Vue 的声明式设计、组件更新与 Vue2 / Vue3 响应式机制。
---

# Vue 的理解

1. 声明式框架: Vue 核心特点就是 **声明式** 框架(不关心过程), 声明式更加关注 结果, 命令式关注 过程
2. MVVM 模式: 简化数据到视图的思想, Vue/React 知识借鉴了 MVVM 思想而不是完全遵守

- MVC: 用户请求 先通过 Controller(控制器) 将 数据库查询 等操作放到 Service(业务层), Model(模型层) 则是 Service 操作的数据模型, 最后 Service 在更新 View(视图层)
- 共同解决的: 职责划分, 分层管理

3. 虚拟DOM(Virtual DOM):

- 传统更新页面 拼接完整字符串 后 在通过 innerHTML 全部重新渲染, 添加虚拟DOM通过 Diff 算法进行差异性对比在进行更新 即可实现页面减少 回流和重绘 以及 真实 操作DOM的次数
- 通过虚拟DOM可以实现跨平台

4. 编译时和运行时

- Vue 渲染核心就是 ==render 函数== 将虚拟DOM转换为真实DOM
- 编译时 作用就通过 模板的方式 将其编译为 虚拟DOM

5. 组件化

- 实现高内聚,低耦合 与 单向数据流
- 组件化开发大幅提升 复用性, 测试性 与 效率
- 降低更新范围 只重新渲染对应组件

6. 渐进式框架

## 谈谈你对 SPA 的理解

1. 分类:

- SPA：页面主要在客户端切换，通过更新页面局部内容完成路由导航。
- MPA：不同页面通常由服务器返回独立 HTML 文档，导航会加载新页面。

## 为何需要虚拟 DOM

React 和 Vue 使用虚拟 DOM 描述界面，并通过差异比较与更新策略协调组件渲染。它有助于组织声明式更新和支持不同渲染目标，但也会产生额外计算，不能认为它在所有场景下都比直接操作 DOM 更快。

1. 什么是虚拟 DOM：通过对象描述界面节点。数据变化后，渲染器比较前后描述，再将需要的变化应用到实际界面。性能取决于具体任务和实现方式，比较时应确保两种方案执行相同任务、得到相同结果。

```ts
// 相同任务：把已有列表中某一行的文字更新为 nextText。
function rebuildList(
  root: HTMLElement,
  items: string[],
  index: number,
  nextText: string,
) {
  const updated = items.map((text, i) => (i === index ? nextText : text));
  root.replaceChildren(
    ...updated.map((text) => {
      const row = document.createElement("div");
      row.textContent = text;
      return row;
    }),
  );
}

function updateOneRow(root: HTMLElement, index: number, nextText: string) {
  root.children[index].textContent = nextText;
}
```

::: warning 比较前先确认任务等价
上例假设初始列表内容、节点结构和更新目标相同，展示全量重建与定点更新的工作量差异。它没有实现虚拟 DOM，也不是 Vue 性能基准。真实测试还需要控制节点数量、执行环境、预热和测量方式；把 DOM 操作与 console.log 比较无法得出有效结论。
:::

2. VDOM 是如何生成的: Vue 中编写的模板通常都会被编译器编译为 `render 函数`, 通过 `执行 render 函数` 来生成 `Virtual DOM` 后续执行 patch 方法 转换为真实DOM
3. VDOM 如何做 DIFF:

- 挂载过程结束后 会记录第一次生成的 VNode -> oildVNode
- 数据发生变化后 会让组件重新 render, 此时就生成新的 VNode -> newVNode
- 使用 oldVNode 和 newVNode 做 diff 操作 将更新部分 落实到 真实 DOM 上(实现了 最小化更新 高效更新视图)

下面是简单的 伪代码

```ts
let oldVnode = render();

function patch(newNode) {
  // diff olvVnode newVnode
  // create realy dom
}
```

## 谈谈你对 组件化的理解

组件化或模块化最终目的 都是 提高复用性和组合性

1. 组件

- WebComponent 组件化组成: 模板, 属性, 事件, 插槽, 生命周期

2. 组件化好处: 高内聚, 低耦合, 可组合

- 组件化开发 可以大幅提高 可复用性/测试性 以及提升开发效率
- 降低更新范围, 只重新渲染变化组件

3. Vue2/3

- 每个组件都是一个 watcher/effect
- 数据变化会重新执行 watcher/effect
- 组件划分不合理时 渲染更新也会不合理(太多组件会导致 watcher/effect 过多产生性能浪费)

## Vue 通过数据劫持可以精确探测数据变化 为何 还需要 虚拟 DOM 进行 DIFF 操作呢?

Vue 的设计是 ==组件级 watcher/effect== 每个组件都属一个 watcher/effect 没有采用一个属性对应一个 watcher/effect 因为这样设计可以有效减少 watcher/effect 的数量 降低性能损耗. 由于没有每个属性都有对应的 `watcher/effect` 所以需要 DOMDiff 来进行 差异检测 最后 组件进行更新

## Vue2/3响应式的理解

响应式数据概念: 增加/修改/取值/删除 的时候 都可以通知框架 做了是什么操作

### 如何实现响应式 & 弊端

Vue2 采用 `Object.defineProperty` API 来实现数据劫持, 相关实现方法是 [defineReactive](https://github.com/vuejs/vue/blob/9e88707940088cb1f4cd7dd210c9168a50dc347c/src/core/observer/index.ts#L128) 而 Object.defineProperty 是属性级别劫持 只能对已存在属性进行劫持 无法对新增或删除属性进行劫持 所以 Vue2 额外实现了 `$set/$delete`, 还有一个问题就是 对数组劫持性能差且缺陷多, 所以 Vue2 采用 函数劫持/重写数组方法 的形式来实现 劫持, 这里就是Vue2响应式的缺陷

- 由于无法监听 新增索引/length 属性变化/删除索引 并 且性能差(需要劫持数组则需要逐一遍历数组每个元素 并为其创建 getter/setter 存在一定的内存开销)
- 无法监听新增或删除属性
- 不支持 ES6 新型数据结构

这里我们实现了一个简单的 [defineReactive](./code/1.Responsive/vue2-defineReactiveV1.js) 函数, 由于需要重写 `getter/setter` 所以性能差, 另外对数组 实现函数劫持, 另外 对于 ES6 Map/Set 数据结构不支持

---

Vue3 采用 `ES6 Proxy` 天生支持 对 新增/删除 等属性 进行劫持
Proxy 无需重写属性 而是 增加一层代理, 是对象级的劫持 所以不会涉及到 无法监听 新增/删除 属性无法监听, 同时 支持 数组劫持
这里我们简单的实现一个 Vue3 的 [Reactive](./code/1.Responsive/vue3-reactive.js) 代理方法

## Vue2 如何 监听数组改变呢?

1. Vue2 为何不选择 Object.defineProperty

Vue2 对数组的劫持并不是通过 `Object.defineProerty` 而是通过 原型链 + 方法重写 实现的 **函数劫持**

不使用 `Object.defineProperty` 劫持的原因有下面几个

- 需要遍历数组元素为每个下标 设置 getter/setter 性能开销大 在我们之前讲的 [该API是一个属性级别的 API](./Vue2-3.md#Vue2/3响应式的理解)
- 无法监听新增属性
- 无法监听 length 属性(修改数组长度操作, 因为 length 不可配置)

因此Vue2选择重写数组一下几个方法 这也叫做 变异方法/函数劫持, 为何是这些方法呢? 因为这些方法是 非纯函数 你可以理解为 都会操作原数组

```text
push
pop
shift
unshift
splice
sort
reverse
```

2. 实现方案

- 函数劫持如何实现
  首先我们先看看一个最简单的劫持函数如何实现, 看到下面是不是觉得很简单 就是 重写函数 在调用原来的函数, 你可以在其前后来实现其他逻辑

```ts
// 最简单的函数劫持, 类似 AOP
// 保存原 引用
const originalLog = console.log;

// 重写
console.log = function (...args) {
  // 增加想要增加的逻辑
  // 最后调用原引用
  originalLog.call(this, "[LOG]", ...args);
};

console.log("Hello Vue");
```

- 实现 数组函数劫持
  接下来我们将函数劫持思想带入上面了来 如果实在原型链上我们是不是 只要重写原型链对应的方法即可

你会发现一个问题就是 **污染了 Array 原型上 的 push 我并不是所有数据都想要劫持呢? 如果引入微前端 技术栈使用不同呢? 这些都是需要解决的问题**

```js
const originPush = Array.prototype.push

Array.prototype.push = function() {...}
```

如何才可以解决该问题呢? 那我们就根据原型链查找规则来解决

下面是完整代码 包含测试用例

[Vue2-Function-Hijacking](./code/1.Responsive/vue2-functionReactiveExample.js)

官方源码:

- [array.ts](https://github.com/vuejs/vue/blob/v2.7.16/src/core/observer/array.ts)
- [Observer](https://github.com/vuejs/vue/blob/v2.7.16/src/core/observer/index.ts)

这边我们就实现一个 核心代码即可

```js
// 创建一个对象 原型指向 Array.prototype, 这就避免了 直接修改原型 而污染 全局的 Array.prototype
const arrayMethods = Object.create(Array.prototype);

// 重写数组方法
const OVERWRITE_METHODS = [
  "push",
  "pop",
  "unshift",
  "shift",
  "sort",
  "reverse",
  "splice",
];

OVERWRITE_METHODS.forEach((method) => {
  // 获取 源方法
  const original = Array.prototype[method];
  // 当然这是一种做法
  Object.defineProperty(arrayMethods, method, {
    enumerable: false,
    configurable: true,
    writable: true,
    value: function (...args) {
      const result = original.apply(this, args);

      console.log(`Array changed: ${method}`);

      return result;
    },
  });
});

// 原版代码是使用该方案来实现的
// 这也是一种做法
OVERWRITE_METHODS.forEach((method) => {
  // 获取 源方法
  const original = Array.prototype[method];
  arrayMethods[method] = function (...args) {
    const result = original.apply(this, args);
    console.log(`Array changed: ${method}`);
    return result;
  };
});
```

## Vue 如何进行依赖收集

Vue2/3 采用不同数据劫持方式 但是思想是一致的 **读取时候收集依赖, 修改数据 触发更新**

数据收集是为了 响应式更新, 所以会面临三个问题 **Vue 需要知道哪些数据被读取, 如何知道哪些函数依赖这些数据, 如何在数据发生变化时重新执行该函数**

1. 依赖关系是什么?
   依赖关系就是 在 函数中所依赖的 数据, 一个属性可以被多个函数所依赖 一个函数也可以依赖多个属性

```ts
function renderA() {
  console.log(state.name);
}

function renderB() {
  console.log(state.age);


function renderC() {
  console.log(state.name, state.age);
}
```

上面的依赖关系就是如下, 当 name 变化后 就会执行 被依赖的函数 renderA 和 renderC

```text
name -> [renderA, renderC]
age -> [renderB, renderC]
```

现在我们依靠现所知的 原理 来实现一个 简单的依赖收集

```ts
let activeWatcher = null;

const state = {
  name: "a",
  age: 10,
};

for (const key in state) {
  let value = state[key];
  const deps = new Set();
  Object.defineProperty(state, key, {
    get() {
      // 收集依赖
      if (activeWatcher) {
        deps.add(activeWatcher);
      }
      return value;
    },
    set(newVal) {
      if (newVal === value) return;
      value = newVal;
      // 触发依赖
      deps.forEach((fn) => fn());
    },
  });
}

function watcher(fn) {
  activeWatcher = fn;
  fn();
  activeWatcher = null;
}

function renderA() {
  console.log("renderA", state.name);
}

function renderB() {
  console.log("renderB", state.age);
}

function renderC() {
  console.log("renderC", state.name, state.age);
}

// 执行一次 完成依赖收集
watcher(renderA);
watcher(renderB);
watcher(renderC);

state.name = "a1";
```

# Vue $set/$delete 方法如何实现

## v-if 和 v-show 区别

## v-if 和 v-for 优先级

## watch 和 computed

## watch 和 watchEffect

## ref 和 reactive

## template 如何转换为 render

## new Vue 过程中做了什么

## Vue.observable 有了解嘛

## 生命周期有哪些呢?

## Vue DIFF 算法

## Vue 中 Key 的作用与原理

## Vue.use 作用

## Vue.extends 作用

## Vue 组件 Data 为何必须是一个 函数

## 函数组件优势

## Vue 过滤器了解嘛

## v-once 使用场景

## Vue.mixin 使用场景与原理

## Vue slot 如何实现呢

## 说说你对双向绑定理解, 以及它的实现原理

## Vue 中 .sync 修饰符作用

## Vue 递归组件理解

## 组件中写 -name- 选项有哪些好处以及作用?

## Vue 常用修饰符有哪些使用场景

## Vue 异步组件作用与原理

## 说说你对 nextTick 理解

## keep-alive 平常在哪里使用

## 自定义指令应用场景

## Vue 用了哪些设计模式呢

## Vue 中性能优化有哪些呢?

## 单页应用首屏加载速度慢如何解决

## Vue 你是如何解决跨域

## 封装过 axios 嘛? 主要封装哪些方面

## Vue 权限管理如何做? 去按钮级别的权限如何做?

## Vue-Route 有几种狗子函数

## Vue-Route 有几种模式

## Vue 项目本地开发完成部署到服务器后报404的错误原因

## 谈谈你对 Vuex 的理解

## 如何监听 Vuex 数据变化

## mutation 和 action 区别

## 有用过 Vuex 的 module 嘛? 什么情况下使用

## Vue3 中 Composition API 优势

## Vue 项目中错误如何处理

## Vue 中模板编译
