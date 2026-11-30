import { DirectoryLoader } from "@langchain/classic/document_loaders/fs/directory";
import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
import {
  JSONLoader,
  JSONLinesLoader,
} from "@langchain/classic/document_loaders/fs/json";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { CSVLoader } from "@langchain/community/document_loaders/fs/csv";
import { DocxLoader } from "@langchain/community/document_loaders/fs/docx";

const loader = new DirectoryLoader(
  "./data",
  {
    // 策略模式
    ".txt": (path) => new TextLoader(path),
    ".md": (path) => new TextLoader(path),
    ".json": (path) => new JSONLoader(path),
    ".jsonl": (path) => new JSONLinesLoader(path, "/messages"),
    ".csv": (path) => new CSVLoader(path),
    ".pdf": (path) => new PDFLoader(path),
    ".docx": (path) => new DocxLoader(path),
  },
  true,
);

const documents = await loader.load();

console.log("Loaded documents:", documents.length);
/*
Loaded documents: 62
*/
