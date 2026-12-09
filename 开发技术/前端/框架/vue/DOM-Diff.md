# DOM DIFF 篇章

## Vue DIFF 算法

## Vue 中 Key 的作用与原理

## v-for 为何需要使用 key

v-for 的 key 是帮助 DIFF 算法识别身份的, Vue 不是全量对比 虚拟DOM 而是根据 虚拟DOM中的 key/tag 两个表示来辨认是否是同一个节点, 所以我们需要尽量选用一个 唯一的标识 作为 key 这样 DIFF 才可以 正确的复用/删除/移动 节点

为何不推荐使用 index 作为 key 的的理由, 上面我们讲到 通过 key 和 tag 来作为 DOM身份的 辨认依据 如果相同的 key 可能会被 DIFF 认为是同身份的 DOM 在 DIFF 过程中可能被错误的 复用/删除/移动
