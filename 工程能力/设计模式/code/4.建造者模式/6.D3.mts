class PathBuilder {
  private commands: string[] = [];
  moveTo(x: number, y: number) {
    this.commands.push(`M${x},${y}`);
    return this;
  }
  lineTo(x: number, y: number) {
    this.commands.push(`L${x},${y}`);
    return this;
  }

  closePath() {
    this.commands.push("Z");
    return this;
  }

  build() {
    return this.commands.join("");
  }
}

const path = new PathBuilder()
  .moveTo(10, 10)
  .lineTo(100, 10)
  .lineTo(100, 100)
  .closePath()
  .build();

console.log(path);

/*
M10,10L100,10L100,100Z
*/
