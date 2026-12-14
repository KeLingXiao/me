interface HumanResource {
  getSalary(): number;
}

// 员工
class Employee implements HumanResource {
  constructor(private salary: number) {}

  getSalary(): number {
    return this.salary;
  }
}

// 技术组
class Department implements HumanResource {
  private children: HumanResource[] = [];

  add(employee: HumanResource) {
    this.children.push(employee);
  }

  getSalary(): number {
    return this.children.reduce((total, curEmploy) => {
      return total + curEmploy.getSalary();
    }, 0);
  }
}

const company = new Department();
const technology = new Department();
const frontend = new Department();
const hr = new Department();

frontend.add(new Employee(15000));
frontend.add(new Employee(18000));

technology.add(frontend);
technology.add(new Employee(20000));

hr.add(new Employee(10000));

company.add(technology);
company.add(hr);

console.log(frontend.getSalary()); // 33000
console.log(technology.getSalary()); // 53000
console.log(company.getSalary()); // 63000
