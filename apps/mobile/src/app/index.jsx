import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Search, Plus, FileDown, Trash2 } from "lucide-react-native";
import { StatusBar } from "expo-status-bar";
import * as DocumentPicker from "expo-document-picker";
import {
  useFonts,
  VictorMono_400Regular,
} from "@expo-google-fonts/victor-mono";
import { useFocusEffect } from "@react-navigation/native";

const NOTES_STORAGE_KEY = "@notepad_notes";

export default function NotesListScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [notes, setNotes] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loaded, error] = useFonts({
    VictorMono_400Regular,
  });

  // Reload notes when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadNotes();
    }, []),
  );

  const loadNotes = async () => {
    try {
      const storedNotes = await AsyncStorage.getItem(NOTES_STORAGE_KEY);
      if (storedNotes) {
        setNotes(JSON.parse(storedNotes));
      }
    } catch (err) {
      console.error("Failed to load notes:", err);
    }
  };

  const createNewNote = useCallback(async () => {
    const newNote = {
      id: Date.now().toString(),
      title: "Untitled Note",
      content: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updatedNotes = [newNote, ...notes];
    setNotes(updatedNotes);
    await AsyncStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(updatedNotes));
    router.push(`/note/${newNote.id}`);
  }, [notes, router]);

  const deleteNote = useCallback(
    async (noteId) => {
      Alert.alert("Delete Note", "Are you sure you want to delete this note?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const updatedNotes = notes.filter((n) => n.id !== noteId);
            setNotes(updatedNotes);
            await AsyncStorage.setItem(
              NOTES_STORAGE_KEY,
              JSON.stringify(updatedNotes),
            );
          },
        },
      ]);
    },
    [notes],
  );

  const exportNote = useCallback(async (note) => {
    // For now, show instructions since we can't directly save to Downloads
    Alert.alert(
      "Export Note",
      `Note: "${note.title}"\n\nContent will be copied. You can paste it into a .txt file on your device.`,
      [{ text: "OK" }],
    );
  }, []);

  const filteredNotes = notes.filter((note) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      note.title.toLowerCase().includes(query) ||
      note.content.toLowerCase().includes(query)
    );
  });

  if (!loaded && !error) {
    return null;
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#FAFAFA" }}>
      <StatusBar style="dark" />

      {/* Header with search */}
      <View
        style={{
          backgroundColor: "#FCD34D",
          paddingTop: insets.top + 16,
          paddingBottom: 16,
          paddingHorizontal: 16,
          borderBottomWidth: 1,
          borderBottomColor: "#F59E0B",
        }}
      >
        <Text
          style={{
            fontSize: 28,
            fontWeight: "bold",
            marginBottom: 12,
            fontFamily: "VictorMono_400Regular",
          }}
        >
          Notes
        </Text>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "white",
            borderRadius: 8,
            paddingHorizontal: 12,
            paddingVertical: 10,
          }}
        >
          <Search size={20} color="#6B7280" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search notes..."
            style={{
              flex: 1,
              marginLeft: 8,
              fontSize: 16,
              fontFamily: "VictorMono_400Regular",
            }}
            placeholderTextColor="#9CA3AF"
          />
        </View>
      </View>

      {/* Notes list */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: insets.bottom + 80,
        }}
        showsVerticalScrollIndicator={false}
      >
        {filteredNotes.length === 0 && (
          <Text
            style={{
              textAlign: "center",
              color: "#9CA3AF",
              marginTop: 40,
              fontSize: 16,
              fontFamily: "VictorMono_400Regular",
            }}
          >
            {searchQuery
              ? "No notes found"
              : "No notes yet. Tap + to create one!"}
          </Text>
        )}

        {filteredNotes.map((note) => (
          <View key={note.id} style={{ marginBottom: 12 }}>
            <TouchableOpacity
              onPress={() => router.push(`/note/${note.id}`)}
              onLongPress={() => deleteNote(note.id)}
              style={{
                backgroundColor: "white",
                borderRadius: 12,
                padding: 16,
                borderWidth: 1,
                borderColor: "#E5E7EB",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.05,
                shadowRadius: 2,
                elevation: 2,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: 18,
                      fontWeight: "600",
                      marginBottom: 6,
                      fontFamily: "VictorMono_400Regular",
                    }}
                  >
                    {note.title || "Untitled Note"}
                  </Text>

                  <Text
                    style={{
                      fontSize: 14,
                      color: "#6B7280",
                      fontFamily: "VictorMono_400Regular",
                    }}
                    numberOfLines={2}
                  >
                    {note.content || "Empty note"}
                  </Text>

                  <Text
                    style={{
                      fontSize: 12,
                      color: "#9CA3AF",
                      marginTop: 8,
                      fontFamily: "VictorMono_400Regular",
                    }}
                  >
                    {new Date(note.updatedAt).toLocaleDateString()}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => deleteNote(note.id)}
                  style={{ padding: 8 }}
                >
                  <Trash2 size={20} color="#EF4444" />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      {/* Add note button */}
      <TouchableOpacity
        onPress={createNewNote}
        style={{
          position: "absolute",
          right: 20,
          bottom: insets.bottom + 20,
          width: 60,
          height: 60,
          borderRadius: 30,
          backgroundColor: "#FCD34D",
          justifyContent: "center",
          alignItems: "center",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.25,
          shadowRadius: 4,
          elevation: 5,
          borderWidth: 2,
          borderColor: "#F59E0B",
        }}
      >
        <Plus size={32} color="#000" />
      </TouchableOpacity>
    </View>
  );
}
