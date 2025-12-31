import React, {useState, useCallback} from 'react';
import {View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, Modal, Image, ActivityIndicator, KeyboardAvoidingView, Platform} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import {useFocusEffect} from '@react-navigation/native';
import {useAuth} from '../context/AuthContext';
import {historyService, userService} from '../services/api';

const COLORS = {
  primary: '#FF6B35', primaryLight: '#FFF0EB', background: '#F8FAFC', white: '#FFFFFF',
  text: '#1F2937', textSecondary: '#6B7280', border: '#E5E7EB', danger: '#EF4444',
  inputBg: '#F9FAFB', success: '#10B981', warning: '#F59E0B',
};

const ICONS = {
  editName: require('../assets/icons/ikon_edit_nama.png'),
  changePassword: require('../assets/icons/ikon_change_password.png'),
  profilePicture: require('../assets/icons/ikon_profile_picture.png'),
  showPassword: require('../assets/icons/ikon_show_password.png'),
  hidePassword: require('../assets/icons/ikon_hide_password.png'),
  chooseGallery: require('../assets/icons/ikon_chose_from_the_gallery.png'),
  removePhoto: require('../assets/icons/ikon_remove_photo.png'),
  camera: require('../assets/icons/ikon_camera.png'),
  arrowRight: require('../assets/icons/ikon_arrow_right.png'),
};

const ProfileScreen = () => {
  const {user, logout, updateUser} = useAuth();
  const [profileImage, setProfileImage] = useState(null);
  const [totalScans, setTotalScans] = useState(0);
  const [nameModalVisible, setNameModalVisible] = useState(false);
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [photoModalVisible, setPhotoModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [isGoogleUser, setIsGoogleUser] = useState(false);

  const getPasswordStrength = (pwd) => {
    if (!pwd) return {level: 0, label: '', color: COLORS.border};
    let strength = 0;
    if (pwd.length >= 6) strength++;
    if (pwd.length >= 8) strength++;
    if (/[A-Z]/.test(pwd)) strength++;
    if (/[0-9]/.test(pwd)) strength++;
    if (/[^A-Za-z0-9]/.test(pwd)) strength++;
    if (strength <= 1) return {level: 1, label: 'Lemah', color: COLORS.danger};
    if (strength <= 2) return {level: 2, label: 'Cukup', color: COLORS.warning};
    if (strength <= 3) return {level: 3, label: 'Baik', color: COLORS.warning};
    if (strength <= 4) return {level: 4, label: 'Kuat', color: COLORS.success};
    return {level: 5, label: 'Sangat Kuat', color: COLORS.success};
  };

  const getPasswordRequirements = (pwd) => {
    const requirements = [];
    if (pwd.length < 8) requirements.push('8 karakter');
    if (!/[A-Z]/.test(pwd)) requirements.push('1 huruf besar');
    if (!/[0-9]/.test(pwd)) requirements.push('1 angka');
    if (!/[^A-Za-z0-9]/.test(pwd)) requirements.push('1 simbol');
    return requirements;
  };

  const loadProfileImage = async () => {
    try {
      if (user?.email) {
        const savedImage = await AsyncStorage.getItem(`profileImage_${user.email}`);
        if (savedImage) setProfileImage(savedImage);
      }
    } catch (error) {
      console.log('Error loading profile image');
    }
  };

  const loadStats = async () => {
    try {
      const response = await historyService.getHistory();
      if (response.success && response.data) {
        const history = Array.isArray(response.data) ? response.data : [];
        setTotalScans(history.length);
      }
    } catch (error) {
      console.log('Error loading stats');
    }
  };

  const checkLoginMethod = async () => {
    try {
      const loginMethod = await AsyncStorage.getItem('loginMethod');
      setIsGoogleUser(loginMethod === 'google');
    } catch (error) {
      console.log('Error checking login method');
    }
  };

  // PERBAIKAN: Gunakan useFocusEffect agar data refresh setiap kali halaman dibuka
  useFocusEffect(
    useCallback(() => {
      loadProfileImage();
      loadStats();
      checkLoginMethod();
    }, [user])
  );

  const pickProfileImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        setProfileImage(imageUri);
        await AsyncStorage.setItem(`profileImage_${user.email}`, imageUri);
        setPhotoModalVisible(false);
      }
    } catch (error) {
      Alert.alert('Error', 'Gagal memilih gambar');
    }
  };

  const deleteProfileImage = async () => {
    Alert.alert('Hapus Foto', 'Yakin ingin menghapus foto profil?', [
      {text: 'Batal', style: 'cancel'},
      {text: 'Hapus', style: 'destructive', onPress: async () => {
        try {
          await AsyncStorage.removeItem(`profileImage_${user.email}`);
          setProfileImage(null);
          setPhotoModalVisible(false);
        } catch (error) {
          Alert.alert('Error', 'Gagal menghapus foto');
        }
      }},
    ]);
  };

  const handleUpdateName = async () => {
    if (!newName.trim()) {
      Alert.alert('Error', 'Silakan masukkan nama');
      return;
    }
    setLoading(true);
    try {
      const response = await userService.updateProfile({name: newName.trim()});
      if (response.success) {
        const updatedUser = {...user, name: newName.trim()};
        await updateUser(updatedUser);
        Alert.alert('Berhasil', 'Nama berhasil diperbarui');
        setNameModalVisible(false);
        setNewName('');
      } else {
        Alert.alert('Error', response.message || 'Gagal memperbarui nama');
      }
    } catch (error) {
      Alert.alert('Error', 'Gagal memperbarui nama');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!currentPassword) { Alert.alert('Error', 'Masukkan kata sandi saat ini'); return; }
    if (!newPassword) { Alert.alert('Error', 'Masukkan kata sandi baru'); return; }
    if (newPassword.length < 6) { Alert.alert('Error', 'Kata sandi minimal 6 karakter'); return; }
    if (newPassword !== confirmPassword) { Alert.alert('Error', 'Kata sandi tidak cocok'); return; }
    setLoading(true);
    try {
      const response = await userService.changePassword(currentPassword, newPassword);
      if (response.success) {
        Alert.alert('Berhasil', 'Kata sandi berhasil diperbarui');
        setPasswordModalVisible(false);
        setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
      } else {
        Alert.alert('Error', response.message || 'Gagal memperbarui kata sandi');
      }
    } catch (error) {
      Alert.alert('Error', 'Gagal memperbarui kata sandi');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) { Alert.alert('Error', 'Masukkan kata sandi untuk konfirmasi'); return; }
    Alert.alert('Hapus Akun', 'Tindakan ini tidak dapat dibatalkan. Semua data akan dihapus permanen. Yakin?', [
      {text: 'Batal', style: 'cancel'},
      {text: 'Hapus', style: 'destructive', onPress: async () => {
        setLoading(true);
        try {
          const response = await userService.deleteAccount(deletePassword);
          if (response.success) {
            Alert.alert('Akun Dihapus', 'Akun Anda telah berhasil dihapus.');
            setDeleteModalVisible(false);
            await AsyncStorage.removeItem(`profileImage_${user.email}`);
            logout();
          } else {
            Alert.alert('Error', response.message || 'Gagal menghapus akun');
          }
        } catch (error) {
          Alert.alert('Error', 'Gagal menghapus akun');
        } finally {
          setLoading(false);
        }
      }},
    ]);
  };

  const handleLogout = () => {
    Alert.alert('Keluar', 'Yakin ingin keluar?', [
      {text: 'Batal', style: 'cancel'},
      {text: 'Keluar', style: 'destructive', onPress: logout},
    ]);
  };

  const passwordStrength = getPasswordStrength(newPassword);
  const requirements = getPasswordRequirements(newPassword);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.profileHeader}>
          <TouchableOpacity style={styles.avatarContainer} onPress={() => setPhotoModalVisible(true)} activeOpacity={0.8}>
            {profileImage ? (
              <Image source={{uri: profileImage}} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>{(user?.name || 'U')[0].toUpperCase()}</Text>
              </View>
            )}
            <View style={styles.editBadge}><Image source={ICONS.camera} style={styles.editBadgeIcon} resizeMode="contain" /></View>
          </TouchableOpacity>
          <Text style={styles.userName}>{user?.name || 'Pengguna'}</Text>
          <Text style={styles.userEmail}>{user?.email || 'email@example.com'}</Text>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{totalScans}</Text>
            <Text style={styles.statLabel}>Total Scan</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pengaturan Akun</Text>
          <TouchableOpacity style={styles.menuItem} onPress={() => { setNewName(user?.name || ''); setNameModalVisible(true); }} activeOpacity={0.7}>
            <View style={styles.menuIconContainer}><Image source={ICONS.editName} style={styles.menuIcon} resizeMode="contain" /></View>
            <View style={styles.menuContent}><Text style={styles.menuText}>Ubah Nama</Text><Text style={styles.menuSubtext}>Perbarui nama tampilan Anda</Text></View>
            <Image source={ICONS.arrowRight} style={styles.menuArrowIcon} resizeMode="contain" />
          </TouchableOpacity>
          {!isGoogleUser && (
            <TouchableOpacity style={styles.menuItem} onPress={() => setPasswordModalVisible(true)} activeOpacity={0.7}>
              <View style={styles.menuIconContainer}><Image source={ICONS.changePassword} style={styles.menuIcon} resizeMode="contain" /></View>
              <View style={styles.menuContent}><Text style={styles.menuText}>Ubah Kata Sandi</Text><Text style={styles.menuSubtext}>Perbarui kata sandi akun Anda</Text></View>
              <Image source={ICONS.arrowRight} style={styles.menuArrowIcon} resizeMode="contain" />
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.menuItem} onPress={() => setPhotoModalVisible(true)} activeOpacity={0.7}>
            <View style={styles.menuIconContainer}><Image source={ICONS.profilePicture} style={styles.menuIcon} resizeMode="contain" /></View>
            <View style={styles.menuContent}><Text style={styles.menuText}>Foto Profil</Text><Text style={styles.menuSubtext}>Ubah atau hapus foto profil Anda</Text></View>
            <Image source={ICONS.arrowRight} style={styles.menuArrowIcon} resizeMode="contain" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.8}>
          <Text style={styles.logoutButtonText}>Keluar</Text>
        </TouchableOpacity>

        {!isGoogleUser && (
          <TouchableOpacity style={styles.deleteAccountButton} onPress={() => setDeleteModalVisible(true)} activeOpacity={0.8}>
            <Text style={styles.deleteAccountButtonText}>Hapus Akun</Text>
          </TouchableOpacity>
        )}

        <Text style={styles.versionText}>CookLens v1.0.0</Text>
      </ScrollView>

      {/* Name Modal */}
      <Modal visible={nameModalVisible} transparent={true} animationType="slide" onRequestClose={() => setNameModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{flex: 1}}>
          <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Ubah Nama</Text>
            <Text style={styles.modalLabel}>Nama Baru</Text>
            <TextInput style={styles.modalInput} placeholder="Masukkan nama baru" placeholderTextColor={COLORS.textSecondary} value={newName} onChangeText={setNewName} editable={!loading} />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.modalButton, styles.modalButtonCancel]} onPress={() => setNameModalVisible(false)} disabled={loading}><Text style={styles.modalButtonCancelText}>Batal</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.modalButtonPrimary]} onPress={handleUpdateName} disabled={loading}>
                {loading ? <ActivityIndicator color={COLORS.white} size="small" /> : <Text style={styles.modalButtonPrimaryText}>Simpan</Text>}
              </TouchableOpacity>
            </View>
          </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Password Modal */}
      <Modal visible={passwordModalVisible} transparent={true} animationType="slide" onRequestClose={() => setPasswordModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{flex: 1}}>
          <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Ubah Kata Sandi</Text>
            <Text style={styles.modalLabel}>Kata Sandi Saat Ini</Text>
            <View style={styles.modalPasswordContainer}>
              <TextInput style={styles.modalPasswordInput} placeholder="Masukkan kata sandi saat ini" placeholderTextColor={COLORS.textSecondary} value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry={!showCurrentPassword} editable={!loading} />
              <TouchableOpacity style={styles.eyeButton} onPress={() => setShowCurrentPassword(!showCurrentPassword)}>
                <Image source={showCurrentPassword ? ICONS.hidePassword : ICONS.showPassword} style={styles.eyeIcon} resizeMode="contain" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalLabel}>Kata Sandi Baru</Text>
            <View style={styles.modalPasswordContainer}>
              <TextInput style={styles.modalPasswordInput} placeholder="Masukkan kata sandi baru" placeholderTextColor={COLORS.textSecondary} value={newPassword} onChangeText={setNewPassword} secureTextEntry={!showNewPassword} editable={!loading} />
              <TouchableOpacity style={styles.eyeButton} onPress={() => setShowNewPassword(!showNewPassword)}>
                <Image source={showNewPassword ? ICONS.hidePassword : ICONS.showPassword} style={styles.eyeIcon} resizeMode="contain" />
              </TouchableOpacity>
            </View>
            {newPassword.length > 0 && (
              <View style={styles.strengthSection}>
                <View style={styles.strengthContainer}>
                  {[1,2,3,4,5].map((level) => (<View key={level} style={[styles.strengthBar, {backgroundColor: level <= passwordStrength.level ? passwordStrength.color : COLORS.border}]} />))}
                  <Text style={[styles.strengthLabel, {color: passwordStrength.color}]}>{passwordStrength.label}</Text>
                </View>
                {requirements.length > 0 && <Text style={styles.requirementsText}>Perlu: {requirements.join(', ')}</Text>}
              </View>
            )}
            <Text style={styles.modalLabel}>Konfirmasi Kata Sandi</Text>
            <View style={styles.modalPasswordContainer}>
              <TextInput style={styles.modalPasswordInput} placeholder="Konfirmasi kata sandi baru" placeholderTextColor={COLORS.textSecondary} value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry={!showConfirmPassword} editable={!loading} />
              <TouchableOpacity style={styles.eyeButton} onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                <Image source={showConfirmPassword ? ICONS.hidePassword : ICONS.showPassword} style={styles.eyeIcon} resizeMode="contain" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.modalButton, styles.modalButtonCancel]} onPress={() => { setPasswordModalVisible(false); setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); }} disabled={loading}><Text style={styles.modalButtonCancelText}>Batal</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.modalButtonPrimary]} onPress={handleUpdatePassword} disabled={loading}>
                {loading ? <ActivityIndicator color={COLORS.white} size="small" /> : <Text style={styles.modalButtonPrimaryText}>Simpan</Text>}
              </TouchableOpacity>
            </View>
          </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Photo Modal */}
      <Modal visible={photoModalVisible} transparent={true} animationType="slide" onRequestClose={() => setPhotoModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Foto Profil</Text>
            <TouchableOpacity style={styles.photoOption} onPress={pickProfileImage} activeOpacity={0.7}>
              <Image source={ICONS.chooseGallery} style={styles.photoOptionIcon} resizeMode="contain" />
              <Text style={styles.photoOptionText}>Pilih dari Galeri</Text>
            </TouchableOpacity>
            {profileImage && (
              <TouchableOpacity style={[styles.photoOption, styles.photoOptionDanger]} onPress={deleteProfileImage} activeOpacity={0.7}>
                <Image source={ICONS.removePhoto} style={[styles.photoOptionIcon, {tintColor: COLORS.danger}]} resizeMode="contain" />
                <Text style={[styles.photoOptionText, {color: COLORS.danger}]}>Hapus Foto</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.cancelButton} onPress={() => setPhotoModalVisible(false)} activeOpacity={0.8}>
              <Text style={styles.cancelButtonText}>Batal</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Delete Account Modal */}
      <Modal visible={deleteModalVisible} transparent={true} animationType="slide" onRequestClose={() => setDeleteModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{flex: 1}}>
          <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={[styles.modalTitle, {color: COLORS.danger}]}>Hapus Akun</Text>
            <Text style={styles.deleteWarning}>Peringatan: Tindakan ini tidak dapat dibatalkan. Semua data Anda akan dihapus secara permanen.</Text>
            <Text style={styles.modalLabel}>Konfirmasi Kata Sandi</Text>
            <View style={styles.modalPasswordContainer}>
              <TextInput style={styles.modalPasswordInput} placeholder="Masukkan kata sandi Anda" placeholderTextColor={COLORS.textSecondary} value={deletePassword} onChangeText={setDeletePassword} secureTextEntry={!showDeletePassword} editable={!loading} />
              <TouchableOpacity style={styles.eyeButton} onPress={() => setShowDeletePassword(!showDeletePassword)}>
                <Image source={showDeletePassword ? ICONS.hidePassword : ICONS.showPassword} style={styles.eyeIcon} resizeMode="contain" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.modalButton, styles.modalButtonCancel]} onPress={() => { setDeleteModalVisible(false); setDeletePassword(''); }} disabled={loading}><Text style={styles.modalButtonCancelText}>Batal</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.deleteButton]} onPress={handleDeleteAccount} disabled={loading}>
                {loading ? <ActivityIndicator color={COLORS.white} size="small" /> : <Text style={styles.deleteButtonText}>Hapus Akun</Text>}
              </TouchableOpacity>
            </View>
          </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: COLORS.background},
  scrollContent: {padding: 20, paddingBottom: 120},
  profileHeader: {alignItems: 'center', marginBottom: 24},
  avatarContainer: {position: 'relative', marginBottom: 16},
  avatar: {width: 100, height: 100, borderRadius: 50},
  avatarPlaceholder: {width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center'},
  avatarText: {fontSize: 40, fontWeight: 'bold', color: COLORS.white},
  editBadge: {position: 'absolute', bottom: 0, right: 0, width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: COLORS.primary},
  editBadgeIcon: {width: 18, height: 18, tintColor: COLORS.primary},
  userName: {fontSize: 24, fontWeight: 'bold', color: COLORS.text},
  userEmail: {fontSize: 14, color: COLORS.textSecondary, marginTop: 4},
  statsContainer: {flexDirection: 'row', justifyContent: 'center', marginBottom: 24},
  statItem: {backgroundColor: COLORS.white, borderRadius: 16, padding: 20, alignItems: 'center', minWidth: 120, shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2},
  statNumber: {fontSize: 28, fontWeight: 'bold', color: COLORS.primary},
  statLabel: {fontSize: 14, color: COLORS.textSecondary, marginTop: 4},
  section: {backgroundColor: COLORS.white, borderRadius: 16, padding: 8, marginBottom: 16, shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2},
  sectionTitle: {fontSize: 14, fontWeight: '600', color: COLORS.textSecondary, marginLeft: 16, marginTop: 12, marginBottom: 8},
  menuItem: {flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12},
  menuIconContainer: {width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center'},
  menuIcon: {width: 24, height: 24},
  menuContent: {flex: 1, marginLeft: 16},
  menuText: {fontSize: 16, fontWeight: '600', color: COLORS.text},
  menuSubtext: {fontSize: 13, color: COLORS.textSecondary, marginTop: 2},
  menuArrowIcon: {width: 20, height: 20, tintColor: COLORS.textSecondary},
  logoutButton: {backgroundColor: COLORS.white, borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 12, borderWidth: 1, borderColor: COLORS.primary},
  logoutButtonText: {color: COLORS.primary, fontSize: 16, fontWeight: '600'},
  deleteAccountButton: {backgroundColor: COLORS.white, borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 24, borderWidth: 1, borderColor: COLORS.danger},
  deleteAccountButtonText: {color: COLORS.danger, fontSize: 16, fontWeight: '600'},
  versionText: {textAlign: 'center', fontSize: 12, color: COLORS.textSecondary, marginBottom: 20},
  modalOverlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center'},
  modalContent: {backgroundColor: COLORS.white, borderRadius: 20, padding: 24, width: '85%', maxWidth: 400},
  modalTitle: {fontSize: 20, fontWeight: 'bold', color: COLORS.text, textAlign: 'center', marginBottom: 20},
  modalLabel: {fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 8},
  modalInput: {backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, padding: 16, fontSize: 16, color: COLORS.text, marginBottom: 20},
  modalPasswordContainer: {flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, marginBottom: 16},
  modalPasswordInput: {flex: 1, padding: 16, fontSize: 16, color: COLORS.text},
  eyeButton: {padding: 16},
  eyeIcon: {width: 24, height: 24},
  strengthSection: {marginTop: -8, marginBottom: 16},
  strengthContainer: {flexDirection: 'row', alignItems: 'center'},
  strengthBar: {flex: 1, height: 4, borderRadius: 2, marginRight: 4},
  strengthLabel: {fontSize: 11, fontWeight: '600', marginLeft: 6, minWidth: 70},
  requirementsText: {fontSize: 11, color: COLORS.warning, marginTop: 4},
  modalButtons: {flexDirection: 'row', gap: 12},
  modalButton: {flex: 1, padding: 16, borderRadius: 12, alignItems: 'center'},
  modalButtonCancel: {backgroundColor: COLORS.inputBg},
  modalButtonPrimary: {backgroundColor: COLORS.primary},
  modalButtonCancelText: {color: COLORS.text, fontWeight: '600'},
  modalButtonPrimaryText: {color: COLORS.white, fontWeight: '600'},
  photoOption: {flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, backgroundColor: COLORS.inputBg, marginBottom: 12},
  photoOptionDanger: {backgroundColor: '#FEE2E2'},
  photoOptionIcon: {width: 24, height: 24, marginRight: 16},
  photoOptionText: {fontSize: 16, fontWeight: '500', color: COLORS.text},
  cancelButton: {padding: 16, alignItems: 'center'},
  cancelButtonText: {color: COLORS.textSecondary, fontSize: 16, fontWeight: '600'},
  deleteWarning: {backgroundColor: '#FEE2E2', borderRadius: 12, padding: 16, marginBottom: 20, fontSize: 14, color: COLORS.danger, textAlign: 'center'},
  deleteButton: {backgroundColor: COLORS.danger},
  deleteButtonText: {color: COLORS.white, fontWeight: '600'},
});

export default ProfileScreen;