import { Server } from 'socket.io';

interface Room {
  id: string;
  players: { id: string; name: string }[];
  buzzedPlayer?: string | null;
  ownerId: string;
}

const rooms: Record<string, Room> = {}; // tallennetaan aktiiviset huoneet

const io = new Server({
  cors: {
    origin: '*',
    methods: ["GET", "POST"]
  }
});

io.on('connection', (socket) => {
  console.log(`connect: ${socket.id}`);

  // Pelaaja yrittää liittyä huoneeseen
  socket.on('join-room', ({ roomId, playerName }, callback) => {
    const room = rooms[roomId];
    if (!room) {
      callback(false, 'Huonetta ei löydy.');
      return;
    }

  // Luo uusi pelaaja
  const newPlayer = { id: socket.id, name: playerName };
  room.players.push(newPlayer);

  socket.join(roomId);
  callback(true);

  // Lähetetään lista kaikille huoneessa oleville (mukaan lukien liittyvä)
  io.to(roomId).emit('update-players', room.players.map(p => p.name));
});

// Luodaan uusi huone
socket.on('create-room', ({ roomId, playerName }: { roomId: string; playerName: string }) => {
  rooms[roomId] = { id: roomId, players: [{ id: socket.id, name: playerName }], ownerId: socket.id };
  socket.join(roomId);
  io.to(roomId).emit('update-players', rooms[roomId].players.map(p => p.name));
  socket.emit('room-owner', socket.id);
});

// Pelaaja haluaa lähteä huoneesta
socket.on('leave-room', ({ roomId }: { roomId: string }) => {
  const room = rooms[roomId];
  if (!room) return;

  const index = room.players.findIndex(p => p.id === socket.id);
  if (index !== -1) {
    const leavingPlayer = room.players.splice(index, 1)[0];
    io.to(roomId).emit('update-players', room.players.map(p => p.name));
    io.to(roomId).emit('player-left', leavingPlayer.name);
  }

  // Jos huone tyhjä, poistetaan se
  if (room.players.length === 0) {
    delete rooms[roomId];
    console.log(`Huone ${roomId} suljettu (tyhjä)`);
  }
});

socket.on('buzz', (playerName: string) => {
  // Hae pelaajan huone
  const room = Object.values(rooms).find(r => r.players.some(p => p.id === socket.id));
  if (!room) return;

  // Jos kukaan ei ole vielä painanut buzzia
  if (!room.buzzedPlayer) {
    room.buzzedPlayer = playerName;
    io.to(room.id).emit('player-buzzed', playerName);

    // Reset 5 sekunnin kuluttua
    setTimeout(() => {
      room.buzzedPlayer = null;
      io.to(room.id).emit('buzz-reset');
    }, 5000);
  }
});


// Pelaaja disconnectaa
socket.on('disconnect', () => {
  console.log(`disconnect: ${socket.id}`);

  // Käydään läpi kaikki huoneet ja poistetaan pelaaja, jos hän oli jossain
  for (const roomId in rooms) {
    const room = rooms[roomId];
    const index = room.players.findIndex(p => p.id === socket.id);
    if (index !== -1) {
      room.players.splice(index, 1);
      io.to(roomId).emit('update-players', room.players.map(p => p.name));
      io.to(roomId).emit('player-left', socket.id);
    }

    // Jos huone tyhjä, poistetaan se
    if (room.players.length === 0) {
      delete rooms[roomId];
      console.log(`Huone ${roomId} suljettu (tyhjä)`);
    }
  }
});
});

io.listen(3000);
console.log('Socket server running on port 3000');
