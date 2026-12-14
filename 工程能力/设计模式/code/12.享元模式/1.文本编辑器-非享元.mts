import { type TextStyle } from "./0.struct.mts";

class TextCharacter {
  constructor(
    public char: string,
    public style: TextStyle,
  ) {}
}

class Editor {
  private characters: TextCharacter[] = [];

  append(text: string, style: TextStyle) {
    for (const char of text) {
      this.characters.push(new TextCharacter(char, { ...style }));
    }
  }

  getCharacters() {
    return this.characters;
  }
}

const editor = new Editor();

editor.append("Hello World", {
  font: "Arial",
  size: 16,
  color: "#000000",
  bold: false,
});

const chars = editor.getCharacters();

console.log(chars);

console.log(chars[0].style === chars[1].style); // false

/*
[
  TextCharacter {
    char: 'H',
    style: { font: 'Arial', size: 16, color: '#000000', bold: false }
  },
  TextCharacter {
    char: 'e',
    style: { font: 'Arial', size: 16, color: '#000000', bold: false }
  },
  TextCharacter {
    char: 'l',
    style: { font: 'Arial', size: 16, color: '#000000', bold: false }
  },
  TextCharacter {
    char: 'l',
    style: { font: 'Arial', size: 16, color: '#000000', bold: false }
  },
  TextCharacter {
    char: 'o',
    style: { font: 'Arial', size: 16, color: '#000000', bold: false }
  },
  TextCharacter {
    char: ' ',
    style: { font: 'Arial', size: 16, color: '#000000', bold: false }
  },
  TextCharacter {
    char: 'W',
    style: { font: 'Arial', size: 16, color: '#000000', bold: false }
  },
  TextCharacter {
    char: 'o',
    style: { font: 'Arial', size: 16, color: '#000000', bold: false }
  },
  TextCharacter {
    char: 'r',
    style: { font: 'Arial', size: 16, color: '#000000', bold: false }
  },
  TextCharacter {
    char: 'l',
    style: { font: 'Arial', size: 16, color: '#000000', bold: false }
  },
  TextCharacter {
    char: 'd',
    style: { font: 'Arial', size: 16, color: '#000000', bold: false }
  }
]
*/
