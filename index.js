const express = require('express');
const app = express();
const http = require('http');
const server = http.createServer(app);
const socketio = require('socket.io');
// const io = socketio(server);
const io = socketio(server, {
  cors: {
    origin: "*",
  },
});

const { addUser, removeUser, getUser, getUsersInRoom } = require('./users');

const PORT = process.env.PORT || 5000;
const router = require('./router');
app.use(router);

io.on('connection', (socket) => {
  // console.log('We have a new connection!!!', socket);

  socket.on('join', ({ name, room }, callback) => {
    console.log(name, room);
    const { error, user } = addUser({ id: socket.id, name, room });

    if(error) return callback(error);

    // tells user to joined in chat
    socket.emit('message', { user: 'admin', text: `${user.name}, welcome to the room ${user.room}` });
    
    // tells everyone in room to joined in chat
    socket.broadcast.to(user.room).emit('message', {
      user: 'admin',
      text: `${user.name}, has joined!`
    });

    socket.join(user.room);
    io.to(user.room).emit('roomData', {room: user.room, users: getUsersInRoom(user.room)})
    callback();
  })

  socket.on('sendMessage', (message, callback) => {
    console.log(message);
    const user = getUser(socket.id);

    io.to(user.room).emit('message', { user: user.name, text: message});
    io.to(user.room).emit('roomData', { room: user.room, users: getUsersInRoom(user.room)});

    callback();
  });

  socket.on('disconnect', () => {
    console.log('User had left!!!');
  })
});

server.listen(PORT, () => {
    console.log(`Server has started on port.. ${PORT}`)
});