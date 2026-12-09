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

现在我们依靠现所知的 原理 来实现一个 简单的依赖收集, 这就是 Vue2/3 的核心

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

### Vue2依赖收集原理

Vue2 响应式系统核心角色就是 **Observer, Dep, Wathcer**, 其中 Observer 负责将数据转换为响应式, Dep 负责 管理响应式数据订阅者, Watcher 负责 执行函数, 收集依赖, 执行依赖

```mermaid
flowchart LR
  Observer -->|defineProperty| Getter[属性 getter/setter]
  Getter --> Dep
  Dep --> Watcher
  Watcher -->|读取属性并收集依赖| Getter
```

从图中你可以非常直观的看出来 每个函数 只负责一件事情

Observer 使用 Object.defineProperty 进行 数据劫持 并对其添加 getter/setter, **每个被处理属性都通过 闭包特性 来保存一个 dep 实例** 你可以理解为如下结构, 我们也给出 [官方源码实现](https://github.com/vuejs/vue/blob/9e88707940088cb1f4cd7dd210c9168a50dc347c/src/core/observer/index.ts#L128)

```text
name -> Dep[Watcher A]
age -> Dep[Watcher B]
```

```ts
function defineReactive(obj, key, value) {
  // 闭包创建 dep
  const dep = new Dep();
  Object.defineProperty(obj, key, {
    get() {
      // 收集依赖
      dep.depend();
      return value;
    },

    set(newValue) {
      if (Object.is(value, newValue)) return;
      value = newValue;
      // 通知更新
      dep.notify();
    },
  });
}
```

Dep(Dependency) 保存依赖当前属性的 Watcher, 下面就是 简单实现, 源码中去重是通过 Watcher 协助去重, 我们这里使用 Set 数据结构特性来实现 引用去重

[官方源码实现](https://github.com/vuejs/vue/blob/9e88707940088cb1f4cd7dd210c9168a50dc347c/src/core/observer/dep.ts#L31)

```ts
class Dep {
  // 当前执行的 Watcher
  static target = null;

  constructor() {
    // 订阅者 列表
    this.subs = new Set();
  }

  // 建立依赖关系
  depend() {
    if (Dep.target) Dep.target.addDep(this);
  }

  // 添加订阅者
  addSub(watcher) {
    this.subs.add(watcher);
  }

  // 删除订阅者
  removeSub(wathcer) {
    this.subs.delete(watcher);
  }

  // 通知订阅者
  notify() {
    for (const wathcer of [...this.subs]) {
      watcher.update();
    }
  }
}
```

Vue2 主要拥有三种 Watcher, 三种 Watcher 功能如下

- Render Watcher 组件渲染
- Computed Watcher 执行 computed 计算属性
- watch Watcher 执行 watch/$wtach 监听逻辑

我们如何得知 当前是那个 getter 在读取数据, 相信你还记得 [`activeWatcher`](#Vue2依赖收集原理) 而 `Dep.target` 的作用和当前的 activeWatcher 作用是相同的(上面是采用 Vue2/3 方式结合起来实现)

接下来我们来实现一个简单的 Watcher 函数, 执行函数 时 若函数有响应式属性 就会触发 getter/setter 便可以通过 Dep.target 即可获取当前 Watcher

可以看到 为何 Watcher需要保存 deps 呢?

**Dep 保存 Watcher 是为了可以实现 数据变化后通知对应 Watcher, Watcher 保存 Dep 是为了知道自己依赖了哪些数据 可以知道哪些不在使用的依赖可以进行清理 这就是 双向依赖**

```ts
class Watcher {
  constructor(fn) {
    this.fn = fn;
    this.deps = new Set();

    // new Watcher(fn) 时候需要执行一次 fn 对其进行依赖收集
    this.get();
  }

  get() {
    // 保存之前的 Watcher
    const previous = Dep.target;
    Dep.target = this;
    try {
      return this.fn();
    } finally {
      // 执行完毕后 在设置之前的 Watcher
      Dep.target = previous;
    }
  }

  addDep(dep) {
    if (!this.deps.has(dep)) {
      this.deps.add(dep);
      dep.addSub(this);
    }
  }

  update() {
    this.get();
  }
}
```

最后我们组合一下 实现了一个 基础的 Vue2 响应式, 这就是 Vue2 最核心的 依赖收集与派发机制

```js
![](./code/1.Responsive/vue2-reactive.js)
```

具体的 流程图如下, 下面是 依赖收集的流程

```mermaid
flowchart LR
  A[执行 Watcher] --> B[设置 Dep.target]
  B --> C[读取响应式属性]
  C --> D[getter 调用 dep.depend]
  D --> E[建立 Dep 与 Watcher 订阅关系]
  E --> F[恢复 Dep.target]
```

这里是 更新后通知订阅者的流程

Vue 2 的普通 Watcher 并不是立即执行 而是将 task 放入 调度队列, 后续统一处理, 其他 Watcher 也有不同的更新策略

```mermaid
flowchart LR
  A[修改响应式属性] --> B[setter 更新值]
  B --> C[dep.notify]
  C --> D[Watcher.update]
  D --> E[调度队列去重]
  E --> F[异步执行 Watcher 更新视图]
```

#### 数组依赖收集(TODO)

Vue2 存在两种 Dep:

- 属性 Dep 通过 `defineReactive` 创建
- 对象或数组 Dep 通过 Observer 创建 保存在 `__ob__.dep` 中

```js
get() {
  if (Dep.target) {
    dep.depend();

    if (childOb) {
      childOb.dep.depend();

      if (Array.isArray(value)) {
        dependArray(value);
      }
    }
  }

  return value;
}
```

### Vue3 依赖收集原理

Vue3 采用 Proxy 对象级代理, 所以不会出现通过 属性代理的方式

1. Vue3 依赖关系

如下所示 下面就是 Vue3 的依赖关系

```mermaid
flowchart LR
  A[读取 Proxy 属性] --> B[track 收集当前 effect]
  B --> C[targetMap]
  C --> D[属性 key 对应的依赖集合]
  E[修改 Proxy 属性] --> F[trigger]
  F --> D
  D --> G[调度或执行 effect]
```

#### reactive

通过 Proxy API 来拦截 getter/setter 操作, 下面就是一个简单实现, 你可以发现 核心逻辑和 Vue2 的还是有点类似的 其中不变的就是 getter/setter 中的逻辑, 变化的就是 数据拦截 API 而已

```js
![](./code/1.Responsive/vue3-reactive-impl.js)
```

#### effect

Vue3 中副作用函数, 什么是 副作用函数呢?

你可以先理解为 一个需要在依赖的响应式数据变化时候执行的 函数 比如 组件渲染函数, 这就是 Watcher 的概念是类似的, **activeEffect 和 Dep.target 的概念是相同的, 作用都是在 依赖收集时可以得知 当前执行的 是哪一个 Effect**

```ts
let activeEffect;
function effect() {
  const runner = () => {
    // 保存上次的 effect
    const previous = activeEffect;
    // 设置当前的 effect
    activeEffect = runner;

    try {
      // 执行
      fn();
    } finally {
      // 执行完毕后 设置为上次的 effect
      activeEffect = previous;
    }
  };

  runner();

  return runner;
}
```

#### 实现一个依赖收集 track

这里 WeakMap 和 Map 区别你可以读一下 [WeakMap 和 Map 区别](../../../../编程语言/JavaScript/ES新标准.md#Set、Map与WeakMap的使用场景)

依赖关系相信你可以看的明白 查找原始对象 在查找 对应属性, 对应属性中有一个 Set 结构 这就是存储 effect 的容器

```js
![](./code/1.Responsive/vue3-tract.js)
```

执行流程如下

```mermaid
flowchart TD
    A["执行 effect(fn)<br/>设置 activeEffect"]
    B["读取 state.count<br/>触发 Proxy getter"]
    C["track(target, 'count')<br/>查找 targetMap 中的原始对象"]
    D["depsMap.get('count')<br/>获取 count 对应的 Dep"]
    E["dep.add(activeEffect)<br/>完成依赖收集"]

    A --> B --> C --> D --> E

    classDef success fill:#16a34a15,stroke:#16a34a,stroke-width:1px
    class E success
```

#### 实现一个依赖触发更新 trigger

trigger 通过 targetMap 来查找 原始对象 key 中的 effect 集合, 最后就是 直接调用 runner 执行, 但是要注意一个点如果 当前执行的 runner 就是当前的 activeEffect 则跳过, 不然会陷入 栈溢出

```ts
![](./code/1.Responsive/vue3-trigger.js)
```

#### Vue3 响应系统 实现

这里我们将代码组合一下实现一个 建议版的 Vue3 响应系统

```js
![](./code/1.Responsive/vue3-reactive-effect.mjs)
```

#### ref 依赖收集

ref 的依赖收集并不依靠 Proxy API 而是根据 get/set 访问器来实现的, 下面我们实现一个 简易版本的 ref

```js
![](./code/1.Responsive/vue3-ref.mjs)
```

#### Vue3 数组依赖收集

Vue3 采用 Proxy API 由于是对象级的可以直接拦截 数组, 同时也解决了 length 无法拦截的问题

依赖关系如下, 你有没有发现 数组和对象依赖 关系变得相同了呢

```text
targetMap
  Array
    0 -> Effect A
    length -> Effect B
```

### Vue2和Vue3 依赖收集区别

1. Vue2 通过 Watcher 封装组件渲染等响应式逻辑, Vue3 则通过 ReactiveEffect 来封装
2. Vue2 有两种 Dep 一个由 defineReactive 创建一个由 Observer 创建存储在 `__ob__.dep` 在依赖收集中会同时收集 属性级的 Dep, 通过 对数组函数拦截方式实现 派发更新. Vue3 则无需区分两种 Dep 直接通过 Proxy API 即可实现 对象级别的拦截(拦截数组下标,length 属性等等) 属性读取与修改通过 targetMap 来统一管理

## v-if 和 v-show 区别

1. v-if 和 v-show 区别和特点

- v-if 控制 DOM 是否渲染, 使用场景就是 不频繁切换的
- v-show 控制 DOM 样式 的 display 属性, 使用场景 频繁切换

v-if 特点 会通过 `<!--v-if-->` 注释节点 来占位 方便后续用来 替换, v-if 是真正的 惰性渲染, 初始值为 false 就不会创建 真实的 DOM 或 组件

2. 实现原理说明

v-if 是结构性指令 在编译期间会转换为条件表达式 从而实现控制 VNode 的生成, 最后由 Patch 完成真实DOM创建与销毁 所以 v-if 拥有 惰性渲染 初始条件为 false 则表示 渲染开销低 但是切换开销较高

v-show 通过运行时钩子来修改真实 DOM 的 display 属性, 元素或组件从开始都存在, 只不过 初始渲染开销较高,但切换较低 同时可以保留组件内部状态

总结来说 v-if 是控制 VNode 生成(控制是否存在), v-show 是控制 DOM 样式(控制 可见性)

3. 组件设计 场景说明

| 功能               | 指令   | 理由                     |
| ------------------ | ------ | ------------------------ |
| 权限菜单           | v-if   | 无需渲染无关的内容       |
| 下拉菜单           | v-show | 频繁切换                 |
| Tab 选项栏         | v-show | 频繁切换                 |
| 折叠面板           | v-show | 频繁切换                 |
| 大型复杂组件       | v-if   | 降低初始化开销           |
| 业务条件分支       | v-if   | 不同渲染条件渲染不同内容 |
| 需要重置的组件状态 | v-if   | 重新创建组件实例         |

4. 我们简单实现一个 v-if 和 v-show

v-if 和 v-show 这是非常简单的实现, 只是为了让你了解其原理, 这并不是依照 官方源码实现

```ts
function vShow(el) {
  const originalDisplay = el.style.display === "none" ? "" : el.style.display;

  return function update(value) {
    el.style.display = value ? originalDisplay : "none";
  };
}

function vIf(el) {
  const template = el.cloneNode(true);
  const anchor = document.createComment("v-if");

  let currentEl = el;

  return function update(value) {
    if (value && !currentEl) {
      // 替换为 真实节点
      currentEl = template.cloneNode(true);
      anchor.replaceWith(currentEl);
    } else if (!value && currentEl) {
      // 替换为 注释节点
      currentEl.replaceWith(anchor);
      currentEl = null;
    }
  };
}
```

## v-if 和 v-for 优先级

Vue2/3 版本 两个优先级是相反的

- Vue2: v-for > v-if
- Vue3: v-if > v-for

我们来讲讲为何 Vue3 改进了该 优先级, 在统一标签使用 v-if 和 v-for 时, 假设 v-if 已经判断为 false 时还有必要执行 v-for 吗? 这是没有必要的, 所以 Vue3 修改了该优先级机制.

就算修改了优先级 这也不是最佳实践的 方案, 我们应该要让 v-if 在父级判断 v-for 在子元素中遍历 这才是最佳实践, 若是需要逐条判断的话 则可以使用 template 模板来 包裹需要判断的内容 这也是最佳实践

到此我们实现一个 v-for, 我们只实现最核心的能力, 逻辑还是非常简单的

- 先获取到有设置 v-for 属性元素
- 克隆一份节点保存 方便后续 遍历时候更新
- 闭包形式返回 模拟 render 过程
- 调用 render 则调用 renderList
- 将数据传递给 renderList 在 回调函数内部 生成一个新的 li 节点并处理其中 textContent 部分
- 最后插入到页面上

```ts
![](./code/2.compiler/1.v-for.ts)
```

## watch 和 computed

## watch 和 watchEffect

## ref 和 reactive

## new Vue 过程中做了什么

## 生命周期有哪些呢?

## Vue 组件 Data 为何必须是一个 函数

## 函数组件优势

## Vue 过滤器了解嘛

## v-once 使用场景

## Vue slot 如何实现呢

## 说说你对双向绑定理解, 以及它的实现原理

## Vue 中 .sync 修饰符作用

## Vue 常用修饰符有哪些使用场景

## 说说你对 nextTick 理解

## 自定义指令应用场景

## Vue 用了哪些设计模式呢

## Vue 中性能优化有哪些呢?

## 单页应用首屏加载速度慢如何解决

## Vue 你是如何解决跨域

## 封装过 axios 嘛? 主要封装哪些方面

## Vue 权限管理如何做? 去按钮级别的权限如何做?

## Vue 项目本地开发完成部署到服务器后报404的错误原因

## Vue3 中 Composition API 优势

## Vue 项目中错误如何处理

## 调度器 - 为何修改多次 Vue 只执行一次
