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
  let switchMap = new Map();

  io.on("connection", socket => {
    console.log("a user connected", socket.id);

    let connectedUserId = socket.id;

    connectedUserMap.set(socket.id, {
      prompts: { one: undefined, two: undefined, three: undefined },
      name: undefined,
      timeStamp: undefined
    });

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

      io.emit("new prompt", {
        id: connectedUserId,
        first: user.prompts.one,
        second: user.prompts.two,
        third: user.prompts.three,
        name: user.name,
        timestamp: user.timeStamp
      });

      console.log(connectedUserMap);
    });

    // listerns for user name for ai experience
    socket.on("ai name", (name, callback) => {
      //find user by their socket in the map the update name property of value
      let user = connectedUserMap.get(connectedUserId);
      user.name = name;

      callback({
        status: "ok"
      });

      io.emit("update name", { id: connectedUserId, name: user.name });

      console.log(connectedUserMap);
    });

    //listen for msg from TouchDesigner
    socket.on("init switches", switches => {
      switches.forEach(s => {
        switchMap.set(s.name, { status: s.status, state: s.state });
      });
      console.log("init switch", switchMap);
      socket.emit("send switches", switchMap);
    });

    // listen for client request for switches
    socket.on("get switches", () => {
      const serialized = [...switchMap.entries()];
      io.to(socket.id).emit("send switches", serialized);
    });

    // listen for switch toggle from clients
    socket.on("toggle switch", s => {
      const current = switchMap.get(s.switch);
      current.state = s.state;
      // serialize switch map and send to clients
      const serialized = [...switchMap.entries()];
      io.emit("send switches", serialized);
      // send switch key and state value to TD
      io.emit("toggle button", { switch: s.switch, state: current.state });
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
