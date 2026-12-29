import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const types = {
  html: "text/html",
  css: "text/css",
  mjs: "text/javascript",
  js: "text/javascript",
  svg: "image/svg+xml",
  txt: "text/plain",
  xml: "application/xml",
  png: "image/png",
};
createServer(async (req, res) => {
  const file = req.url.match(/^\/zodiac-project\/([a-zA-Z.-]*)$/)?.[1] ?? null;
  const name = file === "" ? "index.html" : file;
  const extension = name?.split(".").pop();
  const type = Object.hasOwn(types, extension) && types[extension];
  if (name && type && !name.includes("..")) {
    try {
      const content = await readFile(
        new URL("./site/" + name, import.meta.url),
      );
      res
        .writeHead(200, {
          "Content-Type":
            type + (type === "image/png" ? "" : "; charset=utf-8"),
        })
        .end(content);
      return;
    } catch {}
  }
  res.writeHead(404).end();
}).listen(4173, "127.0.0.1", () =>
  console.log("http://127.0.0.1:4173/zodiac-project/"),
);
