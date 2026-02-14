import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, FlatList, StyleSheet, ScrollView, Image, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { RootStackParamList } from '../types';
import { CONSTITUTIONS, DIET_DATA } from '../data';
import { GeminiService } from '../services/GeminiService';

type HomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

interface Props {
    navigation: HomeScreenNavigationProp;
}

const THEME_COLOR = '#13ecb6'; // Stitch Custom Color

export default function HomeScreen({ navigation }: Props) {
    const [loading, setLoading] = useState(true);
    const [myConstitutionKey, setMyConstitutionKey] = useState<string | null>(null);
    const [recommendation, setRecommendation] = useState<{ foodName: string; reason: string } | null>(null);

    const loadConstitution = async () => {
        try {
            const saved = await AsyncStorage.getItem('user_constitution');
            setMyConstitutionKey(saved);

            if (saved) {
                // Try to load cached recommendation first
                const today = new Date().toISOString().split('T')[0];
                const cachedRec = await AsyncStorage.getItem(`cached_rec_${saved}`);
                if (cachedRec) {
                    const parsed = JSON.parse(cachedRec);
                    if (parsed.date === today) {
                        console.log(`[HomeScreen] Using cached recommendation for ${saved}`);
                        setRecommendation(parsed.data);
                        setLoading(false);
                        return;
                    }
                }

                console.log(`[HomeScreen] Fetching fresh recommendation for: ${saved}`);
                // Fetch AI Recommendation
                const res = await GeminiService.getDailyRecommendation(saved);
                console.log(`[HomeScreen] Recommendation received:`, res);
                setRecommendation(res);

                // Cache it
                await AsyncStorage.setItem(`cached_rec_${saved}`, JSON.stringify({
                    date: today,
                    data: res
                }));
            }
        } catch (e) {
            console.error('Failed to load constitution', e);
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadConstitution();
        }, [])
    );

    const saveConstitution = async (key: string) => {
        try {
            await AsyncStorage.setItem('user_constitution', key);
            setMyConstitutionKey(key);
        } catch (e) {
            Alert.alert('Error', 'Failed to save constitution.');
        }
    };

    const renderSelectionScreen = () => (
        <ScrollView contentContainerStyle={styles.selectionContainer}>
            <Text style={styles.selectionTitle}>Welcome</Text>
            <Text style={styles.selectionSubtitle}>나의 체질을 선택해주세요</Text>
            <View style={styles.grid}>
                {CONSTITUTIONS.map((item) => (
                    <TouchableOpacity
                        key={item.key}
                        style={[styles.selectionCard, { borderColor: item.color }]}
                        onPress={() => saveConstitution(item.key)}
                    >
                        <View style={[styles.circle, { backgroundColor: item.color }]} />
                        <Text style={styles.selectionCardText}>{item.name}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        </ScrollView>
    );

    const renderDashboard = () => {
        const myInfo = CONSTITUTIONS.find(c => c.key === myConstitutionKey);
        const myDiet = myConstitutionKey ? DIET_DATA[myConstitutionKey] : null;

        // Random "Today's Power Foods" from beneficial list
        const powerFoods = myDiet ? myDiet.beneficial.slice(0, 4) : [];

        return (
            <ScrollView contentContainerStyle={styles.dashboardContainer} showsVerticalScrollIndicator={false}>
                {/* Header Section */}
                <View style={styles.headerSection}>
                    <View>
                        <Text style={styles.welcomeText}>환영합니다,</Text>
                        <Text style={styles.userText}>{myInfo?.name}</Text>
                    </View>
                    <TouchableOpacity onPress={() => setMyConstitutionKey(null)} style={styles.changeProfileBtn}>
                        <Text style={styles.changeProfileText}>변경</Text>
                    </TouchableOpacity>
                </View>

                {/* AI Scanner CTA (Main Feature) */}
                <TouchableOpacity
                    style={styles.aiScannerCard}
                    onPress={() => navigation.navigate('Camera')}
                >
                    <View style={styles.scannerContent}>
                        <Text style={styles.scannerBadge}>AI CAMERA</Text>
                        <Text style={styles.scannerTitle}>음식 스캐너</Text>
                        <Text style={styles.scannerSubtitle}>사진을 찍으면 체질 적합도를 분석해드립니다.</Text>
                    </View>
                    <View style={styles.scannerIcon}>
                        <Text style={{ fontSize: 40 }}>📸</Text>
                    </View>
                </TouchableOpacity>

                {/* Quick Actions Row */}
                <View style={styles.quickActionsRow}>
                    <TouchableOpacity
                        style={[styles.quickActionCard, { backgroundColor: '#E0F7FA' }]}
                        onPress={() => navigation.navigate('Search')}
                    >
                        <Text style={styles.quickActionIcon}>🔍</Text>
                        <Text style={styles.quickActionText}>음식 검색</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.quickActionCard, { backgroundColor: '#E8F5E9' }]}
                        onPress={() => navigation.navigate('Detail', { constitution: myConstitutionKey! })}
                    >
                        <Text style={styles.quickActionIcon}>📖</Text>
                        <Text style={styles.quickActionText}>가이드</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.quickActionCard, { backgroundColor: '#F3E5F5' }]}
                        onPress={() => navigation.navigate('Chat')}
                    >
                        <Text style={styles.quickActionIcon}>💬</Text>
                        <Text style={styles.quickActionText}>AI 상담</Text>
                    </TouchableOpacity>
                </View>

                {/* Today's Power Foods (AI Recommended) */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>오늘의 AI 추천 메뉴 👨‍🍳</Text>

                    {recommendation ? (
                        <View style={styles.recommendationCard}>
                            <View style={styles.recommendationHeader}>
                                <Text style={{ fontSize: 30, marginRight: 10 }}>🍽️</Text>
                                <View>
                                    <Text style={styles.recommendationName}>{recommendation.foodName}</Text>
                                    <Text style={styles.recommendationSub}>{new Date().getHours() < 11 ? "아침" : new Date().getHours() > 15 ? "저녁" : "점심"} 추천</Text>
                                </View>
                            </View>
                            <Text style={styles.recommendationReason}>"{recommendation.reason}"</Text>
                        </View>
                    ) : (
                        <View style={styles.loadingRecommendation}>
                            <ActivityIndicator size="small" color={THEME_COLOR} />
                            <Text style={{ marginLeft: 10, color: '#999' }}>AI가 메뉴를 고르고 있습니다...</Text>
                        </View>
                    )}
                </View>

                {/* Stats / Info Card */}
                <View style={styles.infoCard}>
                    <Text style={styles.infoTitle}>체질 건강 팁</Text>
                    <Text style={styles.infoText}>
                        {myInfo?.description} {'\n'}
                        {myInfo?.tip}
                    </Text>
                </View>

            </ScrollView>
        );
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={THEME_COLOR} />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar style="dark" />
            {myConstitutionKey ? renderDashboard() : renderSelectionScreen()}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FAFAFA',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    // Selection Screen Styles
    selectionContainer: {
        padding: 24,
    },
    selectionTitle: {
        fontSize: 28,
        fontWeight: '800',
        color: '#333',
        marginBottom: 8,
    },
    selectionSubtitle: {
        fontSize: 16,
        color: '#666',
        marginBottom: 24,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        justifyContent: 'space-between',
    },
    selectionCard: {
        width: '48%',
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 20,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        aspectRatio: 1,
        marginBottom: 12,
    },
    circle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginBottom: 12,
        opacity: 0.3,
    },
    selectionCardText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#333',
        textAlign: 'center',
    },

    // Dashboard Styles
    dashboardContainer: {
        padding: 20,
    },
    headerSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    welcomeText: {
        fontSize: 16,
        color: '#666',
        marginBottom: 4,
    },
    userText: {
        fontSize: 24,
        fontWeight: '800',
        color: '#333',
    },
    changeProfileBtn: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        backgroundColor: '#F0F0F0',
        borderRadius: 20,
    },
    changeProfileText: {
        fontSize: 12,
        color: '#666',
        fontWeight: '600',
    },
    aiScannerCard: {
        backgroundColor: '#000', // Dark card for contrast
        borderRadius: 24,
        padding: 24,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
        shadowColor: THEME_COLOR,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 8,
    },
    scannerContent: {
        flex: 1,
    },
    scannerBadge: {
        color: THEME_COLOR,
        fontSize: 12,
        fontWeight: '700',
        marginBottom: 8,
        letterSpacing: 1,
    },
    scannerTitle: {
        color: '#fff',
        fontSize: 22,
        fontWeight: '800',
        marginBottom: 6,
    },
    scannerSubtitle: {
        color: '#ccc',
        fontSize: 13,
        lineHeight: 18,
    },
    scannerIcon: {
        width: 60,
        height: 60,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 16,
    },
    quickActionsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 24,
        gap: 12,
    },
    quickActionCard: {
        flex: 1,
        padding: 16,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    quickActionIcon: {
        fontSize: 24,
        marginBottom: 8,
    },
    quickActionText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
    },
    sectionContainer: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
        marginBottom: 16,
    },
    powerFoodsList: {
        gap: 12,
        paddingRight: 16,
    },
    powerFoodCard: {
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 16,
        alignItems: 'center',
        width: 100,
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    powerFoodIconBg: {
        width: 40,
        height: 40,
        backgroundColor: '#F5F5F5',
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    powerFoodText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        textAlign: 'center',
    },
    infoCard: {
        backgroundColor: '#E0F2F1',
        padding: 20,
        borderRadius: 16,
        borderLeftWidth: 4,
        borderLeftColor: THEME_COLOR,
    },
    infoTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#00695C',
        marginBottom: 8,
    },
    infoText: {
        fontSize: 14,
        color: '#004D40',
        lineHeight: 20,
    },
    recommendationCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 20,
        borderWidth: 1,
        borderColor: '#F0F0F0',
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    recommendationHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    recommendationName: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
    },
    recommendationSub: {
        fontSize: 12,
        color: THEME_COLOR,
        fontWeight: '600',
    },
    recommendationReason: {
        fontSize: 14,
        color: '#555',
        lineHeight: 20,
        fontStyle: 'italic',
    },
    loadingRecommendation: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        backgroundColor: '#F9F9F9',
        borderRadius: 16,
    }
});
