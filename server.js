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

  let connectedUserMap = new Map();

  io.on("connection", socket => {
    console.log("a user connected", socket.id);

    let connectedUserId = socket.id;

    connectedUserMap.set(socket.id, {
      prompts: { one: undefined, two: undefined, three: undefined },
      name: undefined,
      timeStamp: undefined
    });

    console.log(connectedUserMap);

    // listens for ai prompt from form and returns "ok" if received
    socket.on("ai prompt", (prompts, callback) => {
      //find user by their socket in the map the update name property of value
      let user = connectedUserMap.get(connectedUserId);
      user.prompts.one = prompts.questionOne;
      user.prompts.two = prompts.questionTwo;
      user.prompts.three = prompts.questionThree;
      user.timeStamp = new Date();

      callback({
        status: "ok"
      });

      console.log(connectedUserMap);
    });

    socket.on("ai name", (name, callback) => {
      //find user by their socket in the map the update name property of value
      let user = connectedUserMap.get(connectedUserId);
      user.name = name;

      callback({
        status: "ok"
      });

      console.log(connectedUserMap);
    });

    socket.on("disconnect", reason => {
      console.log("a user disconnected", socket.id, reason);
      // delete user from map using user id
      connectedUserMap.delete(connectedUserId);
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
