import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  TextInput,
  ActivityIndicator,
  Modal,
  Alert,
  SafeAreaView,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import {
  Upload,
  ShieldCheck,
  ShieldAlert,
  Search,
  CheckCircle,
  Download,
  Share2,
  FileText,
  FileJson,
  Trash2,
  ArrowLeft,
  Info,
} from 'lucide-react-native';

import { Colors } from '../theme/colors';
import { AdMobBanner } from '../components/AdMobBanner';
import {
  CATEGORY_ALL,
  CATEGORY_FILE,
  CATEGORY_CAMERA,
  CATEGORY_LOCATION,
  CATEGORY_DATE_TIME,
  CATEGORY_TECHNICAL,
  extractExifFromUri,
  stripExifAndSave,
  assessPhotoAuthenticity,
  isGpsRelatedKey,
  isSensitiveKey,
  metadataCategoryForKey,
  buildMetadataJson,
  buildMetadataText,
  PhotoAuthenticityAssessment,
} from '../utils/metadataUtils';

const getDocDir = (): string => {
  return (FileSystem as any).documentDirectory || (FileSystem as any).cacheDirectory || '';
};

export const PhotoSanitizerScreen: React.FC = () => {
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string>('photo.jpg');
  const [metadata, setMetadata] = useState<Record<string, string>>({});
  const [sanitizedImageUri, setSanitizedImageUri] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  
  // UI Filters & Search
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>(CATEGORY_ALL);
  const [statFilter, setStatFilter] = useState<'NONE' | 'GPS' | 'SENSITIVE'>('NONE');
  
  // Modals & Export
  const [exportModalVisible, setExportModalVisible] = useState<boolean>(false);
  const [exportContent, setExportContent] = useState<string>('');
  const [exportTitle, setExportTitle] = useState<string>('');

  const handlePickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission Denied', 'Permission to access gallery is required to select photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 1,
      exif: true,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      setSelectedImageUri(asset.uri);
      setImageName(asset.fileName || 'photo.jpg');
      setSanitizedImageUri(null);
      setSearchQuery('');
      setSelectedCategory(CATEGORY_ALL);
      setStatFilter('NONE');

      setIsProcessing(true);
      try {
        const extracted = await extractExifFromUri(asset.uri, asset.fileName || undefined, asset.fileSize);
        setMetadata(extracted);
      } catch (e: any) {
        Alert.alert('Metadata Error', 'Failed to parse image EXIF data.');
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const filteredMetadata = useMemo(() => {
    return Object.entries(metadata).filter(([key, value]) => {
      const matchesSearch =
        searchQuery.trim() === '' ||
        key.toLowerCase().includes(searchQuery.toLowerCase()) ||
        value.toLowerCase().includes(searchQuery.toLowerCase());

      const category = metadataCategoryForKey(key);
      const matchesCategory =
        selectedCategory === CATEGORY_ALL || category === selectedCategory;

      let matchesStat = true;
      if (statFilter === 'GPS') matchesStat = isGpsRelatedKey(key);
      if (statFilter === 'SENSITIVE') matchesStat = isSensitiveKey(key);

      return matchesSearch && matchesCategory && matchesStat;
    });
  }, [metadata, searchQuery, selectedCategory, statFilter]);

  const authenticity = useMemo<PhotoAuthenticityAssessment>(() => {
    return assessPhotoAuthenticity(metadata);
  }, [metadata]);

  const gpsCount = useMemo(() => {
    return Object.keys(metadata).filter(isGpsRelatedKey).length;
  }, [metadata]);

  const sensitiveCount = useMemo(() => {
    return Object.keys(metadata).filter(isSensitiveKey).length;
  }, [metadata]);

  const handleSanitizePhoto = async () => {
    if (!selectedImageUri) return;
    setIsProcessing(true);

    try {
      const cleanUri = await stripExifAndSave(selectedImageUri);
      setSanitizedImageUri(cleanUri);

      const cleanMeta = await extractExifFromUri(cleanUri, `clean_${imageName}`);
      setMetadata(cleanMeta);
      Alert.alert('Sanitization Complete', 'All EXIF, location, and sensitive metadata have been stripped!');
    } catch (err: any) {
      Alert.alert('Error', `Failed to sanitize image: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadImage = async () => {
    const targetUri = sanitizedImageUri || selectedImageUri;
    if (!targetUri) return;

    try {
      let MediaLibrary: typeof import('expo-media-library') | null = null;
      try {
        MediaLibrary = require('expo-media-library');
      } catch (e) {
        MediaLibrary = null;
      }

      if (!MediaLibrary || !MediaLibrary.requestPermissionsAsync) {
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(targetUri, {
            mimeType: 'image/jpeg',
            dialogTitle: 'Save / Share Sanitized Photo',
          });
          return;
        }
        Alert.alert('Save Unavailable', 'Media library module is not available in Expo Go. Please use Share.');
        return;
      }

      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'Media library access is required to save photos.');
        return;
      }

      await MediaLibrary.saveToLibraryAsync(targetUri);
      Alert.alert('Success 💾', 'Photo saved cleanly to your device media library!');
    } catch (err: any) {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(targetUri, {
          mimeType: 'image/jpeg',
          dialogTitle: 'Save / Share Sanitized Photo',
        });
      } else {
        Alert.alert('Save Failed', err.message);
      }
    }
  };

  const handleShareImage = async () => {
    const targetUri = sanitizedImageUri || selectedImageUri;
    if (!targetUri) return;

    if (!(await Sharing.isAvailableAsync())) {
      Alert.alert('Error', 'Sharing is not available on this device platform.');
      return;
    }

    await Sharing.shareAsync(targetUri, {
      mimeType: 'image/jpeg',
      dialogTitle: 'Share Sanitized Photo',
    });
  };

  const handleExportJson = async () => {
    const jsonStr = buildMetadataJson(metadata);
    setExportTitle('Metadata JSON Export');
    setExportContent(jsonStr);
    setExportModalVisible(true);
  };

  const handleExportText = async () => {
    const textStr = buildMetadataText(metadata);
    setExportTitle('Metadata Plaintext Export');
    setExportContent(textStr);
    setExportModalVisible(true);
  };

  const handleShareExportFile = async () => {
    try {
      const ext = exportTitle.includes('JSON') ? 'json' : 'txt';
      const fileUri = `${getDocDir()}metadata_export.${ext}`;
      await FileSystem.writeAsStringAsync(fileUri, exportContent);
      await Sharing.shareAsync(fileUri, {
        dialogTitle: `Share ${exportTitle}`,
      });
    } catch (e: any) {
      Alert.alert('Export Error', e.message);
    }
  };

  return (
    <LinearGradient colors={Colors.mainHeaderGradient} style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.headerBar}>
          {selectedImageUri ? (
            <TouchableOpacity
              onPress={() => {
                setSelectedImageUri(null);
                setMetadata({});
                setSanitizedImageUri(null);
              }}
              style={styles.backBtn}
            >
              <ArrowLeft size={20} color={Colors.textPrimary} />
            </TouchableOpacity>
          ) : (
            <ShieldCheck size={24} color={Colors.purplePrimary} />
          )}

          <Text style={styles.headerTitle}>
            {selectedImageUri ? 'Photo Sanitizer' : 'Pixel Sanitizer'}
          </Text>

          {selectedImageUri ? (
            <TouchableOpacity onPress={handlePickImage} style={styles.changeBtn}>
              <Text style={styles.changeBtnText}>Change</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ width: 24 }} />
          )}
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {!selectedImageUri ? (
            <View style={styles.landingContainer}>
              <TouchableOpacity
                style={styles.uploadCard}
                onPress={handlePickImage}
                activeOpacity={0.8}
              >
                <View style={styles.uploadIconCircle}>
                  <Upload size={36} color={Colors.purpleSecondary} />
                </View>

                <Text style={styles.uploadCardTitle}>Select Photo to Inspect</Text>
                <Text style={styles.uploadCardSub}>
                  Tap to browse device gallery and extract metadata
                </Text>

                <View style={styles.uploadBtnBadge}>
                  <Text style={styles.uploadBtnText}>Choose Image</Text>
                </View>
              </TouchableOpacity>

              <View style={styles.infoBox}>
                <Text style={styles.infoBoxTitle}>What Pixel Sanitizer Does:</Text>

                <View style={styles.bulletItem}>
                  <CheckCircle size={16} color={Colors.tealAccent} />
                  <Text style={styles.bulletText}>
                    Inspect hardware, lens, & date/time tags
                  </Text>
                </View>

                <View style={styles.bulletItem}>
                  <ShieldAlert size={16} color={Colors.roseRisk} />
                  <Text style={styles.bulletText}>
                    Highlight GPS location & sensitive privacy risks
                  </Text>
                </View>

                <View style={styles.bulletItem}>
                  <CheckCircle size={16} color={Colors.greenSuccess} />
                  <Text style={styles.bulletText}>
                    One-tap EXIF removal before online sharing
                  </Text>
                </View>
              </View>

              <AdMobBanner />
            </View>
          ) : (
            <View style={styles.analysisContainer}>
              <View style={styles.previewCard}>
                <Image
                  source={{ uri: sanitizedImageUri || selectedImageUri }}
                  style={styles.photoPreview}
                  resizeMode="cover"
                />

                <View style={styles.previewStatusRow}>
                  <View
                    style={[
                      styles.statusPill,
                      sanitizedImageUri ? styles.statusClean : styles.statusOriginal,
                    ]}
                  >
                    <Text style={styles.statusPillText}>
                      {sanitizedImageUri ? '✨ EXIF Stripped & Clean' : '📷 Original File'}
                    </Text>
                  </View>

                  <Text style={styles.photoNameText} numberOfLines={1}>
                    {imageName}
                  </Text>
                </View>
              </View>

              <View style={styles.insightCard}>
                <View style={styles.insightHeader}>
                  <Info size={20} color={Colors.tealAccent} />
                  <Text style={styles.insightTitle}>Authenticity Signal</Text>
                </View>

                <View style={styles.insightBadgeRow}>
                  <View
                    style={[
                      styles.authenticityBadge,
                      authenticity.status === 'LIKELY_CAMERA' && { backgroundColor: 'rgba(16, 185, 129, 0.2)' },
                      authenticity.status === 'LIKELY_EDITED' && { backgroundColor: 'rgba(245, 158, 11, 0.2)' },
                      authenticity.status === 'POSSIBLE_AI' && { backgroundColor: 'rgba(244, 63, 94, 0.2)' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.authenticityBadgeText,
                        authenticity.status === 'LIKELY_CAMERA' && { color: Colors.greenSuccessText },
                        authenticity.status === 'LIKELY_EDITED' && { color: Colors.amberWarningText },
                        authenticity.status === 'POSSIBLE_AI' && { color: Colors.roseRiskText },
                      ]}
                    >
                      {authenticity.title}
                    </Text>
                  </View>
                </View>

                <Text style={styles.insightMessage}>{authenticity.message}</Text>
              </View>

              <View style={styles.riskRow}>
                <TouchableOpacity
                  style={[
                    styles.riskCard,
                    statFilter === 'GPS' && styles.riskCardActive,
                  ]}
                  onPress={() => setStatFilter(statFilter === 'GPS' ? 'NONE' : 'GPS')}
                >
                  <Text style={[styles.riskCount, gpsCount > 0 && { color: Colors.roseRisk }]}>
                    {gpsCount}
                  </Text>
                  <Text style={styles.riskLabel}>GPS Tags</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.riskCard,
                    statFilter === 'SENSITIVE' && styles.riskCardActive,
                  ]}
                  onPress={() => setStatFilter(statFilter === 'SENSITIVE' ? 'NONE' : 'SENSITIVE')}
                >
                  <Text style={[styles.riskCount, sensitiveCount > 0 && { color: Colors.amberWarning }]}>
                    {sensitiveCount}
                  </Text>
                  <Text style={styles.riskLabel}>Sensitive Fields</Text>
                </TouchableOpacity>

                <View style={styles.riskCard}>
                  <Text style={[styles.riskCount, { color: Colors.purpleSecondary }]}>
                    {Object.keys(metadata).length}
                  </Text>
                  <Text style={styles.riskLabel}>Total Fields</Text>
                </View>
              </View>

              <View style={styles.actionsPanel}>
                <TouchableOpacity
                  style={styles.primarySanitizeBtn}
                  onPress={handleSanitizePhoto}
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <>
                      <Trash2 size={20} color="#FFF" />
                      <Text style={styles.primaryBtnText}>
                        {sanitizedImageUri ? 'Re-Sanitize Metadata' : 'Remove Metadata Now'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                <View style={styles.actionGrid}>
                  <TouchableOpacity style={styles.secondaryActionBtn} onPress={handleDownloadImage}>
                    <Download size={18} color={Colors.tealAccent} />
                    <Text style={styles.secondaryBtnText}>Save</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.secondaryActionBtn} onPress={handleShareImage}>
                    <Share2 size={18} color={Colors.purpleSecondary} />
                    <Text style={styles.secondaryBtnText}>Share</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.secondaryActionBtn} onPress={handleExportJson}>
                    <FileJson size={18} color={Colors.amberWarning} />
                    <Text style={styles.secondaryBtnText}>JSON</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.secondaryActionBtn} onPress={handleExportText}>
                    <FileText size={18} color={Colors.textPrimary} />
                    <Text style={styles.secondaryBtnText}>Text</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.explorerHeader}>
                <Text style={styles.explorerTitle}>Metadata Explorer</Text>
                <Text style={styles.explorerCount}>
                  Showing {filteredMetadata.length} of {Object.keys(metadata).length}
                </Text>
              </View>

              <View style={styles.searchBar}>
                <Search size={18} color={Colors.textSecondary} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search metadata fields..."
                  placeholderTextColor={Colors.textMuted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesRow}>
                {[CATEGORY_ALL, CATEGORY_FILE, CATEGORY_CAMERA, CATEGORY_LOCATION, CATEGORY_DATE_TIME, CATEGORY_TECHNICAL].map(
                  (cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.catChip,
                        selectedCategory === cat && styles.catChipActive,
                      ]}
                      onPress={() => setSelectedCategory(cat)}
                    >
                      <Text
                        style={[
                          styles.catChipText,
                          selectedCategory === cat && styles.catChipTextActive,
                        ]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  )
                )}
              </ScrollView>

              <View style={styles.metadataList}>
                {filteredMetadata.length === 0 ? (
                  <Text style={styles.emptyListText}>No metadata entries match your query.</Text>
                ) : (
                  filteredMetadata.map(([key, value]) => (
                    <View key={key} style={styles.metadataRow}>
                      <View style={styles.metaKeyCol}>
                        <Text style={styles.metaKeyText}>{key}</Text>
                        <Text style={styles.metaCategoryBadge}>
                          {metadataCategoryForKey(key)}
                        </Text>
                      </View>

                      <View style={styles.metaValueCol}>
                        <Text style={styles.metaValueText} selectable>
                          {value}
                        </Text>
                      </View>
                    </View>
                  ))
                )}
              </View>

              <AdMobBanner />
            </View>
          )}
        </ScrollView>

        <Modal
          visible={exportModalVisible}
          animationType="slide"
          transparent
          onRequestClose={() => setExportModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContainer}>
              <Text style={styles.modalTitle}>{exportTitle}</Text>

              <ScrollView style={styles.modalScroll}>
                <Text style={styles.modalContentText} selectable>
                  {exportContent}
                </Text>
              </ScrollView>

              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalShareBtn} onPress={handleShareExportFile}>
                  <Share2 size={16} color="#FFF" />
                  <Text style={styles.modalBtnText}>Share File</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={() => setExportModalVisible(false)}
                >
                  <Text style={styles.modalCloseText}>Close</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: Colors.cardBorder,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  backBtn: { padding: 4 },
  changeBtn: {
    backgroundColor: Colors.chipBg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  changeBtnText: { color: Colors.purpleSecondary, fontSize: 12, fontWeight: '600' },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 40 },

  landingContainer: { paddingTop: 20, alignItems: 'center' },
  uploadCard: {
    width: '100%',
    backgroundColor: Colors.cardBackground,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: Colors.cardBorder,
    borderStyle: 'dashed',
    padding: 32,
    alignItems: 'center',
    marginBottom: 24,
  },
  uploadIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.chipBg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  uploadCardTitle: { fontSize: 20, fontWeight: '700', color: Colors.textPrimary, marginBottom: 8 },
  uploadCardSub: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', marginBottom: 20 },
  uploadBtnBadge: {
    backgroundColor: Colors.purplePrimary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
  },
  uploadBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  infoBox: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    marginBottom: 20,
  },
  infoBoxTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, marginBottom: 14 },
  bulletItem: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  bulletText: { fontSize: 13, color: Colors.textSecondary },

  analysisContainer: { paddingTop: 16 },
  previewCard: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    marginBottom: 16,
  },
  photoPreview: { width: '100%', height: 220 },
  previewStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusOriginal: { backgroundColor: 'rgba(124, 107, 255, 0.2)' },
  statusClean: { backgroundColor: 'rgba(16, 185, 129, 0.2)' },
  statusPillText: { fontSize: 11, fontWeight: '700', color: Colors.textPrimary },
  photoNameText: { fontSize: 12, color: Colors.textSecondary, maxWidth: 160 },

  insightCard: {
    backgroundColor: 'rgba(6, 182, 212, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.25)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  insightHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  insightTitle: { fontSize: 14, fontWeight: '700', color: Colors.tealAccent },
  insightBadgeRow: { marginBottom: 6 },
  authenticityBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, alignSelf: 'flex-start' },
  authenticityBadgeText: { fontSize: 12, fontWeight: '700' },
  insightMessage: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },

  riskRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  riskCard: {
    flex: 1,
    backgroundColor: Colors.cardBackground,
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  riskCardActive: { borderColor: Colors.purplePrimary, backgroundColor: Colors.chipBg },
  riskCount: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary },
  riskLabel: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },

  actionsPanel: { marginBottom: 20 },
  primarySanitizeBtn: {
    backgroundColor: Colors.purplePrimary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    marginBottom: 10,
  },
  primaryBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  actionGrid: { flexDirection: 'row', gap: 8 },
  secondaryActionBtn: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  secondaryBtnText: { fontSize: 11, color: Colors.textPrimary, fontWeight: '600' },

  explorerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  explorerTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  explorerCount: { fontSize: 12, color: Colors.textSecondary },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.inputBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
    gap: 8,
  },
  searchInput: { flex: 1, color: Colors.textPrimary, fontSize: 13 },
  categoriesRow: { flexDirection: 'row', marginBottom: 16 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    marginRight: 8,
  },
  catChipActive: { backgroundColor: Colors.purplePrimary, borderColor: Colors.purplePrimary },
  catChipText: { fontSize: 12, color: Colors.textSecondary },
  catChipTextActive: { color: '#FFF', fontWeight: '700' },

  metadataList: { gap: 8, marginBottom: 20 },
  emptyListText: { textAlign: 'center', color: Colors.textMuted, marginVertical: 20 },
  metadataRow: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    flexDirection: 'column',
    gap: 4,
  },
  metaKeyCol: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaKeyText: { fontSize: 13, fontWeight: '700', color: Colors.purpleSecondary },
  metaCategoryBadge: { fontSize: 10, color: Colors.textMuted, backgroundColor: 'rgba(255,255,255,0.05)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  metaValueCol: {},
  metaValueText: { fontSize: 13, color: Colors.textPrimary },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.8)', justifyContent: 'center', padding: 20 },
  modalContainer: { backgroundColor: Colors.cardBackground, borderRadius: 20, padding: 20, maxHeight: '80%' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, marginBottom: 14 },
  modalScroll: { backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 12, padding: 12, marginBottom: 16 },
  modalContentText: { fontSize: 12, color: Colors.textPrimary, lineHeight: 18 },
  modalActions: { flexDirection: 'row', gap: 10, justifyContent: 'flex-end' },
  modalShareBtn: { backgroundColor: Colors.purplePrimary, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
  modalBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  modalCloseBtn: { paddingHorizontal: 16, paddingVertical: 10 },
  modalCloseText: { color: Colors.textSecondary, fontSize: 13 },
});
