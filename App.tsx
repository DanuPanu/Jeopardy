import React, { useState } from 'react';
import { View, Text, Button, TextInput, StyleSheet } from 'react-native';
import GameScreen from './Gamescreen';
import { socket } from './socket';

type Screen = 'Home' | 'Game';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('Home');
  const [roomId, setRoomId] = useState('');
  const [playerName, setPlayerName] = useState('');

  const [gameProps, setGameProps] = useState<{ roomId: string; playerName: string } | null>(null);

  const createRoom = () => {
    const newRoomId = Math.random().toString(36).substring(2, 7).toUpperCase();

    socket.emit('create-room', { roomId: newRoomId, playerName });

    setGameProps({ roomId: newRoomId, playerName });
    setCurrentScreen('Game');
  };

  const joinRoom = () => {
    if (roomId.trim() === '') return;

    socket.emit('join-room', { roomId, playerName }, (success: boolean, message?: string) => {
      if (!success) {
        alert(message || 'Huoneeseen liittyminen epäonnistui.');
        return;
      }
      setGameProps({ roomId, playerName });
      setCurrentScreen('Game');
    });

  };


  if (currentScreen === 'Game' && gameProps) {
    return <GameScreen roomId={gameProps.roomId} playerName={gameProps.playerName} goBack={() => setCurrentScreen('Home')} />;
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Jeopardy!</Text>
  
      <TextInput
        style={styles.input}
        placeholder="Nimesi"
        value={playerName}
        onChangeText={setPlayerName}
      />
  
      {/* Napit vierekkäin */}
      <View style={styles.buttonRow}>
        <Button title="Luo uusi huone" onPress={createRoom} />
        <View style={{ width: 10 }} /> {/* pieni väli nappien väliin */}
        <Button title="Liity huoneeseen" onPress={joinRoom} />
      </View>
  
      <Text style={{ marginVertical: 10 }}>tai liity olemassa olevaan huoneeseen:</Text>
  
      <TextInput
        style={styles.input}
        placeholder="Huoneen ID"
        value={roomId}
        onChangeText={setRoomId}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 40,         // suurempi fontti
    fontWeight: 'bold',
    marginVertical: 60,
    textAlign: 'center',   // keskitetty yläreunaan
    top: 20
  },
  input: {
    borderWidth: 1,
    borderColor: '#888',
    borderRadius: 5,
    width: '80%',
    padding: 10,
    marginBottom: 10,
  },
  buttonRow: {
    flexDirection: 'row',   // napit vierekkäin
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
});
