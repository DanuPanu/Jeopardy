import ioClient from "socket.io-client";

// socket-instanssi, tyyppi annetaan any:llä, toimii autocompletionin kanssa
export const socket = ioClient("http://192.168.68.109:3000");
