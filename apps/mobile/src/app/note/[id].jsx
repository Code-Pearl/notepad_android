import { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Share,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ChevronLeft,
  Download,
  Search as SearchIcon,
  ArrowUp,
} from "lucide-react-native";
import { StatusBar } from "expo-status-bar";
import {
  useFonts,
  VictorMono_400Regular,
} from "@expo-google-fonts/victor-mono";

const NOTES_STORAGE_KEY = "@notepad_notes";
const LINE_HEIGHT = 32;

export default function NoteEditorScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [note, setNote] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const saveTimeoutRef = useRef(null);
  const scrollViewRef = useRef(null);
  const textInputRef = useRef(null);
  const [loaded, error] = useFonts({
    VictorMono_400Regular,
  });

  useEffect(() => {
    loadNote();
  }, [id]);

  const loadNote = async () => {
    try {
      const storedNotes = await AsyncStorage.getItem(NOTES_STORAGE_KEY);
      if (storedNotes) {
        const notes = JSON.parse(storedNotes);
        const foundNote = notes.find((n) => n.id === id);
        if (foundNote) {
          setNote(foundNote);
        }
      }
    } catch (err) {
      console.error("Failed to load note:", err);
    }
  };

  const saveNote = async (updatedNote) => {
    try {
      const storedNotes = await AsyncStorage.getItem(NOTES_STORAGE_KEY);
      if (storedNotes) {
        const notes = JSON.parse(storedNotes);
        const noteIndex = notes.findIndex((n) => n.id === id);
        if (noteIndex !== -1) {
          notes[noteIndex] = {
            ...updatedNote,
            updatedAt: new Date().toISOString(),
          };
          await AsyncStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
        }
      }
    } catch (err) {
      console.error("Failed to save note:", err);
    }
  };

  const updateTitle = useCallback(
    (newTitle) => {
      const updatedNote = { ...note, title: newTitle };
      setNote(updatedNote);

      // Clear previous timeout
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      // Save after 500ms of no typing
      saveTimeoutRef.current = setTimeout(() => {
        saveNote(updatedNote);
      }, 500);
    },
    [note],
  );

  const updateContent = useCallback(
    (newContent) => {
      const updatedNote = { ...note, content: newContent };
      setNote(updatedNote);

      // Clear previous timeout
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      // Save after 500ms of no typing
      saveTimeoutRef.current = setTimeout(() => {
        saveNote(updatedNote);
      }, 500);
    },
    [note],
  );

  const handleGoBack = useCallback(async () => {
    // Clear timeout and save immediately before going back
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    if (note) {
      await saveNote(note);
    }
    router.back();
  }, [note, router]);

  const exportAsTxt = useCallback(async () => {
    if (!note) return;

    try {
      const txtContent = `${note.title}\n\n${note.content}`;
      await Share.share({
        message: txtContent,
        title: `${note.title}.txt`,
      });
    } catch (err) {
      Alert.alert("Error", "Failed to export note");
      console.error(err);
    }
  }, [note]);

  const handleScroll = (event) => {
    const scrollY = event.nativeEvent.contentOffset.y;
    setShowScrollTop(scrollY > 300);
  };

  const scrollToTop = () => {
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  if (!loaded && !error) {
    return null;
  }

  if (!note) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#FAFAFA",
        }}
      >
        <Text
          style={{
            fontFamily: "VictorMono_400Regular",
            fontSize: 16,
            color: "#6B7280",
          }}
        >
          Loading...
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#FFFBEB" }}>
      <StatusBar style="dark" />

      {/* Header */}
      <View
        style={{
          backgroundColor: "#FCD34D",
          paddingTop: insets.top + 12,
          paddingBottom: 12,
          paddingHorizontal: 16,
          borderBottomWidth: 1,
          borderBottomColor: "#F59E0B",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <TouchableOpacity onPress={handleGoBack} style={{ padding: 4 }}>
            <ChevronLeft size={28} color="#000" />
          </TouchableOpacity>

          <View style={{ flexDirection: "row", gap: 12 }}>
            <TouchableOpacity
              onPress={() => setShowSearch(!showSearch)}
              style={{ padding: 4 }}
            >
              <SearchIcon size={24} color="#000" />
            </TouchableOpacity>
            <TouchableOpacity onPress={exportAsTxt} style={{ padding: 4 }}>
              <Download size={24} color="#000" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Title input */}
        <TextInput
          value={note.title}
          onChangeText={updateTitle}
          placeholder="Note title"
          style={{
            fontSize: 20,
            fontWeight: "600",
            marginTop: 12,
            fontFamily: "VictorMono_400Regular",
            color: "#000",
          }}
          placeholderTextColor="#6B7280"
        />

        {/* Search bar */}
        {showSearch && (
          <View
            style={{
              marginTop: 12,
              backgroundColor: "white",
              borderRadius: 8,
              paddingHorizontal: 12,
              paddingVertical: 8,
            }}
          >
            <TextInput
              value={searchText}
              onChangeText={setSearchText}
              placeholder="Search in note..."
              style={{
                fontSize: 16,
                fontFamily: "VictorMono_400Regular",
              }}
              placeholderTextColor="#9CA3AF"
            />
          </View>
        )}
      </View>

      {/* Note editor with lines */}
      <ScrollView
        ref={scrollViewRef}
        style={{ flex: 1, backgroundColor: "#FFFBEB" }}
        contentContainerStyle={{
          paddingBottom: insets.bottom + 20,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        <Pressable
          onPress={() => textInputRef.current?.focus()}
          style={{ minHeight: 2000 }}
        >
          {/* Lines background - render behind text */}
          <View
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 3200,
              backgroundColor: "#FFFBEB",
              pointerEvents: "none",
            }}
          >
            {Array.from({ length: 100 }).map((_, i) => (
              <View
                key={i}
                style={{
                  height: LINE_HEIGHT,
                  borderBottomWidth: 1,
                  borderBottomColor: "#E5E7EB",
                }}
              />
            ))}
          </View>

          {/* Text input on top of lines */}
          <TextInput
            ref={textInputRef}
            value={note.content}
            onChangeText={updateContent}
            placeholder="Start writing..."
            multiline
            autoFocus={!note.content}
            style={{
              fontSize: 16,
              lineHeight: LINE_HEIGHT,
              paddingHorizontal: 16,
              paddingTop: 8,
              fontFamily: "VictorMono_400Regular",
              color: "#000",
              minHeight: 2000,
              backgroundColor: "transparent",
            }}
            placeholderTextColor="#9CA3AF"
            textAlignVertical="top"
          />
        </Pressable>
      </ScrollView>

      {/* Scroll to top button */}
      {showScrollTop && (
        <TouchableOpacity
          onPress={scrollToTop}
          style={{
            position: "absolute",
            right: 20,
            bottom: insets.bottom + 20,
            width: 50,
            height: 50,
            borderRadius: 25,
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
          <ArrowUp size={28} color="#000" />
        </TouchableOpacity>
      )}
    </View>
  );
}
