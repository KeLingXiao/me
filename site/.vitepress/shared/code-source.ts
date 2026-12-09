// Build-time indexer and browser viewer share only this serialized contract.
export interface CodeSource {
  path: string;
  name: string;
  language: string;
  source: string;
  dependencies?: CodeSource[];
}
