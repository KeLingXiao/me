import { z } from "zod";
import { model } from "./01-model.mts";
import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync("./crm.db");
db.exec(`
  CREATE TABLE IF NOT EXISTS customer (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    company TEXT NOT NULL,
    position TEXT,
    requirement TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

// 客户信息
const customerSchema = z.object({
  name: z.string().describe("客户姓名"),
  company: z.string().describe("公司名称"),
  position: z.string().nullable().describe("职位，未知则为 null"),
  requirement: z.string().nullable().describe("客户需求"),
});

type Customer = z.infer<typeof customerSchema>;

const schema = z.object({
  customers: z.array(customerSchema),
});

const modelWithTool = model.bindTools(
  [
    {
      name: "extract_customers",
      description: "从用户输入中提取客户信息",
      schema,
    },
  ],
  {
    tool_choice: "auto",
  },
);

const response = await modelWithTool.invoke(`
  请提取以下客户信息，并调用 extract_customers 工具返回结果。
  未知字段使用 null，不要编造信息。

  今天联系了腾讯科技的张明，他是技术负责人，
  想采购企业知识库系统。
  另外远航网络的李华也对产品感兴趣。
`);

const toolCall = response.tool_calls?.find(
  (call) => call.name === "extract_customers",
);

if (!toolCall) {
  console.log(response.invalid_tool_calls);
  throw new Error("模型未返回有效的工具调用");
}

const result = schema.parse(toolCall.args);

console.table(result.customers);

saveCustomers(result.customers);

function saveCustomers(customers: Customer[]) {
  const insert = db.prepare(`
     INSERT INTO customer
       (name, company, position, requirement)
     VALUES (?, ?, ?, ?)
   `);
  db.exec("BEGIN");

  try {
    for (const customer of customers) {
      insert.run(
        customer.name,
        customer.company,
        customer.position,
        customer.requirement,
      );
    }

    db.exec("COMMIT");

    return customers.length;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  } finally {
    db.close();
  }
}

/*
┌─────────┬────────┬────────────┬──────────────┬──────────────────────┐
│ (index) │ name   │ company    │ position     │ requirement          │
├─────────┼────────┼────────────┼──────────────┼──────────────────────┤
│ 0       │ '张明' │ '腾讯科技' │ '技术负责人' │ '采购企业知识库系统' │
│ 1       │ '李华' │ '远航网络' │ null         │ '对产品感兴趣'       │
└─────────┴────────┴────────────┴──────────────┴──────────────────────┘
*/
