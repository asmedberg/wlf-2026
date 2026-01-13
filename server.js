import { createServer } from "http";
import next from "next";
import { Server } from "socket.io";

const hostname = "localhost";
const port = parseInt(process.env.PORT || "3000", 10);
const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handler = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer(handler);

  // allowEIO3 is required for TouchDesinger compatibility
  const io = new Server(httpServer, {
    allowEIO3: true,
    cors: {
      origin: `http://${hostname}:${port}`,
      methods: ["GET", "POST"]
    }
  });

  io.on("connection", socket => {
    console.log("a user connected", socket.id);

    // listens for ai prompt from form and returns "ok" if received
    socket.on("ai prompt", (prompts, callback) => {
      console.log(prompts);
      callback({
        status: "ok"
      });
    });

    socket.on("ai name", (name, callback) => {
      console.log("Name", name);
      callback({
        status: "ok"
      });
    });

    socket.on("disconnect", reason => {
      console.log("a user disconnected", socket.id, reason);
    });
  });

  httpServer
    .once("error", err => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`> Ready on http://${hostname}:${port}`);
    });

  console.log(`> Server listening at http://${hostname}:${port} as ${dev ? "development" : process.env.NODE_ENV}`);
});
