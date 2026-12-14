import { type TextStyle } from "./0.struct.mts";

type TextStyleImmutable = Readonly<TextStyle>;

// 享元工厂
class TextStyleFactory {
  private static styles = new Map<string, TextStyleImmutable>();

  static get(style: TextStyleImmutable) {
    const key = JSON.stringify([
      style.font,
      style.size,
      style.color,
      style.bold,
    ]);

    let sharedStyle = this.styles.get(key);

    if (!sharedStyle) {
      sharedStyle = Object.freeze({ ...style });
      this.styles.set(key, sharedStyle);
    }

    return sharedStyle;
  }

  static count() {
    return this.styles.size;
  }
}

// 业务对象
class TextCharacter {
  constructor(
    public char: string,
    public style: TextStyleImmutable,
  ) {}

  // 保存状态
  setStyle(style: TextStyleImmutable) {
    this.style = TextStyleFactory.get(style);
  }
}

// 编辑器
class Editor {
  private characters: TextCharacter[] = [];

  append(text: string, style: TextStyle) {
    // 获取共享对象
    const sharedStyle = TextStyleFactory.get(style);

    for (const char of text) {
      this.characters.push(new TextCharacter(char, sharedStyle));
    }
  }

  getCharacters() {
    return this.characters;
  }
}

const editor = new Editor();

const style = {
  font: "Arial",
  size: 16,
  color: "#000000",
  bold: false,
};

editor.append("Hello World", style);
editor.append("Flyweight Pattern", style);

const chars = editor.getCharacters();

console.log(chars[0].style === chars[1].style); // true

console.log(TextStyleFactory.count()); // 1
