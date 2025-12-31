import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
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
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
};

const ICONS = {
  back: require('../assets/icons/ikon_back.png'),
  check: require('../assets/icons/ikon_check.png'),
  cart: require('../assets/icons/ikon_cart.png'),
  scan: require('../assets/icons/ikon_scan.png'),
  search: require('../assets/icons/ikon_search.png'),
};

const MAX_LOAD_MORE = 2;

const RecipeResultsScreen = ({route}) => {
  const {ingredients = [], recipes: initialRecipes = [], imageUrl, scannedImageUri} = route.params || {};
  const navigation = useNavigation();

  const [recipes, setRecipes] = useState(initialRecipes);
  const [loadMoreCount, setLoadMoreCount] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(null);

  const displayImageUrl = scannedImageUri || imageUrl;

  const handleRecipePress = (recipe) => {
    navigation.navigate('RecipeDetail', {
      recipe: {
        ...recipe,
        scannedImage: displayImageUrl,
      },
    });
  };

  const handleLoadMore = async () => {
    if (loadingMore || loadMoreCount >= MAX_LOAD_MORE) return;

    setLoadingMore(true);
    setLoadMoreError(null);

    try {
      const excludeTitles = recipes.map(r => r.title);
      const response = await uploadService.getMoreRecipes(ingredients, excludeTitles);

      if (response.success && response.data?.recipes?.length > 0) {
        setRecipes(prev => [...prev, ...response.data.recipes]);
        setLoadMoreCount(prev => prev + 1);
      } else {
        setLoadMoreError('Tidak ada resep tambahan yang ditemukan');
      }
    } catch (error) {
      setLoadMoreError('Gagal memuat resep tambahan');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleRescan = () => {
    // Navigate ke Tab Scan (nested dalam MainTabs)
    navigation.navigate('MainTabs', { screen: 'Scan' });
  };

  // Fungsi untuk mendapatkan warna badge berdasarkan matchPercentage
  const getMatchBadgeColor = (percentage) => {
    const value = parseInt(percentage) || 0;
    if (value >= 100) return COLORS.success;
    if (value >= 80) return COLORS.warning;
    return COLORS.danger;
  };

  // Fungsi untuk mendapatkan label badge
  const getMatchLabel = (percentage) => {
    const value = parseInt(percentage) || 0;
    if (value >= 100) return 'Siap Masak!';
    return `${value}% cocok`;
  };

  const renderRecipeCard = ({item, index}) => {
    const initial = (item.title || 'R')[0].toUpperCase();
    const usedCount = item.usedIngredients?.length || 0;
    const additionalCount = item.additionalIngredients?.length || 0;
    const matchPercentage = item.matchPercentage || 0;
    const matchColor = getMatchBadgeColor(matchPercentage);
    
    return (
      <TouchableOpacity
        style={styles.recipeCard}
        onPress={() => handleRecipePress(item)}
        activeOpacity={0.7}>
        <View style={styles.recipeIconContainer}>
          <Text style={styles.recipeInitial}>{initial}</Text>
        </View>
        
        <View style={styles.recipeContent}>
          <Text style={styles.recipeTitle} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.recipeMeta}>
            {item.cookingTime || '20 menit'} • {item.servings || '2-3 porsi'}
          </Text>
          
          {/* Ingredient Availability Info */}
          <View style={styles.ingredientInfo}>
            <View style={styles.ingredientInfoItem}>
              <Image source={ICONS.check} style={styles.ingredientInfoIcon} resizeMode="contain" />
              <Text style={styles.ingredientInfoText}>Punya: {usedCount}</Text>
            </View>
            <View style={styles.ingredientInfoDivider} />
            <View style={styles.ingredientInfoItem}>
              <Image source={ICONS.cart} style={[styles.ingredientInfoIcon, additionalCount > 0 && styles.ingredientInfoIconWarning]} resizeMode="contain" />
              <Text style={[styles.ingredientInfoText, additionalCount > 0 && styles.ingredientInfoTextWarning]}>
                Beli: {additionalCount}
              </Text>
            </View>
          </View>
          
          <View style={styles.recipeFooter}>
            <View style={styles.difficultyBadge}>
              <Text style={styles.difficultyText}>{item.difficulty || 'Mudah'}</Text>
            </View>
            <View style={styles.spacer} />
            <View style={[styles.matchBadge, {backgroundColor: matchColor}]}>
              <Text style={styles.matchText}>{getMatchLabel(matchPercentage)}</Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderFooter = () => {
    if (recipes.length === 0) return null;
    
    // Sudah mencapai batas maksimal load
    if (loadMoreCount >= MAX_LOAD_MORE) {
      return (
        <View style={styles.footerContainer}>
          <Text style={styles.footerMaxText}>Sudah menampilkan {recipes.length} resep terbaik</Text>
          
          {/* Tombol Scan Ulang */}
          <TouchableOpacity
            style={styles.rescanButton}
            onPress={handleRescan}
            activeOpacity={0.8}>
            <Image source={ICONS.scan} style={styles.rescanIcon} resizeMode="contain" />
            <Text style={styles.rescanText}>Belum cocok? Coba Scan Ulang</Text>
          </TouchableOpacity>
        </View>
      );
    }

    // Masih bisa load more
    return (
      <View style={styles.footerContainer}>
        {loadMoreError && <Text style={styles.errorText}>{loadMoreError}</Text>}
        <TouchableOpacity
          style={[styles.loadMoreButton, loadingMore && styles.loadMoreButtonDisabled]}
          onPress={handleLoadMore}
          disabled={loadingMore}
          activeOpacity={0.8}>
          {loadingMore ? (
            <View style={styles.loadMoreLoading}>
              <ActivityIndicator color={COLORS.primary} size="small" />
              <Text style={styles.loadMoreLoadingText}>Mencari resep lain...</Text>
            </View>
          ) : (
            <View style={styles.loadMoreContent}>
              <Image source={ICONS.search} style={styles.loadMoreIcon} resizeMode="contain" />
              <Text style={styles.loadMoreText}>Cari Resep Lain</Text>
            </View>
          )}
        </TouchableOpacity>
        <Text style={styles.footerInfoText}>
          {loadMoreCount === 0 ? 'Bisa load 2x lagi (maks 9 resep)' : `Sisa ${MAX_LOAD_MORE - loadMoreCount}x load lagi`}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Image source={ICONS.back} style={styles.backIcon} resizeMode="contain" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Rekomendasi Resep</Text>
      </View>

      {ingredients.length > 0 && (
        <View style={styles.ingredientsSection}>
          <Text style={styles.sectionLabel}>Bahan yang terdeteksi:</Text>
          <View style={styles.ingredientTags}>
            {ingredients.map((ingredient, index) => (
              <View key={index} style={styles.ingredientTag}>
                <Text style={styles.ingredientTagText}>{ingredient}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={styles.divider} />

      <View style={styles.resultsHeader}>
        <Text style={styles.resultsCount}>{recipes.length} Resep Ditemukan</Text>
        <Text style={styles.resultsHint}>Ketuk resep untuk melihat detail</Text>
      </View>

      <FlatList
        data={recipes}
        renderItem={renderRecipeCard}
        keyExtractor={(item, index) => item.id || `recipe-${index}`}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}><Text style={styles.emptyText}>Tidak ada resep ditemukan</Text></View>
        }
        ListFooterComponent={renderFooter}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: COLORS.background},
  header: {paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16},
  backButton: {width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', marginBottom: 16, shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3},
  backIcon: {width: 24, height: 24, tintColor: COLORS.primary},
  headerTitle: {fontSize: 28, fontWeight: 'bold', color: COLORS.text},
  ingredientsSection: {paddingHorizontal: 20, marginBottom: 16},
  sectionLabel: {fontSize: 14, color: COLORS.textSecondary, marginBottom: 8},
  ingredientTags: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  ingredientTag: {backgroundColor: COLORS.primaryLight, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: COLORS.primary},
  ingredientTagText: {fontSize: 14, color: COLORS.primary, fontWeight: '500'},
  divider: {height: 1, backgroundColor: COLORS.border, marginHorizontal: 20},
  resultsHeader: {paddingHorizontal: 20, paddingVertical: 16},
  resultsCount: {fontSize: 18, fontWeight: 'bold', color: COLORS.text},
  resultsHint: {fontSize: 14, color: COLORS.textSecondary, marginTop: 4},
  listContainer: {paddingHorizontal: 20, paddingBottom: 100},
  recipeCard: {backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 16, flexDirection: 'row', shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2},
  recipeIconContainer: {width: 60, height: 60, borderRadius: 30, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: COLORS.primary},
  recipeInitial: {fontSize: 24, fontWeight: 'bold', color: COLORS.primary},
  recipeContent: {flex: 1, marginLeft: 16},
  recipeTitle: {fontSize: 16, fontWeight: 'bold', color: COLORS.text, marginBottom: 4},
  recipeMeta: {fontSize: 14, color: COLORS.textSecondary, marginBottom: 8},
  ingredientInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginBottom: 12,
  },
  ingredientInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ingredientInfoIcon: {
    width: 14,
    height: 14,
    marginRight: 4,
    tintColor: COLORS.success,
  },
  ingredientInfoIconWarning: {
    tintColor: COLORS.warning,
  },
  ingredientInfoText: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '500',
  },
  ingredientInfoTextWarning: {
    color: COLORS.warning,
  },
  ingredientInfoDivider: {
    width: 1,
    height: 14,
    backgroundColor: COLORS.border,
    marginHorizontal: 12,
  },
  recipeFooter: {flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 12},
  difficultyBadge: {backgroundColor: COLORS.primaryLight, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12},
  difficultyText: {fontSize: 12, fontWeight: '600', color: COLORS.primary},
  spacer: {flex: 1},
  matchBadge: {paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12},
  matchText: {fontSize: 12, fontWeight: '600', color: COLORS.white},
  emptyContainer: {alignItems: 'center', paddingVertical: 40},
  emptyText: {fontSize: 16, color: COLORS.textSecondary},
  footerContainer: {alignItems: 'center', paddingVertical: 20, marginTop: 8},
  
  // Load More Button
  loadMoreButton: {backgroundColor: COLORS.white, borderWidth: 2, borderColor: COLORS.primary, borderRadius: 16, paddingVertical: 16, paddingHorizontal: 32, alignItems: 'center', justifyContent: 'center', minWidth: 200},
  loadMoreButtonDisabled: {borderColor: COLORS.border},
  loadMoreContent: {flexDirection: 'row', alignItems: 'center', gap: 8},
  loadMoreIcon: {width: 18, height: 18, tintColor: COLORS.primary},
  loadMoreText: {fontSize: 16, fontWeight: '600', color: COLORS.primary},
  loadMoreLoading: {flexDirection: 'row', alignItems: 'center', gap: 10},
  loadMoreLoadingText: {fontSize: 14, color: COLORS.textSecondary},
  footerInfoText: {fontSize: 12, color: COLORS.textSecondary, marginTop: 12},
  footerMaxText: {fontSize: 14, color: COLORS.textSecondary, fontStyle: 'italic', marginBottom: 16},
  
  // Rescan Button
  rescanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 24,
    gap: 10,
  },
  rescanIcon: {
    width: 20,
    height: 20,
    tintColor: COLORS.primary,
  },
  rescanText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.primary,
  },
  
  errorText: {fontSize: 14, color: COLORS.danger, marginBottom: 12},
});

export default RecipeResultsScreen;