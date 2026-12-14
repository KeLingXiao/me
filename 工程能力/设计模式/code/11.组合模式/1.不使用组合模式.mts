import { type FileNode } from "./0.struct.mts";

function countFiles(node: FileNode): number {
  if (node.type === "file") {
    return 1;
  }

  return (node.children ?? []).reduce(
    (total, child) => total + countFiles(child),
    0,
  );
}

// 统计文件大小
function getSize(node: FileNode): number {
  if (node.type === "file") return node.size ?? 0;

  return (node.children ?? []).reduce(
    (total, child) => total + getSize(child),
    0,
  );
}

// test
const root: FileNode = {
  name: "root",
  type: "directory",
  children: [
    {
      name: "README.md",
      type: "file",
      size: 50,
    },
    {
      name: "documents",
      type: "directory",
      children: [
        {
          name: "design.pdf",
          type: "file",
          size: 100,
        },
        {
          name: "logo.png",
          type: "file",
          size: 300,
        },
      ],
    },
  ],
};

console.log(countFiles(root)); // 3
console.log(getSize(root)); // 450
