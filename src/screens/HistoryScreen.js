import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {historyService} from '../services/api';

const COLORS = {
  primary: '#FF6B35',
  primaryLight: '#FFF0EB',
  background: '#F8FAFC',
  white: '#FFFFFF',
  text: '#1F2937',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  danger: '#EF4444',
};

// Icons
const ICONS = {
  back: require('../assets/icons/ikon_back.png'),
  history: require('../assets/icons/ikon_history.png'),
  delete: require('../assets/icons/ikon_delete.png'),
};

const HistoryScreen = () => {
  const navigation = useNavigation();
  const [history, setHistory] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const loadHistory = async () => {
    try {
      const response = await historyService.getHistory();
      if (response.success && response.data) {
        const historyData = Array.isArray(response.data) ? response.data : [];
        setHistory(historyData);
      }
    } catch (error) {
      console.log('Error loading history');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadHistory();
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Hapus satu riwayat
  const handleDeleteItem = (item) => {
    Alert.alert(
      'Hapus Riwayat',
      `Hapus riwayat scan "${item.detectedIngredients?.join(', ')}"?`,
      [
        {text: 'Batal', style: 'cancel'},
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              const response = await historyService.deleteHistory(item._id);
              if (response.success) {
                setHistory(prev => prev.filter(h => h._id !== item._id));
                Alert.alert('Berhasil', 'Riwayat berhasil dihapus');
              } else {
                Alert.alert('Gagal', response.message);
              }
            } catch (error) {
              Alert.alert('Error', 'Gagal menghapus riwayat');
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  // Hapus semua riwayat
  const handleDeleteAll = () => {
    if (history.length === 0) {
      Alert.alert('Info', 'Tidak ada riwayat untuk dihapus');
      return;
    }

    Alert.alert(
      'Hapus Semua Riwayat',
      `Yakin ingin menghapus ${history.length} riwayat scan? Tindakan ini tidak dapat dibatalkan.`,
      [
        {text: 'Batal', style: 'cancel'},
        {
          text: 'Hapus Semua',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              const response = await historyService.deleteAllHistory();
              if (response.success) {
                setHistory([]);
                Alert.alert('Berhasil', 'Semua riwayat berhasil dihapus');
              } else {
                Alert.alert('Gagal', response.message);
              }
            } catch (error) {
              Alert.alert('Error', 'Gagal menghapus riwayat');
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  // Alert hanya berisi info dan Scan Lagi (tanpa tombol Hapus)
  const handleScanPress = (scan) => {
    Alert.alert(
      scan.detectedIngredients?.join(', ') || 'Detail Scan',
      `Discan pada: ${formatDate(scan.createdAt)}\n\nBahan terdeteksi: ${scan.detectedIngredients?.join(', ') || 'Tidak diketahui'}`,
      [
        {text: 'Tutup', style: 'cancel'},
        {
          text: 'Scan Lagi',
          onPress: () => navigation.navigate('MainTabs', { screen: 'Scan' }),
        },
      ]
    );
  };

  const renderHistoryItem = ({item, index}) => (
    <TouchableOpacity
      style={styles.historyItem}
      onPress={() => handleScanPress(item)}
      onLongPress={() => handleDeleteItem(item)}
      activeOpacity={0.7}>
      {/* Thumbnail - tanpa foto untuk privasi */}
      <View style={styles.thumbnailPlaceholder}>
        <Text style={styles.thumbnailInitial}>
          {(item.detectedIngredients?.[0] || 'B')[0].toUpperCase()}
        </Text>
      </View>

      {/* Content */}
      <View style={styles.itemContent}>
        <Text style={styles.itemTitle} numberOfLines={1}>
          {item.detectedIngredients?.join(', ') || 'Bahan tidak diketahui'}
        </Text>
        <Text style={styles.itemDate}>
          {formatDate(item.createdAt || new Date())}
        </Text>
        <Text style={styles.itemHint}>Tekan lama untuk hapus</Text>
      </View>

      {/* Delete Button - Now using PNG icon */}
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeleteItem(item)}
        activeOpacity={0.7}>
        <Image 
          source={ICONS.delete} 
          style={styles.deleteIcon} 
          resizeMode="contain" 
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const EmptyState = () => (
    <View style={styles.emptyContainer}>
      <Image 
        source={ICONS.history} 
        style={styles.emptyIcon} 
        resizeMode="contain" 
      />
      <Text style={styles.emptyTitle}>Belum Ada Riwayat</Text>
      <Text style={styles.emptyText}>
        Mulai scan bahan makanan untuk melihat riwayat di sini
      </Text>
      <TouchableOpacity
        style={styles.scanButton}
        onPress={() => navigation.navigate('MainTabs', { screen: 'Scan' })}
        activeOpacity={0.8}>
        <Text style={styles.scanButtonText}>Mulai Scan</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}>
            <Image source={ICONS.back} style={styles.backIcon} resizeMode="contain" />
          </TouchableOpacity>
          
          {/* Tombol Hapus Semua */}
          {history.length > 0 && (
            <TouchableOpacity
              style={styles.deleteAllButton}
              onPress={handleDeleteAll}
              disabled={deleting}
              activeOpacity={0.7}>
              {deleting ? (
                <ActivityIndicator size="small" color={COLORS.danger} />
              ) : (
                <Text style={styles.deleteAllText}>Hapus Semua</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.headerTitle}>Riwayat Scan</Text>
        <Text style={styles.headerSubtitle}>{history.length} total scan</Text>
      </View>

      <View style={styles.divider} />

      {/* History List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : history.length === 0 ? (
        <EmptyState />
      ) : (
        <FlatList
          data={history}
          renderItem={renderHistoryItem}
          keyExtractor={(item, index) => item._id || index.toString()}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
        />
      )}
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
    paddingTop: 8,
    paddingBottom: 16,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  backIcon: {
    width: 24,
    height: 24,
    tintColor: COLORS.primary,
  },
  deleteAllButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  deleteAllText: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '600',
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
  listContainer: {
    padding: 20,
    paddingBottom: 100,
  },
  historyItem: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  thumbnailPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnailInitial: {
    fontSize: 24,
    fontWeight: '600',
    color: COLORS.primary,
  },
  itemContent: {
    flex: 1,
    marginLeft: 14,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  itemDate: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  itemHint: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontStyle: 'italic',
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  deleteIcon: {
    width: 20,
    height: 20,
    tintColor: COLORS.danger,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    width: 100,
    height: 100,
    tintColor: COLORS.primary,
    marginBottom: 16,
    opacity: 0.8,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  scanButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  scanButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default HistoryScreen;