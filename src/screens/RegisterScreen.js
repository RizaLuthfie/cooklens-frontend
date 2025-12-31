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

const RegisterScreen = ({navigation}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [agreeToPrivacy, setAgreeToPrivacy] = useState(false);

  const {loginWithGoogle} = useAuth();

  // Konfigurasi Google Sign-In saat komponen mount
  useEffect(() => {
    GoogleSignin.configure({
      webClientId: WEB_CLIENT_ID,
      offlineAccess: true,
    });
  }, []);

  const getPasswordStrength = () => {
    if (!password) return {level: 0, label: '', color: COLORS.border};
    let strength = 0;
    if (password.length >= 6) strength++;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    if (strength <= 1) return {level: 1, label: 'Lemah', color: COLORS.error};
    if (strength <= 2) return {level: 2, label: 'Cukup', color: COLORS.warning};
    if (strength <= 3) return {level: 3, label: 'Baik', color: COLORS.warning};
    if (strength <= 4) return {level: 4, label: 'Kuat', color: COLORS.success};
    return {level: 5, label: 'Sangat Kuat', color: COLORS.success};
  };

  const passwordStrength = getPasswordStrength();

  const getPasswordRequirements = () => {
    const requirements = [];
    if (password.length < 8) requirements.push('8 karakter');
    if (!/[A-Z]/.test(password)) requirements.push('1 huruf besar');
    if (!/[0-9]/.test(password)) requirements.push('1 angka');
    if (!/[^A-Za-z0-9]/.test(password)) requirements.push('1 simbol');
    return requirements;
  };

  const handleRegister = async () => {
    if (!name.trim()) {
      Alert.alert('Nama Diperlukan', 'Silakan masukkan nama lengkap Anda');
      return;
    }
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
      Alert.alert('Kata Sandi Diperlukan', 'Silakan buat kata sandi');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Kata Sandi Lemah', 'Kata sandi minimal 6 karakter');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Kata Sandi Tidak Cocok', 'Konfirmasi kata sandi tidak sama');
      return;
    }
    if (!agreeToPrivacy) {
      Alert.alert('Persetujuan Diperlukan', 'Anda harus menyetujui Kebijakan Privasi untuk melanjutkan');
      return;
    }

    setLoading(true);
    try {
      const result = await authService.register(name.trim(), email.trim().toLowerCase(), password);
      
      if (result.success) {
        Alert.alert(
          'Verifikasi Email',
          'Kode verifikasi telah dikirim ke email Anda. Silakan cek inbox atau folder spam.',
          [{
            text: 'OK',
            onPress: () => navigation.navigate('EmailVerification', { email: email.trim().toLowerCase() })
          }]
        );
      } else if (result.requireVerification) {
        Alert.alert(
          'Verifikasi Diperlukan',
          result.message,
          [{
            text: 'Verifikasi Sekarang',
            onPress: () => navigation.navigate('EmailVerification', { email: result.email || email.trim().toLowerCase() })
          }]
        );
      } else {
        Alert.alert('Pendaftaran Gagal', result.message || 'Silakan coba lagi');
      }
    } catch (error) {
      Alert.alert('Error', 'Terjadi kesalahan yang tidak terduga');
    } finally {
      setLoading(false);
    }
  };

  // Google Sign-Up Handler - FUNCTIONAL
  const handleGoogleSignUp = async () => {
    setGoogleLoading(true);
    try {
      // Cek Play Services tersedia
      await GoogleSignin.hasPlayServices({showPlayServicesUpdateDialog: true});
      
      // Sign out dulu untuk memastikan fresh login (opsional)
      await GoogleSignin.signOut();
      
      // Lakukan Sign In
      const userInfo = await GoogleSignin.signIn();
      
      console.log('Google Sign-Up Success:', userInfo);
      
      // Ambil idToken untuk dikirim ke backend
      const idToken = userInfo.data?.idToken || userInfo.idToken;
      const googleUser = userInfo.data?.user || userInfo.user;
      
      // Kirim ke backend untuk autentikasi/registrasi
      const result = await authService.googleSignIn(idToken);
      
      if (result.success) {
        // Login/Register berhasil via backend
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
      console.log('Google Sign-Up Error:', error);
      
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        // User membatalkan login
        console.log('User cancelled Google Sign-Up');
      } else if (error.code === statusCodes.IN_PROGRESS) {
        Alert.alert('Mohon Tunggu', 'Proses pendaftaran sedang berlangsung');
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        Alert.alert(
          'Google Play Services',
          'Google Play Services tidak tersedia atau perlu diupdate di perangkat Anda'
        );
      } else {
        Alert.alert('Error', 'Gagal daftar dengan Google. Silakan coba lagi.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const requirements = getPasswordRequirements();

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          
          <Text style={styles.title}>Buat Akun</Text>
          <Text style={styles.subtitle}>Daftar untuk memulai</Text>

          <View style={styles.formCard}>
            <Text style={styles.label}>Nama</Text>
            <TextInput style={styles.input} placeholder="Masukkan nama lengkap Anda" placeholderTextColor={COLORS.textSecondary}
              value={name} onChangeText={setName} autoCapitalize="words" editable={!loading} />

            <Text style={styles.label}>Email</Text>
            <TextInput style={styles.input} placeholder="Masukkan email Anda" placeholderTextColor={COLORS.textSecondary}
              value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} editable={!loading} />

            <Text style={styles.label}>Kata Sandi</Text>
            <View style={styles.passwordContainer}>
              <TextInput style={styles.passwordInput} placeholder="Buat kata sandi" placeholderTextColor={COLORS.textSecondary}
                value={password} onChangeText={setPassword} secureTextEntry={!showPassword} editable={!loading} />
              <TouchableOpacity style={styles.eyeButton} onPress={() => setShowPassword(!showPassword)}>
                <Image source={showPassword ? ICONS.hidePassword : ICONS.showPassword} style={styles.eyeIcon} resizeMode="contain" />
              </TouchableOpacity>
            </View>

            {password.length > 0 && (
              <>
                <View style={styles.strengthContainer}>
                  {[1,2,3,4,5].map((level) => (
                    <View key={level} style={[styles.strengthBar, {backgroundColor: level <= passwordStrength.level ? passwordStrength.color : COLORS.border}]} />
                  ))}
                  <Text style={[styles.strengthLabel, {color: passwordStrength.color}]}>{passwordStrength.label}</Text>
                </View>
                {requirements.length > 0 && (
                  <View style={styles.requirementsContainer}>
                    <Text style={styles.requirementsTitle}>Kata sandi perlu:</Text>
                    {requirements.map((req, index) => (<Text key={index} style={styles.requirementItem}>• {req}</Text>))}
                  </View>
                )}
              </>
            )}

            <Text style={styles.label}>Konfirmasi Kata Sandi</Text>
            <View style={styles.passwordContainer}>
              <TextInput style={styles.passwordInput} placeholder="Konfirmasi kata sandi Anda" placeholderTextColor={COLORS.textSecondary}
                value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry={!showConfirmPassword} editable={!loading} />
              <TouchableOpacity style={styles.eyeButton} onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                <Image source={showConfirmPassword ? ICONS.hidePassword : ICONS.showPassword} style={styles.eyeIcon} resizeMode="contain" />
              </TouchableOpacity>
            </View>

            {/* Privacy Policy Checkbox - dengan PNG Icon */}
            <TouchableOpacity style={styles.checkboxContainer} onPress={() => setAgreeToPrivacy(!agreeToPrivacy)} activeOpacity={0.7}>
              <View style={[styles.checkbox, agreeToPrivacy && styles.checkboxChecked]}>
                {agreeToPrivacy && <Image source={ICONS.check} style={styles.checkmarkIcon} resizeMode="contain" />}
              </View>
              <View style={styles.checkboxTextContainer}>
                <Text style={styles.checkboxText}>Saya menyetujui </Text>
                <TouchableOpacity onPress={() => navigation.navigate('PrivacyPolicy')}>
                  <Text style={styles.privacyLink}>Kebijakan Privasi</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.registerButton, loading && styles.registerButtonDisabled]} onPress={handleRegister} disabled={loading} activeOpacity={0.8}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.registerButtonText}>Daftar</Text>}
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>Atau daftar dengan</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Google Sign-Up Button */}
            <TouchableOpacity 
              style={[styles.googleButton, googleLoading && styles.googleButtonDisabled]} 
              onPress={handleGoogleSignUp} 
              disabled={googleLoading || loading} 
              activeOpacity={0.8}>
              {googleLoading ? (
                <ActivityIndicator color={COLORS.text} />
              ) : (
                <>
                  <Image source={ICONS.google} style={styles.googleIcon} resizeMode="contain" />
                  <Text style={styles.googleButtonText}>Daftar dengan Google</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.loginContainer}>
            <Text style={styles.loginText}>Sudah punya akun? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')} disabled={loading}>
              <Text style={styles.loginLink}>Masuk</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: COLORS.background},
  keyboardView: {flex: 1},
  scrollContainer: {flexGrow: 1, justifyContent: 'center', padding: 24},
  title: {fontSize: 28, fontWeight: 'bold', color: COLORS.text, textAlign: 'center', marginBottom: 8},
  subtitle: {fontSize: 16, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 32},
  formCard: {backgroundColor: COLORS.white, borderRadius: 16, padding: 24, shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2},
  label: {fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 8},
  input: {backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, padding: 16, fontSize: 16, marginBottom: 20, color: COLORS.text},
  passwordContainer: {flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, marginBottom: 8},
  passwordInput: {flex: 1, padding: 16, fontSize: 16, color: COLORS.text},
  eyeButton: {padding: 16},
  eyeIcon: {width: 24, height: 24},
  strengthContainer: {flexDirection: 'row', alignItems: 'center', marginBottom: 8},
  strengthBar: {flex: 1, height: 4, borderRadius: 2, marginRight: 4},
  strengthLabel: {fontSize: 12, fontWeight: '600', marginLeft: 8, minWidth: 80},
  requirementsContainer: {backgroundColor: COLORS.warningLight, borderRadius: 8, padding: 12, marginBottom: 20},
  requirementsTitle: {fontSize: 12, fontWeight: '600', color: COLORS.warning, marginBottom: 4},
  requirementItem: {fontSize: 12, color: COLORS.warning},
  
  // Checkbox
  checkboxContainer: {flexDirection: 'row', alignItems: 'center', marginBottom: 20, marginTop: 4},
  checkbox: {width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: COLORS.border, justifyContent: 'center', alignItems: 'center', marginRight: 12},
  checkboxChecked: {backgroundColor: COLORS.primary, borderColor: COLORS.primary},
  checkmarkIcon: {width: 14, height: 14, tintColor: COLORS.white},
  checkboxTextContainer: {flex: 1, flexDirection: 'row', flexWrap: 'wrap'},
  checkboxText: {fontSize: 14, color: COLORS.textSecondary},
  privacyLink: {fontSize: 14, color: COLORS.primary, fontWeight: '600'},
  
  registerButton: {backgroundColor: COLORS.primary, borderRadius: 12, padding: 16, alignItems: 'center'},
  registerButtonDisabled: {backgroundColor: '#FFB299'},
  registerButtonText: {color: '#fff', fontSize: 16, fontWeight: '600'},
  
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
  
  loginContainer: {flexDirection: 'row', justifyContent: 'center', marginTop: 24},
  loginText: {color: COLORS.textSecondary, fontSize: 14},
  loginLink: {color: COLORS.primary, fontSize: 14, fontWeight: '600'},
});

export default RegisterScreen;