// import * as THREE from "three";

class Object3D {
  private children: Object3D[] = [];

  constructor(public name: string) {}

  add(node: Object3D): void {
    this.children.push(node);
  }

  traverse(callback: (node: Object3D) => void): void {
    callback(this);

    for (const child of this.children) {
      child.traverse(callback);
    }
  }
}

class Mesh extends Object3D {}

class Group extends Object3D {}

const car = new Group("car");
const wheels = new Group("wheels");

wheels.add(new Mesh("wheel-1"));
wheels.add(new Mesh("wheel-2"));

car.add(new Mesh("body"));
car.add(wheels);

car.traverse((node) => {
  console.log(node.name);
});
