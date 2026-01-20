import { createServer } from "http";
import next from "next";
import { Server } from "socket.io";

const hostname = "localhost";
const port = parseInt(process.env.PORT || "3000", 10);
const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handler = app.getRequestHandler();

// Object state management
const TOTAL_OBJECTS = 10;
const objectState = {};
const objects = new Map();

// Initialize objects
for (let i = 1; i <= TOTAL_OBJECTS; i++) {
  objectState[`object${i}`] = {
    occupied: false,
    userId: null,
    touchDesignerConnected: false
  };
}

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

  // Helper function to get current object availability
  function getObjectAvailability() {
    const availability = {};
    for (const [objectId, state] of Object.entries(objectState)) {
      availability[objectId] = {
        occupied: state.occupied,
        available: !state.occupied && state.touchDesignerConnected
      };
    }
    return availability;
  }

  // Broadcast room availability to all clients
  function broadcastObjectAvailability() {
    io.emit("object-availability", getObjectAvailability());
  }

  io.on("connection", socket => {
    console.log("a user connected", socket.id);

    let connectedUserId = socket.id;

    connectedUserMap.set(socket.id, {
      prompts: { one: undefined, two: undefined, three: undefined },
      name: undefined,
      timeStamp: undefined
    });

    /*******************************
     * Object Section
     *******************************/
    // Handle TouchDesigner connection
    socket.on("register-touchdesigner", () => {
      console.log("TouchDesigner registered:", socket.id);
      socket.data.isTouchDesigner = true;

      // Join all objects
      for (let i = 1; i <= TOTAL_OBJECTS; i++) {
        const objectId = `object${i}`;
        socket.join(objectId);
        objectState[objectId].touchDesignerConnected = true;
      }

      // Send confirmation to TouchDesigner
      socket.emit("touchdesigner-registered", {
        objects: Object.keys(objectState)
      });

      broadcastObjectAvailability();
    });

    // Handle regular user requesting room list
    socket.on("get-objects", () => {
      socket.emit("object-availability", getObjectAvailability());
    });

    // Handle user attempting to join an object
    socket.on("join-object", (objectId, callback) => {
      // Validate object exists
      if (!objectState[objectId]) {
        return callback({ success: false, error: "Object does not exist" });
      }

      // Check if user is already in an object
      if (objects.has(socket.id)) {
        return callback({ success: false, error: "You are already in an object" });
      }

      // Check if object is available
      if (objectState[objectId].occupied) {
        return callback({ success: false, error: "Object is occupied" });
      }

      // Check if TouchDesigner is connected to this object
      if (!objectState[objectId].touchDesignerConnected) {
        return callback({ success: false, error: "Object is not ready" });
      }

      // Join the object
      socket.join(objectId);
      objectState[objectId].occupied = true;
      objectState[objectId].userId = socket.id;
      objects.set(socket.id, objectId);

      console.log(`User ${socket.id} joined ${objectId}`);

      // Notify the user
      callback({ success: true, objectId });

      // Notify TouchDesigner about new user in object
      io.to(objectId).emit("user-joined", {
        objectId,
        userId: socket.id
      });

      // Broadcast updated availability
      broadcastObjectAvailability();
    });

    // Handle user leaving a object
    socket.on("leave-object", callback => {
      const objectId = objects.get(socket.id);

      if (!objectId) {
        return callback && callback({ success: false, error: "Not in an object" });
      }

      // Leave the object
      socket.leave(objectId);
      objectState[objectId].occupied = false;
      objectState[objectId].userId = null;
      objects.delete(socket.id);

      console.log(`User ${socket.id} left ${objectId}`);

      // Notify the user
      callback && callback({ success: true });

      // Notify TouchDesigner about user leaving
      io.to(objectId).emit("user-left", {
        objectId,
        userId: socket.id
      });

      // Broadcast updated availability
      broadcastObjectAvailability();
    });

    // Handle messages from user to their object (including TouchDesigner)
    socket.on("user-message", () => {
      const objectId = objects.get(socket.id);

      if (!objectId) {
        return socket.emit("error", { message: "Not in an object" });
      }

      console.log("Message sent from user " + socket.id);

      // Broadcast to everyone in the object except sender
      socket.to(objectId).emit("user-message", {
        objectId,
        userId: socket.id
      });
    });

    // Handle TouchDesigner object initiating and sending message to user
    socket.on("object-message", objectId => {
      // Verify this is TouchDesigner
      if (!socket.data.isTouchDesigner) {
        return socket.emit("error", { message: "Unauthhorized" });
      }

      // Verify object exists
      if (!objectState[objectId]) {
        return socket.emit("error", { message: "Object does not exist" });
      }

      const userId = objectState[objectId].userId;

      // Check if there's a user in the object
      if (!userId || !objectState[objectId].occupied) {
        return socket.emit("error", { message: "No user in object" });
      }

      // Get the user's socket
      const userSocket = io.sockets.sockets.get(userId);

      if (userSocket) {
        console.log(`TouchDesigner ${objectId} started running by ${userId}`);

        // Notify the user they were removed (task completed)
        userSocket.emit("object-running", {
          message: "Running"
        });
      }
    });

    // Handle TouchDesigner completing a task and removing user from object
    socket.on("complete-and-remove-user", objectId => {
      // Verify this is TouchDesigner
      if (!socket.data.isTouchDesigner) {
        return socket.emit("error", { message: "Unauthorized" });
      }

      // Verify object exists
      if (!objectState[objectId]) {
        return socket.emit("error", { message: "Object does not exist" });
      }

      const userId = objectState[objectId].userId;

      // Check if there's a user in the object
      if (!userId || !objectState[objectId].occupied) {
        return socket.emit("error", { message: "No user in object" });
      }

      // Get the user's socket
      const userSocket = io.sockets.sockets.get(userId);

      if (userSocket) {
        // Remove user from object
        userSocket.leave(objectId);
        objectState[objectId].occupied = false;
        objectState[objectId].userId = null;
        objects.delete(userId);

        console.log(`TouchDesigner removed user ${userId} from ${objectId}`);

        // Notify the user they were removed (task completed)
        userSocket.emit("removed-from-object", {
          objectId,
          reason: "task-completed"
        });

        // Notify TouchDesigner of successful removal
        socket.emit("user-removed-success", {
          objectId,
          userId
        });

        // Broadcast updated availability
        broadcastObjectAvailability();
      }
    });

    /*******************************
     * AI Section
     *******************************/
    // listens for ai prompt from form and returns "ok" if received
    socket.on("ai-prompt", (prompts, callback) => {
      //find user by their socket in the map the update name property of value
      let user = connectedUserMap.get(connectedUserId);
      user.prompts.one = prompts.questionOne;
      user.prompts.two = prompts.questionTwo;
      user.prompts.three = prompts.questionThree;
      user.timeStamp = new Date();

      callback({
        status: "ok"
      });

      io.emit("new-prompt", {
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
    socket.on("ai-name", (name, callback) => {
      //find user by their socket in the map the update name property of value
      let user = connectedUserMap.get(connectedUserId);
      user.name = name;

      callback({
        status: "ok"
      });

      io.emit("update-name", { id: connectedUserId, name: user.name });

      console.log(connectedUserMap);
    });

    socket.on("disconnect", reason => {
      console.log("a user disconnected", socket.id, reason);
      // delete user from map using user id
      connectedUserMap.delete(connectedUserId);

      // If TouchDesigner disconnected
      if (socket.data.isTouchDesigner) {
        console.log("TouchDesigner disconnected");

        // Mark all objects as TouchDesigner disconnected
        for (const objectId of Object.keys(objectState)) {
          objectState[objectId].touchDesignerConnected = false;
        }

        broadcastObjectAvailability();
        return;
      }

      // If regular user disconnected, clean up their object
      const objectId = objects.get(socket.id);
      if (objectId) {
        objectState[objectId].occupied = false;
        objectState[objectId].userId = null;
        objects.delete(socket.id);

        // Notify TouchDesigner
        io.to(objectId).emit("user-left", {
          objectId,
          userId: socket.id
        });

        broadcastObjectAvailability();
      }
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
