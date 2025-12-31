import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  Modal,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {GoogleSignin, statusCodes} from '@react-native-google-signin/google-signin';
import {useAuth} from '../context/AuthContext';
import {authService} from '../services/api';

const COLORS = {
  primary: '#FF6B35',
  background: '#F8FAFC',
  white: '#FFFFFF',
  text: '#1F2937',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  inputBg: '#F9FAFB',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  googleBtn: '#FFFFFF',
  googleBorder: '#E5E7EB',
  warningLight: '#FEF3C7',
};

const ICONS = {
  showPassword: require('../assets/icons/ikon_show_password.png'),
  hidePassword: require('../assets/icons/ikon_hide_password.png'),
  google: require('../assets/icons/ikon_google.png'),
  check: require('../assets/icons/ikon_check.png'),
};

// Web Client ID dari Firebase Console
const WEB_CLIENT_ID = '697293420976-9c54m8rg750eqn7ufs624h1e20gatahi.apps.googleusercontent.com';

const LoginScreen = ({navigation}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  
  const [forgotModalVisible, setForgotModalVisible] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  
  const {login, loginWithGoogle} = useAuth();

  // Konfigurasi Google Sign-In saat komponen mount
  useEffect(() => {
    GoogleSignin.configure({
      webClientId: WEB_CLIENT_ID,
      offlineAccess: true,
    });
  }, []);

  const getPasswordStrength = (pwd) => {
    if (!pwd) return {level: 0, label: '', color: COLORS.border};
    let strength = 0;
    if (pwd.length >= 6) strength++;
    if (pwd.length >= 8) strength++;
    if (/[A-Z]/.test(pwd)) strength++;
    if (/[0-9]/.test(pwd)) strength++;
    if (/[^A-Za-z0-9]/.test(pwd)) strength++;
    if (strength <= 1) return {level: 1, label: 'Lemah', color: COLORS.error};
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

  const handleLogin = async () => {
    if (!email.trim()) {
      Alert.alert('Email Diperlukan', 'Silakan masukkan alamat email Anda');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert('Email Tidak Valid', 'Silakan masukkan alamat email yang valid');
      return;
    }
    if (!password) {
      Alert.alert('Kata Sandi Diperlukan', 'Silakan masukkan kata sandi Anda');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Kata Sandi Tidak Valid', 'Kata sandi minimal 6 karakter');
      return;
    }

    setLoading(true);
    try {
      const result = await login(email.trim().toLowerCase(), password);
      
      if (!result.success) {
        if (result.requireVerification) {
          Alert.alert(
            'Verifikasi Diperlukan',
            result.message || 'Email belum diverifikasi',
            [{
              text: 'Verifikasi Sekarang',
              onPress: () => navigation.navigate('EmailVerification', { email: result.email || email.trim().toLowerCase() })
            }]
          );
        } else {
          Alert.alert('Gagal Masuk', result.message || 'Email atau kata sandi salah');
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Terjadi kesalahan yang tidak terduga');
    } finally {
      setLoading(false);
    }
  };

  // Google Sign-In Handler - FUNCTIONAL
  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    try {
      // Cek Play Services tersedia
      await GoogleSignin.hasPlayServices({showPlayServicesUpdateDialog: true});
      
      // Sign out dulu untuk memastikan fresh login (opsional)
      await GoogleSignin.signOut();
      
      // Lakukan Sign In
      const userInfo = await GoogleSignin.signIn();
      
      console.log('Google Sign-In Success:', userInfo);
      
      // Ambil idToken untuk dikirim ke backend
      const idToken = userInfo.data?.idToken || userInfo.idToken;
      const googleUser = userInfo.data?.user || userInfo.user;
      
      // Kirim ke backend untuk autentikasi
      const result = await authService.googleSignIn(idToken);
      
      if (result.success) {
        // Login berhasil via backend
        await loginWithGoogle(result.data.token, result.data.user);
        Alert.alert('Berhasil', `Selamat datang, ${result.data.user.name}!`);
      } else {
        // Backend gagal, gunakan data Google langsung
        console.log('Backend Google Auth error:', result.message);
        await loginWithGoogle(null, {
          id: googleUser.id,
          name: googleUser.name,
          email: googleUser.email,
          profilePicture: googleUser.photo,
        });
        Alert.alert('Berhasil', `Selamat datang, ${googleUser.name}!`);
      }
    } catch (error) {
      console.log('Google Sign-In Error:', error);
      
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        // User membatalkan login
        console.log('User cancelled Google Sign-In');
      } else if (error.code === statusCodes.IN_PROGRESS) {
        Alert.alert('Mohon Tunggu', 'Proses login sedang berlangsung');
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        Alert.alert(
          'Google Play Services',
          'Google Play Services tidak tersedia atau perlu diupdate di perangkat Anda'
        );
      } else {
        Alert.alert('Error', 'Gagal masuk dengan Google. Silakan coba lagi.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleForgotPassword = () => {
    setForgotEmail('');
    setResetCode('');
    setNewPassword('');
    setConfirmNewPassword('');
    setResetStep(1);
    setForgotModalVisible(true);
  };

  const handleSendResetCode = async () => {
    if (!forgotEmail.trim()) {
      Alert.alert('Email Diperlukan', 'Silakan masukkan alamat email Anda');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(forgotEmail.trim())) {
      Alert.alert('Email Tidak Valid', 'Silakan masukkan alamat email yang valid');
      return;
    }

    setForgotLoading(true);
    try {
      const response = await authService.forgotPassword(forgotEmail.trim().toLowerCase());
      if (response.success) {
        Alert.alert('Berhasil', 'Kode reset telah dikirim ke email Anda. Silakan cek inbox atau folder spam.',
          [{text: 'OK', onPress: () => setResetStep(2)}]);
      } else {
        Alert.alert('Error', response.message || 'Gagal mengirim kode reset');
      }
    } catch (error) {
      Alert.alert('Error', 'Terjadi kesalahan yang tidak terduga');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleVerifyCode = () => {
    if (!resetCode.trim()) {
      Alert.alert('Kode Diperlukan', 'Silakan masukkan kode reset');
      return;
    }
    if (resetCode.length !== 6) {
      Alert.alert('Kode Tidak Valid', 'Kode reset harus 6 digit');
      return;
    }
    setResetStep(3);
  };

  const handleResetPassword = async () => {
    if (!newPassword) {
      Alert.alert('Kata Sandi Diperlukan', 'Silakan masukkan kata sandi baru');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Kata Sandi Lemah', 'Kata sandi minimal 6 karakter');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      Alert.alert('Kata Sandi Tidak Cocok', 'Konfirmasi kata sandi tidak sama');
      return;
    }

    setForgotLoading(true);
    try {
      const response = await authService.resetPassword(forgotEmail.trim().toLowerCase(), resetCode, newPassword);
      if (response.success) {
        Alert.alert('Berhasil', 'Kata sandi berhasil direset. Silakan masuk.',
          [{text: 'OK', onPress: () => { setForgotModalVisible(false); setEmail(forgotEmail); }}]);
      } else {
        Alert.alert('Error', response.message || 'Gagal reset kata sandi');
      }
    } catch (error) {
      Alert.alert('Error', 'Terjadi kesalahan yang tidak terduga');
    } finally {
      setForgotLoading(false);
    }
  };

  const closeForgotModal = () => {
    setForgotModalVisible(false);
    setResetStep(1);
    setForgotEmail('');
    setResetCode('');
    setNewPassword('');
    setConfirmNewPassword('');
  };

  const passwordStrength = getPasswordStrength(newPassword);
  const requirements = getPasswordRequirements(newPassword);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          
          <View style={styles.logoContainer}>
            <View style={styles.logoWrapper}>
              <Image source={require('../assets/logo.png')} style={styles.logo} resizeMode="contain" />
            </View>
          </View>

          <Text style={styles.title}>Selamat Datang</Text>
          <Text style={styles.subtitle}>Masuk untuk melanjutkan</Text>

          <View style={styles.formCard}>
            <Text style={styles.label}>Email</Text>
            <TextInput style={styles.input} placeholder="Masukkan email Anda" placeholderTextColor={COLORS.textSecondary}
              value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} editable={!loading} />

            <Text style={styles.label}>Kata Sandi</Text>
            <View style={styles.passwordContainer}>
              <TextInput style={styles.passwordInput} placeholder="Masukkan kata sandi Anda" placeholderTextColor={COLORS.textSecondary}
                value={password} onChangeText={setPassword} secureTextEntry={!showPassword} editable={!loading} />
              <TouchableOpacity style={styles.eyeButton} onPress={() => setShowPassword(!showPassword)}>
                <Image source={showPassword ? ICONS.hidePassword : ICONS.showPassword} style={styles.eyeIcon} resizeMode="contain" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.forgotPasswordButton} onPress={handleForgotPassword} disabled={loading}>
              <Text style={styles.forgotPasswordText}>Lupa Kata Sandi?</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.loginButton, loading && styles.loginButtonDisabled]} onPress={handleLogin} disabled={loading} activeOpacity={0.8}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.loginButtonText}>Masuk</Text>}
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>Atau masuk dengan</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Google Sign-In Button */}
            <TouchableOpacity 
              style={[styles.googleButton, googleLoading && styles.googleButtonDisabled]} 
              onPress={handleGoogleSignIn} 
              disabled={googleLoading || loading} 
              activeOpacity={0.8}>
              {googleLoading ? (
                <ActivityIndicator color={COLORS.text} />
              ) : (
                <>
                  <Image source={ICONS.google} style={styles.googleIcon} resizeMode="contain" />
                  <Text style={styles.googleButtonText}>Masuk dengan Google</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.registerContainer}>
            <Text style={styles.registerText}>Belum punya akun? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')} disabled={loading}>
              <Text style={styles.registerLink}>Daftar</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.privacyContainer} onPress={() => navigation.navigate('PrivacyPolicy')} activeOpacity={0.7}>
            <Text style={styles.privacyText}>Dengan masuk, Anda menyetujui </Text>
            <Text style={styles.privacyLink}>Kebijakan Privasi</Text>
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>

      {/* Forgot Password Modal */}
      <Modal visible={forgotModalVisible} transparent={true} animationType="slide" onRequestClose={closeForgotModal}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{flex: 1}}>
          <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {resetStep === 1 && (
              <>
                <Text style={styles.modalTitle}>Lupa Kata Sandi</Text>
                <Text style={styles.modalSubtitle}>Masukkan email Anda untuk menerima kode reset</Text>
                <Text style={styles.modalLabel}>Email</Text>
                <TextInput style={styles.modalInput} placeholder="Masukkan email Anda" placeholderTextColor={COLORS.textSecondary}
                  value={forgotEmail} onChangeText={setForgotEmail} keyboardType="email-address" autoCapitalize="none" editable={!forgotLoading} />
                <View style={styles.modalButtons}>
                  <TouchableOpacity style={[styles.modalButton, styles.modalButtonCancel]} onPress={closeForgotModal} disabled={forgotLoading}>
                    <Text style={styles.modalButtonCancelText}>Batal</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.modalButton, styles.modalButtonPrimary]} onPress={handleSendResetCode} disabled={forgotLoading}>
                    {forgotLoading ? <ActivityIndicator color={COLORS.white} size="small" /> : <Text style={styles.modalButtonPrimaryText}>Kirim</Text>}
                  </TouchableOpacity>
                </View>
              </>
            )}
            {resetStep === 2 && (
              <>
                <Text style={styles.modalTitle}>Masukkan Kode</Text>
                <Text style={styles.modalSubtitle}>Masukkan kode 6 digit yang dikirim ke email Anda</Text>
                <Text style={styles.modalLabel}>Kode Reset</Text>
                <TextInput style={[styles.modalInput, styles.codeInput]} placeholder="000000" placeholderTextColor={COLORS.textSecondary}
                  value={resetCode} onChangeText={setResetCode} keyboardType="number-pad" maxLength={6} editable={!forgotLoading} />
                <View style={styles.modalButtons}>
                  <TouchableOpacity style={[styles.modalButton, styles.modalButtonCancel]} onPress={() => setResetStep(1)} disabled={forgotLoading}>
                    <Text style={styles.modalButtonCancelText}>Kembali</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.modalButton, styles.modalButtonPrimary]} onPress={handleVerifyCode} disabled={forgotLoading}>
                    <Text style={styles.modalButtonPrimaryText}>Verifikasi</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
            {resetStep === 3 && (
              <>
                <Text style={styles.modalTitle}>Kata Sandi Baru</Text>
                <Text style={styles.modalSubtitle}>Buat kata sandi baru untuk akun Anda</Text>
                <Text style={styles.modalLabel}>Kata Sandi Baru</Text>
                <View style={styles.modalPasswordContainer}>
                  <TextInput style={styles.modalPasswordInput} placeholder="Masukkan kata sandi baru" placeholderTextColor={COLORS.textSecondary}
                    value={newPassword} onChangeText={setNewPassword} secureTextEntry={!showNewPassword} editable={!forgotLoading} />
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
                  <TextInput style={styles.modalPasswordInput} placeholder="Konfirmasi kata sandi baru" placeholderTextColor={COLORS.textSecondary}
                    value={confirmNewPassword} onChangeText={setConfirmNewPassword} secureTextEntry={!showConfirmNewPassword} editable={!forgotLoading} />
                  <TouchableOpacity style={styles.eyeButton} onPress={() => setShowConfirmNewPassword(!showConfirmNewPassword)}>
                    <Image source={showConfirmNewPassword ? ICONS.hidePassword : ICONS.showPassword} style={styles.eyeIcon} resizeMode="contain" />
                  </TouchableOpacity>
                </View>
                <View style={styles.modalButtons}>
                  <TouchableOpacity style={[styles.modalButton, styles.modalButtonCancel]} onPress={() => setResetStep(2)} disabled={forgotLoading}>
                    <Text style={styles.modalButtonCancelText}>Kembali</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.modalButton, styles.modalButtonPrimary]} onPress={handleResetPassword} disabled={forgotLoading}>
                    {forgotLoading ? <ActivityIndicator color={COLORS.white} size="small" /> : <Text style={styles.modalButtonPrimaryText}>Reset</Text>}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: COLORS.background},
  keyboardView: {flex: 1},
  scrollContainer: {flexGrow: 1, justifyContent: 'center', padding: 24},
  logoContainer: {alignItems: 'center', marginBottom: 24},
  logoWrapper: {width: 120, height: 120, borderRadius: 60, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4, overflow: 'hidden'},
  logo: {width: 100, height: 100},
  title: {fontSize: 28, fontWeight: 'bold', color: COLORS.text, textAlign: 'center', marginBottom: 8},
  subtitle: {fontSize: 16, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 32},
  formCard: {backgroundColor: COLORS.white, borderRadius: 16, padding: 24, shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2},
  label: {fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 8},
  input: {backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, padding: 16, fontSize: 16, marginBottom: 20, color: COLORS.text},
  passwordContainer: {flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, marginBottom: 8},
  passwordInput: {flex: 1, padding: 16, fontSize: 16, color: COLORS.text},
  eyeButton: {padding: 16},
  eyeIcon: {width: 24, height: 24},
  forgotPasswordButton: {alignSelf: 'flex-end', marginBottom: 20},
  forgotPasswordText: {color: COLORS.primary, fontSize: 14, fontWeight: '600'},
  loginButton: {backgroundColor: COLORS.primary, borderRadius: 12, padding: 16, alignItems: 'center'},
  loginButtonDisabled: {backgroundColor: '#FFB299'},
  loginButtonText: {color: '#fff', fontSize: 16, fontWeight: '600'},
  
  // Divider
  dividerContainer: {flexDirection: 'row', alignItems: 'center', marginVertical: 20},
  dividerLine: {flex: 1, height: 1, backgroundColor: COLORS.border},
  dividerText: {marginHorizontal: 16, fontSize: 13, color: COLORS.textSecondary},
  
  // Google Button
  googleButton: {
    backgroundColor: COLORS.googleBtn,
    borderWidth: 1,
    borderColor: COLORS.googleBorder,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleButtonDisabled: {opacity: 0.7},
  googleIcon: {width: 20, height: 20, marginRight: 12},
  googleButtonText: {fontSize: 16, fontWeight: '600', color: COLORS.text},
  
  registerContainer: {flexDirection: 'row', justifyContent: 'center', marginTop: 24},
  registerText: {color: COLORS.textSecondary, fontSize: 14},
  registerLink: {color: COLORS.primary, fontSize: 14, fontWeight: '600'},
  privacyContainer: {flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', marginTop: 16, paddingHorizontal: 20},
  privacyText: {color: COLORS.textSecondary, fontSize: 12},
  privacyLink: {color: COLORS.primary, fontSize: 12, fontWeight: '600'},
  modalOverlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center'},
  modalContent: {backgroundColor: COLORS.white, borderRadius: 20, padding: 24, width: '85%', maxWidth: 400},
  modalTitle: {fontSize: 20, fontWeight: 'bold', color: COLORS.text, textAlign: 'center', marginBottom: 8},
  modalSubtitle: {fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 20},
  modalLabel: {fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 8},
  modalInput: {backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, padding: 16, fontSize: 16, color: COLORS.text, marginBottom: 20},
  codeInput: {textAlign: 'center', fontSize: 24, letterSpacing: 8},
  modalPasswordContainer: {flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, marginBottom: 16},
  modalPasswordInput: {flex: 1, padding: 16, fontSize: 16, color: COLORS.text},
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
});

export default LoginScreen;