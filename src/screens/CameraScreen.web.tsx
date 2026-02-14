import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Modal, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { DIET_DATA, CONSTITUTIONS } from '../data';
import { GeminiService } from '../services/GeminiService';

type Props = NativeStackScreenProps<RootStackParamList, 'Camera'>;

const THEME_COLOR = '#13ecb6';

export default function CameraScreen({ navigation }: Props) {
    const [analyzing, setAnalyzing] = useState(false);
    const [scanMode, setScanMode] = useState<'individual' | 'menu' | 'table'>('individual');
    const [result, setResult] = useState<{ analysis: any[]; overallTip: string } | null>(null);

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.5,
            base64: true, // Required for Gemini
        });

        if (!result.canceled && result.assets[0].base64) {
            analyzeImage(result.assets[0].base64);
        }
    };

    const takePicture = async () => {
        alert("웹 환경에서는 '갤러리에서 선택'을 이용해주세요.");
        pickImage();
    };

    const analyzeImage = async (base64: string) => {
        setAnalyzing(true);
        try {
            const savedConstitution = await AsyncStorage.getItem('user_constitution');
            if (savedConstitution) {
                // Real Gemini Analysis with new multi-mode support
                const response = await GeminiService.analyzeImage(base64, savedConstitution, scanMode);
                setResult(response);
            } else {
                alert('홈 화면에서 먼저 체질을 설정해주세요.');
            }
        } catch (e) {
            console.error(e);
            alert('AI 분석에 실패했습니다. (API Key 또는 네트워크 확인 필요)');
        } finally {
            setAnalyzing(false);
        }
    };

    const closeResult = () => {
        setResult(null);
    };

    return (
        <View style={styles.container}>
            <View style={[styles.camera, { backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' }]}>
                <Text style={{ color: '#fff', marginBottom: 10, fontSize: 16 }}>📷 Web Camera Mode (Simulated)</Text>
                <Text style={{ color: '#aaa', marginBottom: 20, fontSize: 12 }}>웹 환경에서는 갤러리 업로드를 통해 테스트 가능합니다.</Text>

                {/* Mode Selector */}
                <View style={styles.modeSelector}>
                    <TouchableOpacity
                        style={[styles.modeBtn, scanMode === 'individual' && styles.modeBtnActive]}
                        onPress={() => setScanMode('individual')}
                    >
                        <Text style={[styles.modeBtnText, scanMode === 'individual' && styles.modeBtnTextActive]}>음식 하나</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.modeBtn, scanMode === 'menu' && styles.modeBtnActive]}
                        onPress={() => setScanMode('menu')}
                    >
                        <Text style={[styles.modeBtnText, scanMode === 'menu' && styles.modeBtnTextActive]}>메뉴판</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.modeBtn, scanMode === 'table' && styles.modeBtnActive]}
                        onPress={() => setScanMode('table')}
                    >
                        <Text style={[styles.modeBtnText, scanMode === 'table' && styles.modeBtnTextActive]}>상차림</Text>
                    </TouchableOpacity>
                </View>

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
                            <Text style={styles.headerTitle}>AI 식단 스캐너 (WEB)</Text>
                        </View>
                        <View style={{ width: 44 }} />
                    </View>

                    {/* Bottom Controls */}
                    <View style={styles.bottomControls}>
                        <TouchableOpacity style={styles.galleryBtn} onPress={pickImage}>
                            <Ionicons name="images" size={24} color="#fff" />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.shutterBtn} onPress={takePicture}>
                            <View style={styles.shutterInner} />
                        </TouchableOpacity>
                        <View style={{ width: 40 }} />
                    </View>
                </SafeAreaView>
            </View>

            {/* Result Modal */}
            <Modal visible={!!result} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.resultCard}>
                        <View style={styles.resultHeader}>
                            <Text style={styles.resultTitle}>분석 결과 ({scanMode === 'individual' ? '단일' : scanMode === 'menu' ? '메뉴' : '상차림'})</Text>
                            <TouchableOpacity onPress={closeResult}>
                                <Ionicons name="close" size={24} color="#333" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.resultScroll} contentContainerStyle={{ alignItems: 'center' }}>
                            {result && result.analysis && result.analysis.map((item, index) => (
                                <View key={index} style={styles.resultItem}>
                                    <View style={[styles.resultIconSmall, {
                                        backgroundColor: item.suitability === 'beneficial' ? '#E8F5E9' :
                                            item.suitability === 'harmful' ? '#FFEBEE' : '#FFF3E0'
                                    }]}>
                                        <Text style={{ fontSize: 24 }}>
                                            {item.suitability === 'beneficial' ? '🥗' : item.suitability === 'harmful' ? '🚫' : '⚠️'}
                                        </Text>
                                    </View>
                                    <View style={styles.itemTextContent}>
                                        <Text style={styles.detectedFoodSmall}>{item.name || item.foodName}</Text>
                                        <Text style={styles.resultDescSmall}>{item.reasoning}</Text>
                                    </View>
                                </View>
                            ))}

                            {result && result.overallTip && (
                                <View style={styles.overallTipBox}>
                                    <Text style={styles.overallTipTitle}>전문가 조언</Text>
                                    <Text style={styles.overallTipText}>{result.overallTip}</Text>
                                </View>
                            )}
                        </ScrollView>

                        <TouchableOpacity style={styles.saveBtn} onPress={closeResult}>
                            <Text style={styles.saveBtnText}>확인 완료</Text>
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
        width: '100%',
        height: '100%',
    },
    overlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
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
        width: 250,
        height: 250,
        borderWidth: 0,
        borderColor: 'transparent',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 100, // Visual centering adjustment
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
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        paddingBottom: 40,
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
    resultContent: {
        alignItems: 'center',
        marginBottom: 32,
    },
    resultIcon: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    detectedFood: {
        fontSize: 24,
        fontWeight: '800',
        color: '#333',
        marginBottom: 8,
    },
    badge: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 8,
        marginBottom: 16,
    },
    badgeText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 12,
        letterSpacing: 1,
    },
    resultDesc: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
        paddingHorizontal: 20,
        lineHeight: 20,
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
    modeSelector: {
        flexDirection: 'row',
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderRadius: 25,
        padding: 4,
        marginBottom: 20,
    },
    modeBtn: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    modeBtnActive: {
        backgroundColor: THEME_COLOR,
    },
    modeBtnText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
    },
    modeBtnTextActive: {
        color: '#000',
    },
    resultScroll: {
        width: '100%',
        maxHeight: 400,
        marginBottom: 20,
    },
    resultItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f8f9fa',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        width: '100%',
    },
    resultIconSmall: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    itemTextContent: {
        flex: 1,
    },
    detectedFoodSmall: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
        marginBottom: 4,
    },
    resultDescSmall: {
        fontSize: 12,
        color: '#666',
        lineHeight: 18,
    },
    overallTipBox: {
        width: '100%',
        backgroundColor: '#F1F8E9',
        borderRadius: 12,
        padding: 16,
        marginTop: 8,
    },
    overallTipTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#2E7D32',
        marginBottom: 4,
    },
    overallTipText: {
        fontSize: 13,
        color: '#444',
        lineHeight: 20,
    },
});
