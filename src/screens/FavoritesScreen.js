import React, {useState, useCallback, useEffect, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Modal,
  RefreshControl,
  LayoutAnimation,
  UIManager,
  Platform,
  Animated,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {favoritesService} from '../services/api';
import {useAuth} from '../context/AuthContext';

// Enable LayoutAnimation for Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const COLORS = {
  primary: '#FF6B35',
  primaryLight: '#FFF0EB',
  background: '#F8FAFC',
  white: '#FFFFFF',
  text: '#1F2937',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  inputBg: '#F9FAFB',
  success: '#10B981',
};

// Icons
const ICONS = {
  love: require('../assets/icons/ikon_love.png'),
  scan: require('../assets/icons/ikon_scan.png'),
  check: require('../assets/icons/ikon_check.png'),
  time: require('../assets/icons/ikon_time.png'),
  level: require('../assets/icons/ikon_level.png'),
};

const FavoritesScreen = () => {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [itemToRemove, setItemToRemove] = useState(null);
  const [toast, setToast] = useState({ visible: false, message: '' });
  const navigation = useNavigation();
  const {user} = useAuth();
  
  // Toast animation
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const toastTranslateY = useRef(new Animated.Value(20)).current;

  // Show toast function
  const showToast = (message) => {
    setToast({ visible: true, message });
    
    // Animate in
    Animated.parallel([
      Animated.timing(toastOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(toastTranslateY, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
    
    // Auto hide after 2.5 seconds
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(toastOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(toastTranslateY, {
          toValue: 20,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setToast({ visible: false, message: '' });
      });
    }, 2500);
  };

  const loadFavorites = async () => {
    try {
      const localFavorites = await AsyncStorage.getItem(`favorites_${user?.email}`);
      if (localFavorites) {
        setFavorites(JSON.parse(localFavorites));
      }
      
      const response = await favoritesService.getFavorites();
      if (response.success && response.data) {
        const serverFavorites = Array.isArray(response.data) ? response.data : [];
        if (serverFavorites.length > 0) {
          setFavorites(serverFavorites);
          await AsyncStorage.setItem(`favorites_${user?.email}`, JSON.stringify(serverFavorites));
        }
      }
    } catch (error) {
      console.log('Error loading favorites');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [user])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadFavorites();
  };

  const handleRemoveFavorite = (item) => {
    setItemToRemove(item);
    setShowRemoveModal(true);
  };

  const confirmRemoveFavorite = async () => {
    if (!itemToRemove) return;
    
    try {
      const newFavorites = favorites.filter(
        f => f.title?.toLowerCase() !== itemToRemove.title?.toLowerCase()
      );
      
      // Animate layout transition sebelum update state
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setFavorites(newFavorites);
      
      await AsyncStorage.setItem(`favorites_${user?.email}`, JSON.stringify(newFavorites));
      
      if (itemToRemove._id) {
        try {
          await favoritesService.removeFavorite(itemToRemove._id);
        } catch (e) {
          console.log('Server remove failed:', e);
        }
      }
      
      // Tutup modal dan tampilkan toast
      setShowRemoveModal(false);
      setItemToRemove(null);
      showToast('Resep berhasil dihapus');
      
    } catch (error) {
      console.log('Error removing favorite:', error);
      loadFavorites();
      setShowRemoveModal(false);
      setItemToRemove(null);
    }
  };

  const handleRecipePress = (recipe) => {
    navigation.navigate('RecipeDetail', {recipe});
  };

  const handleScanPress = () => {
    // Navigate ke Tab Scan (nested dalam MainTabs)
    navigation.navigate('MainTabs', { screen: 'Scan' });
  };

  const getRecipeImageUri = (item) => {
    if (item.scannedImage && typeof item.scannedImage === 'string') {
      return item.scannedImage;
    }
    if (item.image && typeof item.image === 'string') {
      return item.image;
    }
    if (item.imageUrl && typeof item.imageUrl === 'string') {
      return item.imageUrl;
    }
    return null;
  };

  const renderRecipeCard = ({item}) => {
    const imageUri = getRecipeImageUri(item);
    
    return (
      <TouchableOpacity
        style={styles.recipeCard}
        onPress={() => handleRecipePress(item)}
        activeOpacity={0.7}>
        
        {/* Image */}
        <View style={styles.imageContainer}>
          {imageUri ? (
            <Image
              source={{uri: imageUri}}
              style={styles.recipeImage}
              resizeMode="cover"
              onError={(e) => console.log('Image load error:', e.nativeEvent.error)}
            />
          ) : (
            <View style={styles.recipeImagePlaceholder}>
              <Text style={styles.placeholderText}>
                {item.title ? item.title[0].toUpperCase() : 'R'}
              </Text>
            </View>
          )}
        </View>
        
        <View style={styles.recipeInfo}>
          <Text style={styles.recipeTitle} numberOfLines={2}>
            {item.title}
          </Text>
          {/* Recipe Details - Vertical Layout */}
          <View style={styles.recipeDetails}>
            <View style={styles.recipeDetailRow}>
              <Image source={ICONS.time} style={styles.recipeDetailIcon} resizeMode="contain" />
              <Text style={styles.recipeDetailText}>{item.cookingTime || '30 menit'}</Text>
            </View>
            <View style={styles.recipeDetailRow}>
              <Image source={ICONS.level} style={styles.recipeDetailIcon} resizeMode="contain" />
              <Text style={styles.recipeDetailText}>{item.difficulty || 'Mudah'}</Text>
            </View>
          </View>
        </View>
        
        {/* Love Button - dengan tintColor Primary (Orange) */}
        <TouchableOpacity
          style={styles.loveButton}
          onPress={() => handleRemoveFavorite(item)}
          activeOpacity={0.7}>
          <Image 
            source={ICONS.love} 
            style={[styles.loveIcon, {tintColor: COLORS.primary}]} 
            resizeMode="contain" 
          />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const EmptyState = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <View style={styles.emptyIconOuter}>
          <View style={styles.emptyIconInner}>
            <Image 
              source={ICONS.love} 
              style={[styles.emptyLoveIcon, {tintColor: COLORS.primary}]} 
              resizeMode="contain" 
            />
          </View>
        </View>
      </View>
      <Text style={styles.emptyTitle}>Belum Ada Favorit</Text>
      <Text style={styles.emptyText}>
        Mulai tambahkan resep ke favorit dengan{'\n'}menekan ikon hati pada resep manapun
      </Text>
      <TouchableOpacity
        style={styles.scanButton}
        onPress={handleScanPress}
        activeOpacity={0.8}>
        <Image source={ICONS.scan} style={styles.scanButtonIcon} resizeMode="contain" />
        <Text style={styles.scanButtonText}>Scan Bahan</Text>
      </TouchableOpacity>
    </View>
  );

  // Toast Component
  const Toast = () => {
    if (!toast.visible) return null;
    
    return (
      <Animated.View 
        style={[
          styles.toastContainer, 
          {
            opacity: toastOpacity,
            transform: [{ translateY: toastTranslateY }]
          }
        ]}>
        <View style={styles.toastContent}>
          <Image 
            source={ICONS.check} 
            style={styles.toastIcon} 
            resizeMode="contain" 
          />
          <Text style={styles.toastText}>{toast.message}</Text>
        </View>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Favorit Saya</Text>
        <Text style={styles.headerSubtitle}>{favorites.length} resep tersimpan</Text>
      </View>

      <View style={styles.divider} />

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Memuat...</Text>
        </View>
      ) : favorites.length === 0 ? (
        <EmptyState />
      ) : (
        <FlatList
          data={favorites}
          renderItem={renderRecipeCard}
          keyExtractor={(item, index) => item._id || item.id || index.toString()}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
        />
      )}

      {/* Remove Confirmation Modal */}
      <Modal
        visible={showRemoveModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowRemoveModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconContainer}>
              <Image 
                source={ICONS.love} 
                style={[styles.modalIcon, {tintColor: COLORS.primary}]} 
                resizeMode="contain" 
              />
            </View>
            <Text style={styles.modalTitle}>Hapus dari Favorit?</Text>
            <Text style={styles.modalMessage}>
              "{itemToRemove?.title}"
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowRemoveModal(false)}
                activeOpacity={0.8}>
                <Text style={styles.cancelButtonText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmRemoveButton]}
                onPress={confirmRemoveFavorite}
                activeOpacity={0.8}>
                <Text style={styles.confirmRemoveButtonText}>Hapus</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Custom Toast Notification */}
      <Toast />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  listContainer: {
    padding: 20,
    paddingBottom: 110,
  },
  recipeCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  imageContainer: {
    width: 100,
    height: 100,
  },
  recipeImage: {
    width: '100%',
    height: '100%',
  },
  recipeImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#9CA3AF',
  },
  recipeInfo: {
    flex: 1,
    padding: 12,
    justifyContent: 'center',
  },
  recipeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  // Recipe Details - Vertical Layout
  recipeDetails: {
    flexDirection: 'column',
    gap: 4,
  },
  recipeDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recipeDetailIcon: {
    width: 14,
    height: 14,
    tintColor: COLORS.textSecondary,
  },
  recipeDetailText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  loveButton: {
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loveIcon: {
    width: 28,
    height: 28,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    marginBottom: 24,
  },
  emptyIconOuter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyIconInner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary + '30',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyLoveIcon: {
    width: 40,
    height: 40,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  scanButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scanButtonIcon: {
    width: 24,
    height: 24,
    tintColor: COLORS.white,
  },
  scanButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 24,
    width: '85%',
    maxWidth: 400,
    alignItems: 'center',
  },
  modalIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalIcon: {
    width: 30,
    height: 30,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  modalMessage: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: COLORS.inputBg,
  },
  cancelButtonText: {
    color: COLORS.text,
    fontWeight: '600',
  },
  confirmRemoveButton: {
    backgroundColor: COLORS.primary,
  },
  confirmRemoveButtonText: {
    color: COLORS.white,
    fontWeight: '600',
  },
  
  // Toast Styles
  toastContainer: {
    position: 'absolute',
    bottom: 150,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
  },
  toastContent: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 30,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  toastIcon: {
    width: 20,
    height: 20,
    tintColor: COLORS.success,
  },
  toastText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '500',
  },
});

export default FavoritesScreen;