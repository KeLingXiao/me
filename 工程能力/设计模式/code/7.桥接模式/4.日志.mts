interface Layout {
  format(message: string): string;
}

class TextLayout implements Layout {
  format(message: string) {
    return `[INFO] ${message}`;
  }
}

class JsonLayout implements Layout {
  format(message: string) {
    return JSON.stringify({
      level: "INFO",
      message,
    });
  }
}

abstract class Appender {
  constructor(protected layout: Layout) {}

  abstract append(message: string): void;
}

class ConsoleAppender extends Appender {
  append(message: string): void {
    console.log(this.layout.format(message));
  }
}

class FileAppender extends Appender {
  append(message: string): void {
    fs.appendFileSync("./info.log", this.layout.format(message));
  }
}
