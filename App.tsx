import { StatusBar } from 'expo-status-bar';
import { Button, StyleSheet, Text, TextInput, View } from 'react-native';
import React, { useState, useEffect } from 'react';
import { SwipeListView } from 'react-native-swipe-list-view';
import {
  firestore,
  collection,
  addDoc,
  MESSAGES,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  deleteDoc,
  doc
} from
  './firebase/Config';

type MessageRow = {
  id: string;
  text: string;
  timestampLabel: string;
};

export default function App(): React.ReactElement {
  const [newMessage, setNewMessage] = useState<string>('');
  const [messages, setMessages] = useState<MessageRow[]>([]);
  useEffect(() => {
    const colRef = collection(firestore, MESSAGES);
    const q = query(colRef, orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snap) => {
      const rows: MessageRow[] = snap.docs.map(d => {
        const data = d.data() as any;
        const text = data.text ?? '';
        const created = data.createdAt?.toDate ?
          data.createdAt.toDate() : data.createdAt ?? null;
        const time = created ? new Date(created).toLocaleString() : 'unknown';
        return { id: d.id, text, timestampLabel: time };
      });
      setMessages(rows);
    }, (err) => {
      console.error('onSnapshot error', err);
    });
    return () => { unsubscribe(); };
  }, []);

  async function handleSend(): Promise<void> {
    if (!newMessage.trim()) return;
    try {
      const colRef = collection(firestore, MESSAGES);
      await addDoc(colRef, {
        text: newMessage,
        createdAt: serverTimestamp(),
      });
      setNewMessage('');
    } catch (err) {
      console.error('Failed to save message', err);
    }
  }

  async function handleDelete(id: string): Promise<void> {
    try {
      const ref = doc(firestore, MESSAGES, id);
      await deleteDoc(ref);
    } catch (err) {
      console.error('Failed to delete message', err);
    }
  }
  return (
    <View style={styles.container}>
      <View style={styles.form}>
        <TextInput
          placeholder='Type here...'
          value={newMessage}
          onChangeText={setNewMessage}
        />
        <Button title='Send' onPress={handleSend} />
      </View>
      <SwipeListView
        style={{ width: '100%', marginTop: 8 }}
        contentContainerStyle={{ paddingBottom: 16 }}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.rowFront}>
            <Text style={styles.messageText}>{item.text}</Text>
            <Text style={styles.metaText}>{item.timestampLabel}</Text>
          </View>
        )}
        renderHiddenItem={({ item }) => (
          <View style={styles.rowBack}>
            <Button title='Delete' color='red' onPress={() => handleDelete(item.id)} />
          </View>
        )}
        rightOpenValue={-90}
        disableRightSwipe
      />
      <StatusBar style="auto" />
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'flex-start',
    margin: 8,
    marginVertical: 40
  },
  form: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 16,
  },
  rowFront: {
    backgroundColor: '#f7f7f7',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e1e1e1'
  },
  rowBack: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  messageText: {
    fontSize: 16,
    marginBottom: 4
  },
  metaText: {
    fontSize: 12,
    color: '#666'
  }
});