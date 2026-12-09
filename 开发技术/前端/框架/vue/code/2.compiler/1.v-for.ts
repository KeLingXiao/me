function renderList<T, R>(
  source: T[],
  renderItem: (item: T, index: number) => R,
) {
  const result: R[] = [];

  for (let i = 0; i < source.length; i++) {
    result.push(renderItem(source[i], i));
  }

  return result;
}

type Scope = Record<string, any>;

function resolve(scope: Scope, path: string) {
  return path
    .trim()
    .split(".")
    .reduce((obj, key) => obj?.[key], scope);
}

function compileFor(el: HTMLElement, state: Scope) {
  const expression = el.getAttribute("v-for")!;

  // (item, index) in users
  const [alias, source] = expression.split(/\s+in\s+/);

  const [itemName, indexName] = alias
    .replace(/[()]/g, "")
    .split(",")
    .map((s) => s.trim());

  // 克隆一个 li 节点
  const template = el.cloneNode(true) as HTMLElement;
  // 移除掉 v-for 属性
  template.removeAttribute("v-for");

  // 创建锚点，记录列表的渲染位置
  const anchor = document.createComment("v-for");
  el.replaceWith(anchor);

  let nodes: HTMLElement[] = [];

  return function render() {
    // 删除上一次渲染的节点
    nodes.forEach((node) => node.remove());

    // 渲染列表
    nodes = renderList(resolve(state, source), (item, index) => {
      // 为当前循环创建独立作用域
      const scope = {
        ...state,
        [itemName]: item,
      };

      if (indexName) {
        scope[indexName] = index;
      }

      const node = template.cloneNode(true) as HTMLElement;

      // 解析插值表达式
      node.textContent = node.textContent!.replace(
        /\{\{(.*?)\}\}/g,
        (_, path) => String(resolve(scope, path) ?? ""),
      );

      return node;
    });

    // 插入
    anchor.before(...nodes);
  };
}

const state = {
  users: [
    { id: 1, name: "Vue" },
    { id: 2, name: "React" },
    { id: 3, name: "Angular" },
  ],
};

const el = document.querySelector<HTMLElement>("[v-for]")!;
const render = compileFor(el, state);

render();

// 更新数据
state.users.push({ id: 4, name: "Svelte" });
render();
