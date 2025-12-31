import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {useAuth} from '../context/AuthContext';
import {historyService, favoritesService} from '../services/api';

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
  scan: require('../assets/icons/ikon_scan.png'),
  love: require('../assets/icons/ikon_love.png'),
  history: require('../assets/icons/ikon_history.png'),
  cameraHome: require('../assets/icons/ikon_camera_home.png'),
  lightbulb: require('../assets/icons/ikon_lightbulb.png'),
  arrowRight: require('../assets/icons/ikon_arrow_right.png'),
};

// Jumlah maksimal recent scans yang ditampilkan di Home
const MAX_RECENT_SCANS = 5;

const HomeScreen = () => {
  const {user} = useAuth();
  const navigation = useNavigation();
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({scans: 0, favorites: 0});
  const [recentScans, setRecentScans] = useState([]);
  const [totalScans, setTotalScans] = useState(0);

  const loadData = async () => {
    try {
      const historyResponse = await historyService.getHistory();
      if (historyResponse.success && historyResponse.data) {
        const history = Array.isArray(historyResponse.data) ? historyResponse.data : [];
        setTotalScans(history.length);
        setRecentScans(history.slice(0, MAX_RECENT_SCANS));
        setStats(prev => ({...prev, scans: history.length}));
      }

      const favResponse = await favoritesService.getFavorites();
      if (favResponse.success && favResponse.data) {
        const favs = Array.isArray(favResponse.data) ? favResponse.data : [];
        setStats(prev => ({...prev, favorites: favs.length}));
      }
    } catch (error) {
      console.log('Error loading home data');
    } finally {
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
  };

  // Handle See All - bawa ke History screen
  const handleSeeAll = () => {
    navigation.navigate('History');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.greeting}>Halo, {user?.name || 'Pengguna'}</Text>
          <Text style={styles.subtitle}>Mau masak apa hari ini?</Text>
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.scans}</Text>
            <Text style={styles.statLabel}>Total Scan</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.favorites}</Text>
            <Text style={styles.statLabel}>Resep Tersimpan</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Aksi Cepat</Text>
        
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('Scan')}
          activeOpacity={0.7}>
          <View style={[styles.actionIcon, {backgroundColor: COLORS.primaryLight}]}>
            <Image source={ICONS.scan} style={styles.actionIconImage} resizeMode="contain" />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Scan Bahan</Text>
            <Text style={styles.actionSubtitle}>Foto bahan untuk mendapatkan rekomendasi resep</Text>
          </View>
          <Image source={ICONS.arrowRight} style={styles.actionArrowIcon} resizeMode="contain" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('Favs')}
          activeOpacity={0.7}>
          <View style={[styles.actionIcon, {backgroundColor: COLORS.primaryLight}]}>
            <Image source={ICONS.love} style={styles.actionIconImage} resizeMode="contain" />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Favorit Saya</Text>
            <Text style={styles.actionSubtitle}>Lihat resep yang tersimpan</Text>
          </View>
          <Image source={ICONS.arrowRight} style={styles.actionArrowIcon} resizeMode="contain" />
        </TouchableOpacity>

        {/* Tombol Riwayat Scan di Quick Actions */}
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('History')}
          activeOpacity={0.7}>
          <View style={[styles.actionIcon, {backgroundColor: COLORS.primaryLight}]}>
            <Image source={ICONS.history} style={styles.actionIconImage} resizeMode="contain" />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Riwayat Scan</Text>
            <Text style={styles.actionSubtitle}>Lihat dan kelola riwayat scan Anda</Text>
          </View>
          <Image source={ICONS.arrowRight} style={styles.actionArrowIcon} resizeMode="contain" />
        </TouchableOpacity>

        {/* Recent Scans */}
        {recentScans.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitleNoMargin}>Scan Terbaru</Text>
              {/* Selalu tampilkan Lihat Semua jika ada minimal 1 scan */}
              <TouchableOpacity onPress={handleSeeAll} activeOpacity={0.7}>
                <Text style={styles.seeAllText}>Lihat Semua</Text>
              </TouchableOpacity>
            </View>
            
            {recentScans.map((scan, index) => (
              <TouchableOpacity 
                key={scan._id || index} 
                style={styles.scanItem}
                onPress={() => navigation.navigate('History')}
                activeOpacity={0.7}>
                {/* Thumbnail - tanpa foto untuk privasi */}
                <View style={styles.scanIcon}>
                  <Text style={styles.scanInitial}>
                    {(scan.detectedIngredients?.[0] || 'B')[0].toUpperCase()}
                  </Text>
                </View>
                
                <View style={styles.scanContent}>
                  <Text style={styles.scanTitle} numberOfLines={1}>
                    {scan.detectedIngredients?.join(', ') || 'Tidak diketahui'}
                  </Text>
                  <Text style={styles.scanDate}>
                    {formatDate(scan.createdAt || new Date())}
                  </Text>
                </View>
                <Image source={ICONS.arrowRight} style={styles.scanArrowIcon} resizeMode="contain" />
              </TouchableOpacity>
            ))}
          </>
        )}

        {/* Empty State jika belum ada scan */}
        {recentScans.length === 0 && (
          <View style={styles.emptyState}>
            <Image 
              source={ICONS.cameraHome} 
              style={styles.emptyIcon} 
              resizeMode="contain" 
            />
            <Text style={styles.emptyTitle}>Belum Ada Scan</Text>
            <Text style={styles.emptyText}>
              Mulai scan bahan makanan untuk mendapatkan rekomendasi resep
            </Text>
          </View>
        )}

        {/* Tips Card - Motivational "Tahukah Anda?" */}
        <View style={styles.tipCard}>
          <Image 
            source={ICONS.lightbulb} 
            style={styles.tipIcon} 
            resizeMode="contain" 
          />
          <View style={styles.tipContent}>
            <Text style={styles.tipTitle}>Tahukah Anda?</Text>
            <Text style={styles.tipText}>
              Smart Chef bisa mengenali hingga 20 bahan sekaligus untuk meracik kombinasi resep terbaik!
            </Text>
          </View>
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
  header: {
    marginBottom: 24,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 16,
  },
  sectionTitleNoMargin: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  actionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  actionIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionIconImage: {
    width: 28,
    height: 28,
  },
  actionContent: {
    flex: 1,
    marginLeft: 16,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  actionSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  actionArrowIcon: {
    width: 20,
    height: 20,
    tintColor: COLORS.textSecondary,
  },
  scanItem: {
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
  scanIcon: {
    width: 50,
    height: 50,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanInitial: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.primary,
  },
  scanContent: {
    flex: 1,
    marginLeft: 12,
  },
  scanTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  scanDate: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  scanArrowIcon: {
    width: 18,
    height: 18,
    tintColor: COLORS.textSecondary,
    marginLeft: 8,
  },
  emptyState: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  emptyIcon: {
    width: 100,
    height: 100,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  // Tips Card - Horizontal Layout
  tipCard: {
    backgroundColor: COLORS.warningLight,
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  tipIcon: {
    width: 24,
    height: 24,
    tintColor: COLORS.primary,
    marginRight: 12,
    marginTop: 2,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  tipText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
});

export default HomeScreen;