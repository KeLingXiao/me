import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

console.log(RecursiveCharacterTextSplitter.getSeparatorsForLanguage("js"));
console.log(RecursiveCharacterTextSplitter.getSeparatorsForLanguage("cpp"));
/**
[
  '\nfunction ', '\nconst ',
  '\nlet ',      '\nvar ',
  '\nclass ',    '\nif ',
  '\nfor ',      '\nwhile ',
  '\nswitch ',   '\ncase ',
  '\ndefault ',  '\n\n',
  '\n',          ' ',
  ''
]
[
  '\nclass ',  '\nvoid ',
  '\nint ',    '\nfloat ',
  '\ndouble ', '\nif ',
  '\nfor ',    '\nwhile ',
  '\nswitch ', '\ncase ',
  '\n\n',      '\n',
  ' ',         ''
]
 */
