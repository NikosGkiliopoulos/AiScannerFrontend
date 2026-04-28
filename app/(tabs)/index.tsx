import { useState } from 'react';
import {
  StyleSheet, Text, View, Pressable, Image,
  Alert, ActivityIndicator, SafeAreaView, StatusBar
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Speech from 'expo-speech';

const LANGUAGES = [
  { code: 'en', label: 'EN', flag: '🇬🇧' },
  { code: 'el', label: 'EL', flag: '🇬🇷' },
  { code: 'de', label: 'DE', flag: '🇩🇪' },
];

export default function Index() {
  const [imageUri, setImageUri]     = useState(null);
  const [base64Data, setBase64Data] = useState(null);
  const [result, setResult]         = useState(null);
  const [loading, setLoading]       = useState(false);
  const [language, setLanguage]     = useState('el');

  const takePhoto = async () => {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) {
      Alert.alert('Προσοχή!', 'Χρειαζόμαστε πρόσβαση στην κάμερα.');
      return;
    }
    const pickerResult = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
      base64: true,
    });
    if (!pickerResult.canceled) {
      setImageUri(pickerResult.assets[0].uri);
      setBase64Data(pickerResult.assets[0].base64);
      setResult(null);
    }
  };

  const sendToAI = async () => {
    if (!base64Data) return;
    setLoading(true);
    try {
      const response = await fetch('http://192.168.1.88:5000/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_base64: base64Data, target_language: language }),
      });
      const data = await response.json();
      if (data.status === 'success') {
        setResult(data.object_detected_translated);
      } else {
        Alert.alert('Λάθος AI', data.error || 'Κάτι πήγε στραβά');
      }
    } catch (error) {
      Alert.alert('Σφάλμα', 'Δεν βρέθηκε ο Python Server. Τρέχει στο PyCharm;');
    } finally {
      setLoading(false);
    }
  };

  const speakResult = () => {
    if (!result) return;
    
    Speech.stop(); 
    
    Speech.speak(result, {
      language: language, 
      pitch: 1.0,
      rate: 0.9, 
    });
  };

  // ΝΕΑ ΣΥΝΑΡΤΗΣΗ: Καθαρίζει την οθόνη για νέα σάρωση
  const resetApp = () => {
    setImageUri(null);
    setBase64Data(null);
    setResult(null);
    Speech.stop();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0a0f" />

      <View style={styles.container}>

        {/* ── Header ── */}
        <View style={styles.header}>
          <Text style={styles.title}>
            AI <Text style={styles.titleAccent}>Scanner</Text>
          </Text>
          <Text style={styles.subtitle}>Powered by Claude</Text>
        </View>

        {/* ── Language picker ── */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Γλώσσα μετάφρασης</Text>
          <View style={styles.langRow}>
            {LANGUAGES.map(({ code, label, flag }) => (
              <Pressable
                key={code}
                style={[styles.langBtn, language === code && styles.langBtnActive]}
                onPress={() => setLanguage(code)}
              >
                <Text style={[styles.langText, language === code && styles.langTextActive]}>
                  {flag}  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* ── Scan area ── */}
        <View style={styles.scanArea}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.preview} />
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.placeholderIcon}>📷</Text>
              <Text style={styles.placeholderText}>Δεν έχει επιλεγεί εικόνα</Text>
            </View>
          )}
          <Pressable style={styles.scanBtn} onPress={takePhoto}>
            <Text style={styles.scanBtnText}>📸  Σάρωση Αντικειμένου</Text>
          </Pressable>
        </View>

        {/* ── Send button (Κρύβεται όταν υπάρχει αποτέλεσμα) ── */}
        {imageUri && !result && (
          <Pressable
            style={[styles.sendBtn, loading && styles.sendBtnDisabled]}
            onPress={sendToAI}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color="#a78bfa" />
              : <Text style={styles.sendBtnText}>🚀  Αποστολή στο AI</Text>
            }
          </Pressable>
        )}

        {/* ── Result ── */}
        {result && (
          <View style={styles.resultCard}>
            <View style={styles.resultIcon}>
              <Text style={{ fontSize: 18 }}>✨</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.resultLabel}>Αποτέλεσμα</Text>
              <Text style={styles.resultValue}>{result}</Text>
            </View>
            <Pressable style={styles.speakBtn} onPress={speakResult}>
              <Text style={{ fontSize: 22 }}>🔊</Text>
            </Pressable>
          </View>
        )}

        {/* ── Reset Button (Εμφανίζεται μόνο όταν υπάρχει αποτέλεσμα) ── */}
        {result && (
          <Pressable style={styles.resetBtn} onPress={resetApp}>
            <Text style={styles.resetBtnText}>🔄  Νέα Σάρωση</Text>
          </Pressable>
        )}

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 20,
  },

  /* Header */
  header: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  title: {
    fontFamily: 'System',
    fontSize: 34,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  titleAccent: {
    color: '#a78bfa',
  },
  subtitle: {
    fontSize: 12,
    color: '#4a4a6a',
    fontWeight: '500',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginTop: 2,
  },

  /* Section */
  section: {
    gap: 10,
  },
  sectionLabel: {
    fontSize: 11,
    color: '#5a5a7a',
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },

  /* Language buttons */
  langRow: {
    flexDirection: 'row',
    gap: 10,
  },
  langBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1e1e30',
    backgroundColor: '#111124',
    alignItems: 'center',
  },
  langBtnActive: {
    backgroundColor: 'rgba(109,106,255,0.12)',
    borderColor: '#6d6aff',
  },
  langText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4a4a6a',
  },
  langTextActive: {
    color: '#a78bfa',
  },

  /* Scan area */
  scanArea: {
    backgroundColor: '#111124',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#1e1e30',
    padding: 18,
    gap: 16,
    alignItems: 'center',
  },
  placeholder: {
    width: '100%',
    height: 200,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#2a2a4a',
    borderStyle: 'dashed',
    backgroundColor: '#0a0a18',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  placeholderIcon: {
    fontSize: 36,
    opacity: 0.3,
  },
  placeholderText: {
    fontSize: 13,
    color: '#3a3a5a',
    fontWeight: '400',
  },
  preview: {
    width: '100%',
    height: 220,
    borderRadius: 14,
  },
  scanBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#6d6aff',
    alignItems: 'center',
  },
  scanBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  /* Send button */
  sendBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2a2a40',
    backgroundColor: '#111124',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
  sendBtnText: {
    color: '#a78bfa',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  /* Result card */
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: 'rgba(167,139,250,0.07)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(109,106,255,0.25)',
    padding: 16,
  },
  resultIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#6d6aff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultLabel: {
    fontSize: 10,
    color: '#5a5a7a',
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '600',
  },
  resultValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#e8e8ff',
    marginTop: 2,
  },
  speakBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(109,106,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Reset button (ΝΕΟ) */
  resetBtn: {
    marginTop: 5,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtnText: {
    color: '#5a5a7a',
    fontSize: 14,
    fontWeight: '600',
  },
});