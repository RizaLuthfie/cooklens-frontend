import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';

const COLORS = {
  primary: '#FF6B35',
  primaryLight: '#FFF0EB',
  background: '#F8FAFC',
  white: '#FFFFFF',
  text: '#1F2937',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
};

const ICONS = {
  back: require('../assets/icons/ikon_back.png'),
  email: require('../assets/icons/ikon_email.png'),
  check: require('../assets/icons/ikon_check.png'),
  lock: require('../assets/icons/ikon_lock.png'),
};

const PrivacyPolicyScreen = () => {
  const navigation = useNavigation();

  const handleEmailPress = () => {
    Linking.openURL('mailto:cooklens.dev@gmail.com');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}>
          <Image source={ICONS.back} style={styles.backIcon} resizeMode="contain" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Kebijakan Privasi</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        
        {/* App Info */}
        <View style={styles.appInfo}>
          <Text style={styles.appName}>CookLens</Text>
          <Text style={styles.appDeveloper}>Dikembangkan oleh Riza Luthfie Rusmana</Text>
          <Text style={styles.lastUpdated}>Terakhir diperbarui: Desember 2025</Text>
        </View>

        {/* Introduction */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pendahuluan</Text>
          <Text style={styles.sectionText}>
            Selamat datang di CookLens. Kami menghargai privasi Anda dan berkomitmen untuk melindungi data pribadi Anda. Kebijakan Privasi ini menjelaskan bagaimana kami mengumpulkan, menggunakan, dan melindungi informasi Anda saat menggunakan aplikasi CookLens.
          </Text>
        </View>

        {/* Data Collection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data yang Kami Kumpulkan</Text>
          <Text style={styles.sectionText}>
            Kami mengumpulkan data berikut untuk memberikan layanan yang lebih baik:
          </Text>
          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <View style={styles.bullet} />
              <Text style={styles.bulletText}>
                <Text style={styles.bold}>Informasi Akun:</Text> Nama dan alamat email yang Anda berikan saat mendaftar.
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={styles.bullet} />
              <Text style={styles.bulletText}>
                <Text style={styles.bold}>Riwayat Scan:</Text> Daftar bahan makanan yang terdeteksi dari foto yang Anda scan.
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={styles.bullet} />
              <Text style={styles.bulletText}>
                <Text style={styles.bold}>Resep Favorit:</Text> Resep yang Anda simpan sebagai favorit.
              </Text>
            </View>
          </View>
        </View>

        {/* Photo Privacy - IMPORTANT */}
        <View style={[styles.section, styles.highlightSection]}>
          <View style={styles.sectionTitleRow}>
            <Image source={ICONS.lock} style={styles.sectionTitleIcon} resizeMode="contain" />
            <Text style={[styles.sectionTitle, {marginBottom: 0}]}>Privasi Foto Anda</Text>
          </View>
          <Text style={styles.sectionText}>
            Kami sangat menjaga privasi foto Anda:
          </Text>
          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <Image source={ICONS.check} style={styles.checkIcon} resizeMode="contain" />
              <Text style={styles.bulletText}>
                Foto yang Anda ambil <Text style={styles.bold}>TIDAK disimpan</Text> di server kami.
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <Image source={ICONS.check} style={styles.checkIcon} resizeMode="contain" />
              <Text style={styles.bulletText}>
                Foto hanya dianalisis sementara untuk mendeteksi bahan makanan.
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <Image source={ICONS.check} style={styles.checkIcon} resizeMode="contain" />
              <Text style={styles.bulletText}>
                Setelah analisis selesai, foto langsung dihapus dari sistem.
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <Image source={ICONS.check} style={styles.checkIcon} resizeMode="contain" />
              <Text style={styles.bulletText}>
                Hanya hasil deteksi (nama bahan) yang disimpan di riwayat.
              </Text>
            </View>
          </View>
        </View>

        {/* Data Usage */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Penggunaan Data</Text>
          <Text style={styles.sectionText}>
            Data Anda digunakan untuk:
          </Text>
          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <View style={styles.bullet} />
              <Text style={styles.bulletText}>
                Menyediakan rekomendasi resep berdasarkan bahan yang Anda scan.
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={styles.bullet} />
              <Text style={styles.bulletText}>
                Menyimpan resep favorit Anda untuk akses mudah.
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={styles.bullet} />
              <Text style={styles.bulletText}>
                Menampilkan riwayat scan untuk referensi Anda.
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={styles.bullet} />
              <Text style={styles.bulletText}>
                Meningkatkan kualitas layanan dan pengalaman pengguna.
              </Text>
            </View>
          </View>
        </View>

        {/* Data Sharing */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Berbagi Data</Text>
          <Text style={styles.sectionText}>
            Kami <Text style={styles.bold}>TIDAK menjual</Text> atau membagikan data pribadi Anda kepada pihak ketiga untuk tujuan pemasaran. Data Anda hanya digunakan untuk operasional aplikasi CookLens.
          </Text>
        </View>

        {/* User Rights */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Hak Anda</Text>
          <Text style={styles.sectionText}>
            Anda memiliki kendali penuh atas data Anda:
          </Text>
          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <Image source={ICONS.check} style={styles.checkIcon} resizeMode="contain" />
              <Text style={styles.bulletText}>
                <Text style={styles.bold}>Hapus Riwayat:</Text> Anda dapat menghapus riwayat scan kapan saja.
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <Image source={ICONS.check} style={styles.checkIcon} resizeMode="contain" />
              <Text style={styles.bulletText}>
                <Text style={styles.bold}>Hapus Favorit:</Text> Anda dapat menghapus resep dari daftar favorit.
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <Image source={ICONS.check} style={styles.checkIcon} resizeMode="contain" />
              <Text style={styles.bulletText}>
                <Text style={styles.bold}>Hapus Akun:</Text> Anda dapat menghapus akun dan semua data terkait secara permanen melalui menu Profil.
              </Text>
            </View>
          </View>
        </View>

        {/* Data Security */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Keamanan Data</Text>
          <Text style={styles.sectionText}>
            Kami menerapkan langkah-langkah keamanan untuk melindungi data Anda:
          </Text>
          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <View style={styles.bullet} />
              <Text style={styles.bulletText}>
                Kata sandi disimpan dalam bentuk terenkripsi (hashed).
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={styles.bullet} />
              <Text style={styles.bulletText}>
                Komunikasi menggunakan koneksi yang aman (HTTPS).
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={styles.bullet} />
              <Text style={styles.bulletText}>
                Akses ke database dibatasi dan dilindungi.
              </Text>
            </View>
          </View>
        </View>

        {/* Children Privacy */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Privasi Anak-anak</Text>
          <Text style={styles.sectionText}>
            Aplikasi CookLens tidak ditujukan untuk anak-anak di bawah 13 tahun. Kami tidak secara sengaja mengumpulkan data dari anak-anak di bawah usia tersebut.
          </Text>
        </View>

        {/* Policy Changes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Perubahan Kebijakan</Text>
          <Text style={styles.sectionText}>
            Kami dapat memperbarui Kebijakan Privasi ini dari waktu ke waktu. Perubahan akan diinformasikan melalui pembaruan aplikasi. Penggunaan berkelanjutan aplikasi setelah perubahan berarti Anda menyetujui kebijakan yang diperbarui.
          </Text>
        </View>

        {/* Contact */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Hubungi Kami</Text>
          <Text style={styles.sectionText}>
            Jika Anda memiliki pertanyaan tentang Kebijakan Privasi ini atau ingin menggunakan hak Anda terkait data pribadi, silakan hubungi kami:
          </Text>
          <TouchableOpacity style={styles.contactButton} onPress={handleEmailPress} activeOpacity={0.7}>
            <Image source={ICONS.email} style={styles.contactIcon} resizeMode="contain" />
            <Text style={styles.contactEmail}>cooklens.dev@gmail.com</Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Dengan menggunakan aplikasi CookLens, Anda menyetujui Kebijakan Privasi ini.
          </Text>
          <Text style={styles.copyright}>© 2025 CookLens. All rights reserved.</Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    width: 20,
    height: 20,
    tintColor: COLORS.primary,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 60,
  },
  appInfo: {
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  appName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  appDeveloper: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  lastUpdated: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
  section: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  highlightSection: {
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitleIcon: {
    width: 24,
    height: 24,
    tintColor: COLORS.primary,
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 12,
  },
  sectionText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  bulletList: {
    marginTop: 12,
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
    marginTop: 7,
    marginRight: 12,
  },
  checkIcon: {
    width: 12,
    height: 12,
    marginRight: 12,
    marginTop: 6,
    tintColor: COLORS.primary,
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  bold: {
    fontWeight: '600',
    color: COLORS.text,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
  },
  contactIcon: {
    width: 20,
    height: 20,
    marginRight: 12,
    tintColor: COLORS.primary,
  },
  contactEmail: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  },
  footer: {
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  footerText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 12,
  },
  copyright: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});

export default PrivacyPolicyScreen;