import { JSONLinesLoader } from "@langchain/classic/document_loaders/fs/json";

const loader = new JSONLinesLoader("./data/logger.jsonl", "/message");

const documents = await loader.load();

console.log(documents.map((doc) => doc.pageContent));

/*
[ 'Server started', 'Database connection failed', 'User logged in' ]
*/
