import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  ScrollView,
  Animated,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import {useNavigation} from '@react-navigation/native';
import {uploadService} from '../services/api';

const COLORS = {
  primary: '#FF6B35',
  primaryLight: '#FFF0EB',
  background: '#F8FAFC',
  white: '#FFFFFF',
  text: '#1F2937',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  warningLight: '#FEF3C7',
};

// Icons
const ICONS = {
  camera: require('../assets/icons/ikon_camera.png'),
  gallery: require('../assets/icons/ikon_gallery.png'),
  image: require('../assets/icons/ikon_image_update.png'),
  upload: require('../assets/icons/ikon_upload.png'),
  search: require('../assets/icons/ikon_search.png'),
  chef: require('../assets/icons/ikon_chef.png'),
  sparkle: require('../assets/icons/ikon_sparkle.png'),
  lightbulb: require('../assets/icons/ikon_lightbulb.png'),
};

// Loading messages untuk animasi (sesuai estimasi 8-10 detik)
// Detik 0-3: Upload | Detik 3-6: Deteksi | Detik 6-9: Meracik | Detik 9++: Sedikit lagi (sticky)
const LOADING_MESSAGES = [
  {text: 'Mengupload gambar...', icon: 'upload'},
  {text: 'Mendeteksi bahan...', icon: 'search'},
  {text: 'Chef sedang meracik resep...', icon: 'chef'},
  {text: 'Sedikit lagi...', icon: 'sparkle'},
];

const CameraScreen = () => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);
  const navigation = useNavigation();
  
  // Animation
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const pulseAnimationRef = useRef(null);

  // Rotate loading messages dengan "Sticky End" (tidak looping)
  useEffect(() => {
    let interval;
    
    if (loading) {
      // Reset ke awal
      setLoadingMessageIndex(0);
      fadeAnim.setValue(1);
      scaleAnim.setValue(1);
      
      // Pulse animation untuk icon
      pulseAnimationRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(scaleAnim, {
            toValue: 1.1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      );
      pulseAnimationRef.current.start();
      
      // Interval 3 detik untuk ganti pesan
      interval = setInterval(() => {
        // Fade out
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start(() => {
          // Change message dengan logika "Sticky End" (tidak looping)
          // Akan berhenti di pesan terakhir "Sedikit lagi..."
          setLoadingMessageIndex(prev => 
            prev < LOADING_MESSAGES.length - 1 ? prev + 1 : prev
          );
          // Fade in
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }).start();
        });
      }, 3000); // 3 detik per pesan
      
    } else {
      // Reset saat loading selesai
      setLoadingMessageIndex(0);
      fadeAnim.setValue(1);
      scaleAnim.setValue(1);
      
      // Stop pulse animation
      if (pulseAnimationRef.current) {
        pulseAnimationRef.current.stop();
        pulseAnimationRef.current = null;
      }
    }

    // Cleanup
    return () => {
      if (interval) clearInterval(interval);
      if (pulseAnimationRef.current) {
        pulseAnimationRef.current.stop();
        pulseAnimationRef.current = null;
      }
    };
  }, [loading]);

  const takePhoto = async () => {
    try {
      const {status} = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Izin Diperlukan', 'Izin kamera diperlukan untuk mengambil foto');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setSelectedImage(result.assets[0].uri);
      }
    } catch (error) {
      console.log('Error taking photo:', error);
      Alert.alert('Error', 'Gagal mengambil foto');
    }
  };

  const pickFromGallery = async () => {
    try {
      const {status} = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Izin Diperlukan', 'Izin galeri diperlukan untuk memilih foto');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setSelectedImage(result.assets[0].uri);
      }
    } catch (error) {
      console.log('Error picking from gallery:', error);
      Alert.alert('Error', 'Gagal memilih gambar');
    }
  };

  const analyzeImage = async () => {
    if (!selectedImage) {
      Alert.alert('Tidak Ada Gambar', 'Silakan pilih atau ambil foto terlebih dahulu');
      return;
    }

    setLoading(true);
    try {
      console.log('Starting image analysis...');
      const response = await uploadService.analyzeImage(selectedImage);
      console.log('Analysis response:', JSON.stringify(response));
      
      if (response.success && response.data) {
        navigation.navigate('RecipeResults', {
          ingredients: response.data.detectedIngredients,
          recipes: response.data.recipes,
          scannedImageUri: selectedImage,
        });
        setSelectedImage(null);
      } else {
        Alert.alert(
          'Gagal Menganalisis', 
          response.message || 'Gagal menganalisis gambar. Silakan coba lagi.'
        );
      }
    } catch (error) {
      console.log('Error analyzing image:', error);
      Alert.alert('Error', 'Gagal menganalisis gambar. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const currentLoadingMessage = LOADING_MESSAGES[loadingMessageIndex];
  
  // Get icon berdasarkan nama
  const getLoadingIcon = (iconName) => {
    switch (iconName) {
      case 'upload': return ICONS.upload;
      case 'search': return ICONS.search;
      case 'chef': return ICONS.chef;
      case 'sparkle': return ICONS.sparkle;
      default: return ICONS.upload;
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Scan Bahan</Text>
        <Text style={styles.subtitle}>Upload foto untuk menemukan resep</Text>

        <View style={styles.divider} />

        {/* Image Preview */}
        <View style={styles.imageContainer}>
          {loading ? (
            // Loading State dengan animasi
            <View style={styles.loadingContainer}>
              <Animated.View style={[styles.loadingIconWrapper, {transform: [{scale: scaleAnim}]}]}>
                <Image 
                  source={getLoadingIcon(currentLoadingMessage.icon)} 
                  style={styles.loadingIcon} 
                  resizeMode="contain" 
                />
              </Animated.View>
              <Animated.View style={[styles.loadingMessageContainer, {opacity: fadeAnim}]}>
                <Text style={styles.loadingText}>{currentLoadingMessage.text}</Text>
              </Animated.View>
              <View style={styles.loadingDotsContainer}>
                {LOADING_MESSAGES.map((_, index) => (
                  <View 
                    key={index} 
                    style={[
                      styles.loadingDot, 
                      index === loadingMessageIndex && styles.loadingDotActive
                    ]} 
                  />
                ))}
              </View>
              <ActivityIndicator size="small" color={COLORS.primary} style={styles.loadingSpinner} />
            </View>
          ) : selectedImage ? (
            <Image source={{uri: selectedImage}} style={styles.previewImage} />
          ) : (
            <View style={styles.placeholderContainer}>
              <Image source={ICONS.image} style={styles.placeholderIcon} resizeMode="contain" />
              <Text style={styles.placeholderText}>Belum ada gambar</Text>
            </View>
          )}
        </View>

        {/* Buttons */}
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.optionButton, loading && styles.optionButtonDisabled]}
            onPress={takePhoto}
            disabled={loading}
            activeOpacity={0.7}>
            <View style={styles.optionIconContainer}>
              <Image source={ICONS.camera} style={styles.optionIcon} resizeMode="contain" />
            </View>
            <Text style={styles.optionText}>Kamera</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.optionButton, loading && styles.optionButtonDisabled]}
            onPress={pickFromGallery}
            disabled={loading}
            activeOpacity={0.7}>
            <View style={styles.optionIconContainer}>
              <Image source={ICONS.gallery} style={styles.optionIcon} resizeMode="contain" />
            </View>
            <Text style={styles.optionText}>Galeri</Text>
          </TouchableOpacity>
        </View>

        {/* Analyze Button */}
        <TouchableOpacity
          style={[styles.analyzeButton, (loading || !selectedImage) && styles.analyzeButtonDisabled]}
          onPress={analyzeImage}
          disabled={loading || !selectedImage}
          activeOpacity={0.8}>
          {loading ? (
            <View style={styles.analyzeButtonLoading}>
              <ActivityIndicator color="#fff" size="small" />
              <Text style={styles.analyzeButtonText}>Menganalisis...</Text>
            </View>
          ) : (
            <Text style={styles.analyzeButtonText}>Analisis Bahan</Text>
          )}
        </TouchableOpacity>

        {/* Tips - Updated with warningLight background */}
        <View style={styles.tipsContainer}>
          <View style={styles.tipsTitleRow}>
            <Image source={ICONS.lightbulb} style={styles.tipsIcon} resizeMode="contain" />
            <Text style={styles.tipsTitle}>Tips Hasil Terbaik</Text>
          </View>
          <Text style={styles.tipItem}>• Scan hingga 20 bahan sekaligus</Text>
          <Text style={styles.tipItem}>• AI memilihkan kombinasi resep terbaik</Text>
          <Text style={styles.tipItem}>• Gunakan cahaya cukup & hindari blur</Text>
          <Text style={styles.tipItem}>• Pisahkan bahan agar tidak menumpuk</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 110,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 20,
  },
  imageContainer: {
    width: '100%',
    height: 250,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  previewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  placeholderIcon: {
    width: 80,
    height: 80,
    opacity: 0.6,
    marginBottom: 12,
  },
  placeholderText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  // Loading styles
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
  },
  loadingIconWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  loadingIcon: {
    width: 40,
    height: 40,
    tintColor: COLORS.primary,
  },
  loadingMessageContainer: {
    alignItems: 'center',
    marginTop: 16,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
    textAlign: 'center',
  },
  loadingDotsContainer: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 8,
  },
  loadingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.border,
  },
  loadingDotActive: {
    backgroundColor: COLORS.primary,
    width: 24,
  },
  loadingSpinner: {
    marginTop: 16,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 20,
  },
  optionButton: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  optionButtonDisabled: {
    opacity: 0.5,
    borderColor: COLORS.border,
  },
  optionIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  optionIcon: {
    width: 28,
    height: 28,
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  analyzeButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    marginBottom: 24,
  },
  analyzeButtonDisabled: {
    backgroundColor: '#FFB299',
  },
  analyzeButtonLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  analyzeButtonText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '600',
  },
  // Tips Container - Updated with warningLight background
  tipsContainer: {
    backgroundColor: COLORS.warningLight,
    borderRadius: 16,
    padding: 20,
  },
  tipsTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tipsIcon: {
    width: 20,
    height: 20,
    tintColor: COLORS.primary,
    marginRight: 8,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  tipItem: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 8,
    lineHeight: 20,
  },
});

export default CameraScreen;