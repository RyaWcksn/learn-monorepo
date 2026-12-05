import { createServer } from "./app";
import { migrate } from "./db";

await migrate();
const server = createServer();
console.log(`API listening on ${server.url}`);
