import React, { useEffect, useState } from 'react';
import { View, Text, Button, StyleSheet, TouchableOpacity } from 'react-native';
import { socket } from './socket';

interface GameScreenProps {
    roomId: string;
    playerName: string;
    goBack: () => void;
}

export default function GameScreen({ roomId, playerName, goBack }: GameScreenProps) {
    const [buzzedPlayer, setBuzzedPlayer] = useState<string | null>(null);
    const [players, setPlayers] = useState<string[]>([]);
    const [ownerId, setOwnerId] = useState<string | null>(null);

    useEffect(() => {
        socket.on('new-question', (q: string) => {
            setBuzzedPlayer(null);
        });
        socket.on('update-players', (playerList: string[]) => {
            setPlayers(playerList);
        });
        socket.on('room-owner', (id: string) => setOwnerId(id));

        socket.on('player-buzzed', (player: string) => setBuzzedPlayer(player));
        socket.on('buzz-reset', () => setBuzzedPlayer(null));

        return () => {
            socket.off('new-question');
            socket.off('player-buzzed');
            socket.off('buzz-reset');
            socket.off('update-players');
            socket.off('room-owner');
        };
    }, []);

    const amIOwner = socket.id === ownerId;

    const handleNextQuestion = () => {
        socket.emit('next-question');
    };

    const handleBuzz = () => {
        socket.emit('buzz', playerName);
    };

    return (
        <View style={styles.container}>

            {amIOwner && (
                <View style={{ marginVertical: 20 }}>
                    <Text style={{ fontSize: 18, fontWeight: 'bold' }}>Pelaajat huoneessa:</Text>
                    {players.map((p) => (
                        <Text key={p} style={{ fontSize: 16 }}>{p}</Text>
                    ))}
                </View>
            )}

            <TouchableOpacity
                onPress={handleBuzz}
                disabled={!!buzzedPlayer} // ei voi painaa jos joku on buzzannut
                style={{
                    padding: 12,
                    borderRadius: 8,
                    backgroundColor: buzzedPlayer
                        ? buzzedPlayer === playerName
                            ? 'green' // itse buzzasi
                            : 'red'   // joku muu buzzasi
                        : '#2196F3', // ei vielä buzzattu
                    opacity: buzzedPlayer && buzzedPlayer !== playerName ? 0.7 : 1,
                }}
            >
                <Text style={{ color: 'white', fontWeight: 'bold', textAlign: 'center' }}>
                    Buzz!
                </Text>
            </TouchableOpacity>

            <Text style={{ fontSize: 20, marginBottom: 20 }}>Huone: {roomId}</Text>

            <View style={{ marginTop: 20 }}>
                <Button title="Palaa etusivulle" onPress={() => {
                    socket.emit('leave-room', { roomId });
                    goBack();
                }} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { backgroundColor: '#fff', flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }
});
