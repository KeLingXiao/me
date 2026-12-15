interface SortStrategy {
  sort(filePath: string): void;
}

// 假设已经实现了以下四种排序策略
const rules = [
  { max: 6, strategy: new QuickSort() },
  { max: 10, strategy: new ExternalSort() },
  { max: 100, strategy: new ConcurrentSort() },
  { max: Infinity, strategy: new MapReduceSort() },
];

class FileSorter {
  sort(filePath: string, sizeGB: number) {
    const rule = rules.find(({ max }) => sizeGB < max);

    if (!rule) {
      throw new Error("没有匹配的排序策略");
    }

    rule.strategy.sort(filePath);
  }
}
