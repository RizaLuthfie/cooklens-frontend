import React, {useState, useEffect} from 'react';
import {View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Modal} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useNavigation} from '@react-navigation/native';
import {favoritesService} from '../services/api';
import {useAuth} from '../context/AuthContext';

const COLORS = {
  primary: '#FF6B35',
  primaryLight: '#FFF0EB',
  background: '#F8FAFC',
  white: '#FFFFFF',
  text: '#1F2937',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  success: '#10B981',
  successLight: '#D1FAE5',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  danger: '#EF4444',
  gray: '#9CA3AF',
  grayLight: '#F3F4F6',
};

const ICONS = {
  back: require('../assets/icons/ikon_back.png'),
  loveFilled: require('../assets/icons/ikon_love.png'),
  loveOutline: require('../assets/icons/ikon_love_outline.png'),
  happyCooking: require('../assets/icons/ikon_happy_cooking.png'),
  check: require('../assets/icons/ikon_check.png'),
  cart: require('../assets/icons/ikon_cart.png'),
  warning: require('../assets/icons/ikon_warning.png'),
  lightbulb: require('../assets/icons/ikon_lightbulb.png'),
};

const RecipeDetailScreen = ({route}) => {
  const {recipe} = route.params;
  const navigation = useNavigation();
  const {user} = useAuth();
  const [isFavorite, setIsFavorite] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalMessage, setModalMessage] = useState({title: '', message: ''});

  const recipeImage = recipe.scannedImage || recipe.image || recipe.imageUrl;

  // Smart Chef data
  const usedIngredients = recipe.usedIngredients || [];
  const additionalIngredients = recipe.additionalIngredients || [];
  const missedIngredients = recipe.missedIngredients || [];
  const matchPercentage = recipe.matchPercentage || 0;

  useEffect(() => {
    checkIfFavorite();
  }, []);

  const checkIfFavorite = async () => {
    try {
      const localFavorites = await AsyncStorage.getItem(`favorites_${user?.email}`);
      if (localFavorites) {
        const favorites = JSON.parse(localFavorites);
        const exists = favorites.some((fav) => fav.title?.toLowerCase() === recipe.title?.toLowerCase());
        setIsFavorite(exists);
      }
    } catch (error) {
      console.log('Error checking favorite');
    }
  };

  const toggleFavorite = async () => {
    try {
      const localFavorites = await AsyncStorage.getItem(`favorites_${user?.email}`);
      let favorites = localFavorites ? JSON.parse(localFavorites) : [];

      if (isFavorite) {
        // REMOVE FROM FAVORITES
        const favoriteToRemove = favorites.find((fav) => fav.title?.toLowerCase() === recipe.title?.toLowerCase());
        favorites = favorites.filter((fav) => fav.title?.toLowerCase() !== recipe.title?.toLowerCase());
        setIsFavorite(false);
        await AsyncStorage.setItem(`favorites_${user?.email}`, JSON.stringify(favorites));
        setModalMessage({title: 'Dihapus', message: 'Resep dihapus dari favorit'});
        setShowModal(true);
        
        // Sync dengan server
        try {
          if (favoriteToRemove && favoriteToRemove._id) {
            await favoritesService.removeFavorite(favoriteToRemove._id);
          }
        } catch (e) {
          console.log('Server sync failed:', e);
        }
      } else {
        // ADD TO FAVORITES - dengan SEMUA data Smart Chef
        const newFavorite = {
          // Spread data asli
          ...recipe,
          // ID untuk local storage
          id: recipe.id || Date.now().toString(),
          // Image URLs - pastikan semua terisi
          scannedImage: recipeImage,
          image: recipeImage,
          imageUrl: recipeImage,
          // Data resep standar - eksplisit
          title: recipe.title,
          ingredients: recipe.ingredients || [],
          instructions: recipe.instructions || recipe.steps || [],
          cookingTime: recipe.cookingTime || '30 menit',
          servings: recipe.servings || '2 porsi',
          difficulty: recipe.difficulty || 'Mudah',
          // Smart Chef Data - PENTING! Eksplisit agar tidak hilang
          matchPercentage: recipe.matchPercentage || 0,
          usedIngredients: recipe.usedIngredients || [],
          missedIngredients: recipe.missedIngredients || [],
          additionalIngredients: recipe.additionalIngredients || [],
          // Tips (jika ada)
          tips: recipe.tips || '',
          // Metadata
          addedAt: new Date().toISOString(),
        };
        
        favorites.push(newFavorite);
        setIsFavorite(true);
        await AsyncStorage.setItem(`favorites_${user?.email}`, JSON.stringify(favorites));
        setModalMessage({title: 'Ditambahkan! 🧡', message: 'Resep ditambahkan ke favorit'});
        setShowModal(true);
        
        // Sync dengan server - kirim data lengkap
        try {
          const response = await favoritesService.addFavorite(newFavorite);
          console.log('✅ Favorite saved to server:', {
            title: newFavorite.title,
            matchPercentage: newFavorite.matchPercentage,
            usedIngredients: newFavorite.usedIngredients.length,
            additionalIngredients: newFavorite.additionalIngredients.length,
          });
          
          // Update local storage dengan _id dari server jika ada
          if (response.success && response.data?._id) {
            const updatedFavorites = favorites.map(fav => 
              fav.title?.toLowerCase() === newFavorite.title?.toLowerCase() 
                ? {...fav, _id: response.data._id}
                : fav
            );
            await AsyncStorage.setItem(`favorites_${user?.email}`, JSON.stringify(updatedFavorites));
          }
        } catch (e) {
          console.log('Server sync failed:', e);
        }
      }
    } catch (error) {
      console.log('Error toggling favorite:', error);
      setModalMessage({title: 'Error', message: 'Gagal memperbarui favorit'});
      setShowModal(true);
    }
  };

  const ingredients = recipe.ingredients || [];
  const instructions = recipe.instructions || recipe.steps || [];

  // Helper function untuk mendeteksi header bahan
  const isIngredientHeader = (text) => {
    if (!text) return false;
    const trimmed = text.trim();
    
    // Cek apakah diakhiri titik dua
    if (trimmed.endsWith(':')) return true;
    
    // Cek apakah diawali kata-kata header umum
    const headerKeywords = ['untuk', 'bahan', 'bumbu', 'pelengkap', 'saus', 'topping', 'isian', 'kuah', 'sambal', 'olesan', 'hiasan', 'taburan'];
    const lowerText = trimmed.toLowerCase();
    
    return headerKeywords.some(keyword => lowerText.startsWith(keyword));
  };

  // Get match badge color
  const getMatchColor = () => {
    if (matchPercentage >= 100) return COLORS.success;
    if (matchPercentage >= 80) return COLORS.warning;
    return COLORS.danger;
  };

  const getMatchLabel = () => {
    if (matchPercentage >= 100) return 'Siap Masak!';
    if (matchPercentage >= 80) return `${matchPercentage}% Lengkap`;
    return `${matchPercentage}% Lengkap`;
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Image Header */}
        <View style={styles.imageContainer}>
          {recipeImage ? (
            <Image source={{uri: recipeImage}} style={styles.recipeImage} resizeMode="cover" />
          ) : (
            <View style={styles.noImageContainer}>
              <Image source={require('../assets/logo.png')} style={styles.logoPlaceholder} resizeMode="contain" />
            </View>
          )}
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.7}>
            <Image source={ICONS.back} style={styles.backIcon} resizeMode="contain" />
          </TouchableOpacity>
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.titleRow}>
            <Text style={styles.recipeTitle}>{recipe.title}</Text>
            <TouchableOpacity 
              style={[styles.favoriteButton, isFavorite && styles.favoriteButtonActive]} 
              onPress={toggleFavorite}
              activeOpacity={0.7}>
              <Image 
                source={isFavorite ? ICONS.loveFilled : ICONS.loveOutline} 
                style={[
                  styles.loveIcon, 
                  {tintColor: isFavorite ? COLORS.white : COLORS.textSecondary}
                ]} 
                resizeMode="contain" 
              />
            </TouchableOpacity>
          </View>
          
          {/* Match Percentage Badge */}
          <View style={[styles.matchBadge, {backgroundColor: getMatchColor()}]}>
            <Image source={ICONS.check} style={styles.matchBadgeIcon} resizeMode="contain" />
            <Text style={styles.matchBadgeText}>{getMatchLabel()}</Text>
          </View>

          <View style={styles.difficultyBadge}><Text style={styles.difficultyText}>{recipe.difficulty || 'Mudah'}</Text></View>
          
          {/* Meta Container - FIXED LAYOUT */}
          <View style={styles.metaContainer}>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Waktu</Text>
              <Text style={styles.metaValue}>{recipe.cookingTime || '45 menit'}</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Porsi</Text>
              <Text style={styles.metaValue}>{recipe.servings || '3-4 porsi'}</Text>
            </View>
          </View>
        </View>

        {/* Ketersediaan Bahan Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ketersediaan Bahan</Text>
          
          {/* Used Ingredients - Ada di Dapur */}
          {usedIngredients.length > 0 && (
            <View style={styles.availabilityGroup}>
              <View style={styles.availabilityHeader}>
                <Image source={ICONS.check} style={[styles.availabilityIcon, {tintColor: COLORS.success}]} resizeMode="contain" />
                <Text style={styles.availabilityLabel}>Ada di Dapur</Text>
                <View style={styles.availabilityCount}>
                  <Text style={styles.availabilityCountText}>{usedIngredients.length}</Text>
                </View>
              </View>
              <View style={styles.chipContainer}>
                {usedIngredients.map((item, index) => (
                  <View key={index} style={[styles.chip, styles.chipSuccess]}>
                    <Text style={styles.chipTextSuccess}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Additional Ingredients - Perlu Dibeli */}
          {additionalIngredients.length > 0 && (
            <View style={styles.availabilityGroup}>
              <View style={styles.availabilityHeader}>
                <Image source={ICONS.cart} style={[styles.availabilityIcon, {tintColor: COLORS.warning}]} resizeMode="contain" />
                <Text style={styles.availabilityLabel}>Perlu Dibeli</Text>
                <View style={[styles.availabilityCount, styles.availabilityCountWarning]}>
                  <Text style={[styles.availabilityCountText, styles.availabilityCountTextWarning]}>{additionalIngredients.length}</Text>
                </View>
              </View>
              <View style={styles.chipContainer}>
                {additionalIngredients.map((item, index) => (
                  <View key={index} style={[styles.chip, styles.chipWarning]}>
                    <Text style={styles.chipTextWarning}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Missed Ingredients - Tidak Terpakai */}
          {missedIngredients.length > 0 && (
            <View style={styles.availabilityGroup}>
              <View style={styles.availabilityHeader}>
                <Image source={ICONS.warning} style={[styles.availabilityIcon, {tintColor: COLORS.gray}]} resizeMode="contain" />
                <Text style={styles.availabilityLabel}>Tidak Terpakai</Text>
                <View style={[styles.availabilityCount, styles.availabilityCountGray]}>
                  <Text style={[styles.availabilityCountText, styles.availabilityCountTextGray]}>{missedIngredients.length}</Text>
                </View>
              </View>
              <View style={styles.chipContainer}>
                {missedIngredients.map((item, index) => (
                  <View key={index} style={[styles.chip, styles.chipGray]}>
                    <Text style={styles.chipTextGray}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Empty state jika tidak ada data */}
          {usedIngredients.length === 0 && additionalIngredients.length === 0 && (
            <Text style={styles.emptyAvailability}>Data ketersediaan tidak tersedia</Text>
          )}
        </View>

        {/* Bahan-bahan Section (Detail Takaran) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Detail Takaran & Bumbu</Text>
          {ingredients.map((ingredient, index) => {
            const isHeader = isIngredientHeader(ingredient);
            
            if (isHeader) {
              // Render sebagai Header (tanpa bullet)
              return (
                <View key={index} style={styles.ingredientHeaderItem}>
                  <Text style={styles.ingredientHeaderText}>{ingredient}</Text>
                </View>
              );
            }
            
            // Render sebagai Bahan biasa (dengan bullet)
            return (
              <View key={index} style={styles.ingredientItem}>
                <View style={styles.ingredientBullet} />
                <Text style={styles.ingredientText}>{ingredient}</Text>
              </View>
            );
          })}
        </View>

        {/* Cara Memasak Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cara Memasak</Text>
          {instructions.map((step, index) => (
            <View key={index} style={styles.stepItem}>
              <View style={styles.stepNumber}><Text style={styles.stepNumberText}>{index + 1}</Text></View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>

        {/* Tips Section */}
        {recipe.tips && (
          <View style={styles.tipsSection}>
            <View style={styles.tipsTitleRow}>
              <Image source={ICONS.lightbulb} style={styles.tipsIcon} resizeMode="contain" />
              <Text style={styles.tipsTitle}>Tips</Text>
            </View>
            <Text style={styles.tipsText}>{recipe.tips}</Text>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Selamat memasak!</Text>
          <Image source={ICONS.happyCooking} style={styles.happyCookingIcon} resizeMode="contain" />
        </View>
      </ScrollView>

      {/* Modal */}
      <Modal visible={showModal} transparent={true} animationType="fade" onRequestClose={() => setShowModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{modalMessage.title}</Text>
            <Text style={styles.modalMessage}>{modalMessage.message}</Text>
            <TouchableOpacity style={styles.modalButton} onPress={() => setShowModal(false)} activeOpacity={0.8}>
              <Text style={styles.modalButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: COLORS.background},
  scrollContent: {paddingBottom: 40},
  imageContainer: {position: 'relative', height: 300, backgroundColor: COLORS.white},
  recipeImage: {width: '100%', height: '100%'},
  noImageContainer: {flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F3F4F6'},
  logoPlaceholder: {width: 150, height: 150, opacity: 0.8},
  backButton: {position: 'absolute', top: 16, left: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2},
  backIcon: {width: 24, height: 24, tintColor: COLORS.primary},
  infoCard: {backgroundColor: COLORS.white, marginHorizontal: 20, marginTop: -40, borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4},
  titleRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start'},
  recipeTitle: {flex: 1, fontSize: 22, fontWeight: 'bold', color: COLORS.text, marginRight: 16},
  favoriteButton: {width: 50, height: 50, borderRadius: 25, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center'},
  favoriteButtonActive: {backgroundColor: COLORS.primary},
  loveIcon: {width: 28, height: 28},
  matchBadge: {alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginTop: 12},
  matchBadgeIcon: {width: 16, height: 16, tintColor: COLORS.white, marginRight: 6},
  matchBadgeText: {fontSize: 14, fontWeight: '600', color: COLORS.white},
  difficultyBadge: {alignSelf: 'flex-start', backgroundColor: COLORS.primaryLight, paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, marginTop: 8},
  difficultyText: {fontSize: 14, fontWeight: '600', color: COLORS.primary},
  
  // Meta Container - FIXED LAYOUT for long text
  metaContainer: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  metaItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 8,
  },
  metaDivider: {
    width: 1,
    backgroundColor: COLORS.border,
    alignSelf: 'stretch',
    marginVertical: 0,
  },
  metaLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 6,
    textAlign: 'center',
  },
  metaValue: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
    lineHeight: 20,
  },
  
  section: {backgroundColor: COLORS.white, marginHorizontal: 20, marginTop: 20, borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2},
  sectionTitle: {fontSize: 18, fontWeight: 'bold', color: COLORS.text, marginBottom: 16},
  
  // Availability Styles
  availabilityGroup: {marginBottom: 16},
  availabilityHeader: {flexDirection: 'row', alignItems: 'center', marginBottom: 10},
  availabilityIcon: {width: 18, height: 18, marginRight: 8},
  availabilityLabel: {fontSize: 14, fontWeight: '600', color: COLORS.text, flex: 1},
  availabilityCount: {backgroundColor: COLORS.successLight, paddingHorizontal: 10, paddingVertical: 2, borderRadius: 12},
  availabilityCountWarning: {backgroundColor: COLORS.warningLight},
  availabilityCountGray: {backgroundColor: COLORS.grayLight},
  availabilityCountText: {fontSize: 12, fontWeight: '600', color: COLORS.success},
  availabilityCountTextWarning: {color: COLORS.warning},
  availabilityCountTextGray: {color: COLORS.gray},
  chipContainer: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  chip: {paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1},
  chipSuccess: {backgroundColor: COLORS.successLight, borderColor: COLORS.success},
  chipWarning: {backgroundColor: COLORS.warningLight, borderColor: COLORS.warning},
  chipGray: {backgroundColor: COLORS.grayLight, borderColor: COLORS.gray, borderStyle: 'dashed'},
  chipTextSuccess: {fontSize: 13, color: COLORS.success, fontWeight: '500'},
  chipTextWarning: {fontSize: 13, color: COLORS.warning, fontWeight: '500'},
  chipTextGray: {fontSize: 13, color: COLORS.gray, fontWeight: '500'},
  emptyAvailability: {fontSize: 14, color: COLORS.textSecondary, fontStyle: 'italic'},
  
  // Ingredients - Regular item
  ingredientItem: {flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12},
  ingredientBullet: {width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary, marginTop: 6, marginRight: 12},
  ingredientText: {flex: 1, fontSize: 15, color: COLORS.text, lineHeight: 22},
  
  // Ingredients - Header item (BARU!)
  ingredientHeaderItem: {
    marginTop: 16,
    marginBottom: 8,
  },
  ingredientHeaderText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
    lineHeight: 22,
  },
  
  // Steps
  stepItem: {flexDirection: 'row', alignItems: 'flex-start', marginBottom: 20},
  stepNumber: {width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', marginRight: 16},
  stepNumberText: {fontSize: 14, fontWeight: 'bold', color: COLORS.white},
  stepText: {flex: 1, fontSize: 15, color: COLORS.text, lineHeight: 24},
  
  // Tips
  tipsSection: {backgroundColor: COLORS.primaryLight, marginHorizontal: 20, marginTop: 20, borderRadius: 20, padding: 20},
  tipsTitleRow: {flexDirection: 'row', alignItems: 'center', marginBottom: 8},
  tipsIcon: {width: 20, height: 20, tintColor: COLORS.primary, marginRight: 8},
  tipsTitle: {fontSize: 16, fontWeight: '600', color: COLORS.primary},
  tipsText: {fontSize: 14, color: COLORS.text, lineHeight: 22},
  
  // Footer
  footer: {flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 30, marginBottom: 20},
  footerText: {fontSize: 18, fontWeight: '600', fontStyle: 'italic', color: COLORS.primary, marginRight: 8},
  happyCookingIcon: {width: 32, height: 32},
  
  // Modal
  modalOverlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center'},
  modalContent: {backgroundColor: COLORS.white, borderRadius: 20, padding: 24, width: '85%', maxWidth: 400},
  modalTitle: {fontSize: 20, fontWeight: 'bold', color: COLORS.text, textAlign: 'center', marginBottom: 20},
  modalMessage: {fontSize: 16, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 20},
  modalButton: {backgroundColor: COLORS.primary, borderRadius: 12, padding: 16, alignItems: 'center'},
  modalButtonText: {color: COLORS.white, fontWeight: '600'},
});

export default RecipeDetailScreen;