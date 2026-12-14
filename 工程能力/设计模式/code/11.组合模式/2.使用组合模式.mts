// Component 统一抽象
interface FileSystemNode {
  name: string;

  countFiles(): number;
  getSize(): number;
}

// Leaf：文件
class File implements FileSystemNode {
  constructor(
    public name: string,
    private size: number,
  ) {}

  countFiles(): number {
    return 1;
  }

  getSize(): number {
    return this.size;
  }
}

// Composite：文件夹
class Directory implements FileSystemNode {
  private children: FileSystemNode[] = [];
  constructor(public name: string) {}

  add(node: FileSystemNode) {
    this.children.push(node);
  }

  remove(node: FileSystemNode) {
    this.children = this.children.filter((child) => child !== node);
  }

  countFiles(): number {
    return this.children.reduce(
      (total, child) => total + child.countFiles(),
      0,
    );
  }

  getSize(): number {
    return this.children.reduce((total, child) => total + child.getSize(), 0);
  }
}

// test
const root = new Directory("root");
const documents = new Directory("documents");
const images = new Directory("images");

root.add(new File("README.md", 50));
root.add(documents);

documents.add(new File("design.pdf", 100));
documents.add(images);

images.add(new File("logo.png", 300));

console.log(root.countFiles()); // 3
console.log(root.getSize()); // 450

console.log(documents.countFiles()); // 2
console.log(documents.getSize()); // 400

console.log(images.getSize()); // 300
