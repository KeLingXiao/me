interface Logger {
  void info(String message);
  void error(String message);
}

class JULAdapter implements Logger {

  private final Logger logger;

  public JULAdapter(Logger logger) {
    this.logger = logger;
  }

  @Override
  public void info(String message) {
    logger.info(message);
  }

  @Override
  public void error(String message) {
    logger.severe(message);
  }
}
