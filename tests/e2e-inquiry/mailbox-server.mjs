// Stands in for Resend: POST stores an email, GET lists them, DELETE empties the box.
// Usage: node mailbox-server.mjs <port>
import { createServer } from "node:http";
import { json } from "node:stream/consumers";

let mails = [];

createServer(async (request, response) => {
  if (request.method === "POST") mails.push(await json(request));
  if (request.method === "DELETE") mails = [];
  response.setHeader("Content-Type", "application/json");
  response.end(JSON.stringify(request.method === "GET" ? mails : { id: "fake" }));
}).listen(Number(process.argv[2]), "127.0.0.1");
