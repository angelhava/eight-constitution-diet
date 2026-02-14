import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Modal, ActivityIndicator, Alert, Platform, ScrollView } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { DIET_DATA, CONSTITUTIONS } from '../data';
import * as FileSystem from 'expo-file-system/legacy';
import { GeminiService } from '../services/GeminiService';

type Props = NativeStackScreenProps<RootStackParamList, 'Camera'>;

const THEME_COLOR = '#13ecb6';

export default function CameraScreen({ navigation }: Props) {
    const [permission, requestPermission] = useCameraPermissions();
    const [facing, setFacing] = useState<'back' | 'front'>('back');
    const [analyzing, setAnalyzing] = useState(false);
    const [scanMode, setScanMode] = useState<'individual' | 'menu' | 'table'>('individual');
    const [result, setResult] = useState<{ analysis: any[]; overallTip: string } | null>(null);
    const cameraRef = useRef<CameraView>(null);

    useEffect(() => {
        (async () => {
            if (!permission?.granted) {
                await requestPermission();
            }
        })();
    }, []);

    if (!permission) {
        return <View />;
    }

    if (!permission.granted) {
        return (
            <View style={styles.container}>
                <Text style={{ textAlign: 'center', marginTop: 50 }}>We need your permission to show the camera</Text>
                <TouchableOpacity onPress={requestPermission} style={styles.permBtn}>
                    <Text style={styles.permBtnText}>Grant Permission</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const takePicture = async () => {
        if (cameraRef.current) {
            try {
                const photo = await cameraRef.current.takePictureAsync();
                if (photo) {
                    takeAndAnalyze(photo.uri);
                }
            } catch (e) {
                console.error(e);
            }
        }
    };

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 3],
            quality: 1,
        });

        if (!result.canceled) {
            takeAndAnalyze(result.assets[0].uri);
        }
    };

    const takeAndAnalyze = async (uri: string) => {
        setAnalyzing(true);
        try {
            const savedConstitution = await AsyncStorage.getItem('user_constitution');
            if (!savedConstitution) {
                Alert.alert('프로필 없음', '홈 화면에서 먼저 체질을 설정해주세요.');
                return;
            }

            // Check if FileSystem is available
            if (!FileSystem || !FileSystem.readAsStringAsync) {
                throw new Error("이미지 처리 라이브러리(expo-file-system)가 설치되지 않았거나 로드되지 않았습니다. 터미널에서 'npx expo install expo-file-system'을 실행해 주세요.");
            }

            console.log(`[CameraScreen] Reading image from: ${uri}`);
            // Use 'base64' string literal directly to avoid EncodingType.Base64 undefined error
            const base64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' as any });

            console.log(`[CameraScreen] Sending for analysis. Mode: ${scanMode}`);
            const response = await GeminiService.analyzeImage(base64, savedConstitution, scanMode);
            setResult(response);
        } catch (e: any) {
            console.error("🔴 Analysis Error:", e);
            Alert.alert('분석 실패', e.message || 'AI 분석 중 오류가 발생했습니다.');
        } finally {
            setAnalyzing(false);
        }
    };

    const closeResult = () => {
        setResult(null);
    };

    return (
        <View style={styles.container}>
            {Platform.OS === 'web' ? (
                <View style={[styles.camera, { backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' }]}>
                    <Text style={{ color: '#fff', marginBottom: 20 }}>Web Camera Preview (Simulated)</Text>
                    <View style={styles.scannerFrame}>
                        <View style={[styles.corner, styles.tl]} />
                        <View style={[styles.corner, styles.tr]} />
                        <View style={[styles.corner, styles.bl]} />
                        <View style={[styles.corner, styles.br]} />
                        {analyzing && <ActivityIndicator size="large" color={THEME_COLOR} />}
                    </View>
                    <SafeAreaView style={styles.overlay}>
                        {/* Header Controls */}
                        <View style={styles.header}>
                            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
                                <Ionicons name="close" size={28} color="#fff" />
                            </TouchableOpacity>
                            <View style={styles.headerTitleContainer}>
                                <Text style={styles.headerTitle}>AI Food Scanner</Text>
                            </View>
                            <View style={{ width: 44 }} />
                        </View>

                        {/* Bottom Controls */}
                        <View style={styles.bottomControls}>
                            <View style={styles.modeSelector}>
                                <TouchableOpacity
                                    style={[styles.modeBtn, scanMode === 'individual' && styles.activeMode]}
                                    onPress={() => setScanMode('individual')}
                                >
                                    <Text style={[styles.modeBtnText, scanMode === 'individual' && styles.activeModeText]}>단일음식</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.modeBtn, scanMode === 'menu' && styles.activeMode]}
                                    onPress={() => setScanMode('menu')}
                                >
                                    <Text style={[styles.modeBtnText, scanMode === 'menu' && styles.activeModeText]}>메뉴판</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.modeBtn, scanMode === 'table' && styles.activeMode]}
                                    onPress={() => setScanMode('table')}
                                >
                                    <Text style={[styles.modeBtnText, scanMode === 'table' && styles.activeModeText]}>상차림</Text>
                                </TouchableOpacity>
                            </View>
                            <View style={styles.controlRow}>
                                <TouchableOpacity style={styles.galleryBtn} onPress={pickImage}>
                                    <Ionicons name="images" size={24} color="#fff" />
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.shutterBtn} onPress={takePicture}>
                                    <View style={styles.shutterInner} />
                                </TouchableOpacity>
                                <View style={{ width: 40 }} />
                            </View>
                        </View>
                    </SafeAreaView>
                </View>
            ) : (
                <CameraView style={styles.camera} facing={facing} ref={cameraRef}>
                    <SafeAreaView style={styles.overlay}>
                        {/* Header Controls */}
                        <View style={styles.header}>
                            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
                                <Ionicons name="close" size={28} color="#fff" />
                            </TouchableOpacity>
                            <View style={styles.headerTitleContainer}>
                                <Text style={styles.headerTitle}>AI Food Scanner</Text>
                            </View>
                            <TouchableOpacity onPress={() => setFacing(current => (current === 'back' ? 'front' : 'back'))} style={styles.iconBtn}>
                                <Ionicons name="camera-reverse" size={28} color="#fff" />
                            </TouchableOpacity>
                        </View>

                        {/* Scanner Frame */}
                        <View style={styles.scannerFrame}>
                            <View style={[styles.corner, styles.tl]} />
                            <View style={[styles.corner, styles.tr]} />
                            <View style={[styles.corner, styles.bl]} />
                            <View style={[styles.corner, styles.br]} />
                            {analyzing && <ActivityIndicator size="large" color={THEME_COLOR} style={{ marginTop: 100 }} />}
                        </View>

                        {/* Bottom Controls */}
                        <View style={styles.bottomControls}>
                            <View style={styles.modeSelector}>
                                <TouchableOpacity
                                    style={[styles.modeBtn, scanMode === 'individual' && styles.activeMode]}
                                    onPress={() => setScanMode('individual')}
                                >
                                    <Text style={[styles.modeBtnText, scanMode === 'individual' && styles.activeModeText]}>단일음식</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.modeBtn, scanMode === 'menu' && styles.activeMode]}
                                    onPress={() => setScanMode('menu')}
                                >
                                    <Text style={[styles.modeBtnText, scanMode === 'menu' && styles.activeModeText]}>메뉴판</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.modeBtn, scanMode === 'table' && styles.activeMode]}
                                    onPress={() => setScanMode('table')}
                                >
                                    <Text style={[styles.modeBtnText, scanMode === 'table' && styles.activeModeText]}>상차림</Text>
                                </TouchableOpacity>
                            </View>
                            <View style={styles.controlRow}>
                                <TouchableOpacity style={styles.galleryBtn} onPress={pickImage}>
                                    <Ionicons name="images" size={24} color="#fff" />
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.shutterBtn} onPress={takePicture}>
                                    <View style={styles.shutterInner} />
                                </TouchableOpacity>
                                <View style={{ width: 40 }} />
                            </View>
                        </View>
                    </SafeAreaView>
                </CameraView>
            )}

            {/* Result Modal - Simulated Bottom Sheet */}
            <Modal visible={!!result} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.resultCard}>
                        <View style={styles.resultHeader}>
                            <Text style={styles.resultTitle}>Analysis Complete</Text>
                            <TouchableOpacity onPress={closeResult}>
                                <Ionicons name="close" size={24} color="#333" />
                            </TouchableOpacity>
                        </View>

                        {result && (
                            <ScrollView style={styles.resultList} showsVerticalScrollIndicator={false}>
                                {result.analysis.map((item, index) => (
                                    <View key={index} style={styles.resultItem}>
                                        <View style={[styles.suitabilityDot, { backgroundColor: item.suitability === 'beneficial' ? THEME_COLOR : item.suitability === 'harmful' ? '#FF5252' : '#FFC107' }]} />
                                        <View style={styles.resultItemContent}>
                                            <Text style={styles.resultItemName}>{item.name}</Text>
                                            <Text style={styles.resultItemReason}>{item.reasoning}</Text>
                                        </View>
                                        <View style={[styles.smallBadge, { backgroundColor: item.suitability === 'beneficial' ? '#E8F5E9' : item.suitability === 'harmful' ? '#FFEBEE' : '#FFF8E1' }]}>
                                            <Text style={[styles.smallBadgeText, { color: item.suitability === 'beneficial' ? '#2E7D32' : item.suitability === 'harmful' ? '#C62828' : '#F57F17' }]}>
                                                {item.suitability === 'beneficial' ? '추천' : item.suitability === 'harmful' ? '기피' : '보통'}
                                            </Text>
                                        </View>
                                    </View>
                                ))}
                                <View style={styles.overallTipBox}>
                                    <Text style={styles.overallTipTitle}>전문가 조언</Text>
                                    <Text style={styles.overallTipText}>{result.overallTip}</Text>
                                </View>
                            </ScrollView>
                        )}

                        <TouchableOpacity style={styles.saveBtn} onPress={closeResult}>
                            <Text style={styles.saveBtnText}>확인완료</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    camera: {
        flex: 1,
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.3)',
        justifyContent: 'space-between',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginTop: 10,
    },
    headerTitleContainer: {
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingVertical: 6,
        paddingHorizontal: 16,
        borderRadius: 20,
    },
    headerTitle: {
        color: THEME_COLOR,
        fontWeight: '700',
        fontSize: 14,
    },
    iconBtn: {
        padding: 8,
    },
    scannerFrame: {
        flex: 1,
        marginHorizontal: 40,
        marginVertical: 60,
        borderWidth: 0,
        borderColor: 'transparent',
        justifyContent: 'center',
        alignItems: 'center',
    },
    corner: {
        position: 'absolute',
        width: 40,
        height: 40,
        borderColor: THEME_COLOR,
        borderWidth: 4,
    },
    tl: { top: 0, left: 0, borderBottomWidth: 0, borderRightWidth: 0 },
    tr: { top: 0, right: 0, borderBottomWidth: 0, borderLeftWidth: 0 },
    bl: { bottom: 0, left: 0, borderTopWidth: 0, borderRightWidth: 0 },
    br: { bottom: 0, right: 0, borderTopWidth: 0, borderLeftWidth: 0 },

    bottomControls: {
        paddingBottom: 40,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    controlRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
    },
    modeSelector: {
        flexDirection: 'row',
        backgroundColor: 'rgba(0,0,0,0.6)',
        marginHorizontal: 30,
        borderRadius: 25,
        padding: 4,
        marginBottom: 20,
    },
    modeBtn: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderRadius: 21,
    },
    activeMode: {
        backgroundColor: THEME_COLOR,
    },
    modeBtnText: {
        color: '#ccc',
        fontSize: 13,
        fontWeight: '600',
    },
    activeModeText: {
        color: '#000',
    },
    galleryBtn: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    shutterBtn: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 4,
        borderColor: 'rgba(255,255,255,0.5)',
    },
    shutterInner: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#fff',
        borderWidth: 2,
        borderColor: '#333',
    },

    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    resultCard: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        alignItems: 'center',
    },
    resultHeader: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    resultTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
    },
    resultList: {
        width: '100%',
        maxHeight: 400,
        marginBottom: 20,
    },
    resultItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F5F5F5',
    },
    suitabilityDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginRight: 12,
    },
    resultItemContent: {
        flex: 1,
    },
    resultItemName: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
        marginBottom: 2,
    },
    resultItemReason: {
        fontSize: 13,
        color: '#777',
    },
    smallBadge: {
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 6,
        marginLeft: 10,
    },
    smallBadgeText: {
        fontSize: 11,
        fontWeight: '800',
    },
    overallTipBox: {
        marginTop: 20,
        padding: 16,
        backgroundColor: '#F0F4F8',
        borderRadius: 12,
        borderLeftWidth: 4,
        borderLeftColor: '#3498DB',
    },
    overallTipTitle: {
        fontSize: 14,
        fontWeight: '800',
        color: '#2980B9',
        marginBottom: 4,
    },
    overallTipText: {
        fontSize: 13,
        color: '#444',
        lineHeight: 18,
    },
    saveBtn: {
        width: '100%',
        backgroundColor: '#333',
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
    },
    saveBtnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
    permBtn: {
        backgroundColor: THEME_COLOR,
        padding: 12,
        borderRadius: 8,
        alignSelf: 'center',
        marginTop: 20,
    },
    permBtnText: {
        color: '#fff',
        fontWeight: 'bold',
    }
});
