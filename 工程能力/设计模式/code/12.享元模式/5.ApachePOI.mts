class SharedStringsTable {
  private strings: string[] = [];
  private indexes = new Map<string, number>();

  add(value: string) {
    const ind = this.indexes.get(value);

    if (ind !== undefined) {
      return ind;
    }
    const id = this.strings.length;

    this.strings.push(value);
    this.indexes.set(value, id);

    return id;
  }

  get(index: number): string {
    return this.strings[index];
  }

  getAll() {
    return [...this.strings];
  }
}

const table = new SharedStringsTable();
const cells = [
  table.add("已支付"),
  table.add("待支付"),
  table.add("已支付"),
  table.add("已取消"),
  table.add("已支付"),
];

console.log(cells);
// [0, 1, 0, 2, 0]

console.log(table.getAll());
// ["已支付", "待支付", "已取消"]
