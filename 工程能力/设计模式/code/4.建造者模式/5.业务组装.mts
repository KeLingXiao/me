const builder = new RetrievalConfig.Builder("kb-001");

if (xxx.enableHybridSearch) {
  builder.setHybrid(true);
}

if (xxx.enableRerank) {
  builder.setRerank(true);
  builder.setCandidateK(100);
}

if (xxx.isTimeout) {
  builder.setTimeout(10000);
}

const config = builder.build();
