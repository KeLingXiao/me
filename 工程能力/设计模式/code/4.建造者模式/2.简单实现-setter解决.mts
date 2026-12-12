class RetrievalConfig {
  private topK = 5;
  private candidateK = 20;
  private hybrid = true;
  private rerank = false;
  private timeout = 3000;

  constructor(public readonly knowledgeBaseId: string) {}

  setTopK(val: number) {
    this.topK = val;
  }

  setCandidateK(value: number) {
    this.candidateK = value;
  }

  setHybrid(value: boolean) {
    this.hybrid = value;
  }

  setRerank(value: boolean) {
    this.rerank = value;
  }

  setTimeout(value: number) {
    this.timeout = value;
  }
}

const config = new RetrievalConfig("k-1");

config.setTopK(5);
config.setCandidateK(30);
config.setRerank(true);
config.setTimeout(5000);
