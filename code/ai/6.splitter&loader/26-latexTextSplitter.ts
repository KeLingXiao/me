import { LatexTextSplitter } from "@langchain/textsplitters";

const splitter = new LatexTextSplitter({
  chunkSize: 60,
  chunkOverlap: 20,
});

const chunks = await splitter.splitText(
  String.raw`
\section{Introduction}
This paper discusses computer networks.

\section{Method}
\begin{equation}
E = mc^2
\end{equation}
`,
);

console.log(chunks);
console.log(chunks.length); // 3
