import { PlaywrightWebBaseLoader } from "@langchain/community/document_loaders/web/playwright";

const loader = new PlaywrightWebBaseLoader("https://www.bilibili.com/", {
  launchOptions: {
    headless: true,
  },
  gotoOptions: {
    waitUntil: "domcontentloaded",
  },
  async evaluate(page) {
    return page.locator("body").innerText();
  },
});

const documents = await loader.load();

console.dir(documents, { depth: null });
