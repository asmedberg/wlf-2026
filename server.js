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
  let switchMap = {
    1: {
      status: true,
      state: true
    },
    2: {
      status: true,
      state: true
    },
    3: {
      status: false,
      state: false
    },
    4: {
      status: true,
      state: true
    },
    5: {
      status: true,
      state: true
    },
    6: {
      status: true,
      state: true
    },
    7: {
      status: true,
      state: true
    },
    8: {
      status: true,
      state: true
    },
    9: {
      status: true,
      state: true
    },
    10: {
      status: true,
      state: false
    },
    11: {
      status: true,
      state: false
    },
    12: {
      status: false,
      state: false
    }
  };

  io.on("connection", socket => {
    console.log("a user connected", socket.id);

    let connectedUserId = socket.id;

    connectedUserMap.set(socket.id, {
      prompts: { one: undefined, two: undefined, three: undefined },
      name: undefined,
      timeStamp: undefined
    });

    // listen for client request for switches
    socket.on("get switches", () => {
      io.to(socket.id).emit("send switches", switchMap);
    });

    // listen for switch toggle from clients
    socket.on("toggle switch", s => {
      const current = switchMap[s];
      current.state = !current.state;
      io.emit("send switches", switchMap);
      console.log("updated switch", current);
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
