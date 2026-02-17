import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types';
import { CONSTITUTIONS, DIET_DATA } from '../data';
import { GeminiService } from '../services/GeminiService';
import { useUser } from '../contexts/UserContext';

type HomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

interface Props {
    navigation: HomeScreenNavigationProp;
}

const { width, height } = Dimensions.get('window');
const THEME_COLOR = '#13ecb6';

export default function HomeScreen({ navigation }: Props) {
    const { constitution: myConstitutionKey, setConstitution, isLoading: loading } = useUser();
    const [searchText, setSearchText] = useState('');

    const saveConstitution = async (key: string) => {
        try {
            await setConstitution(key);
        } catch (e) {
            Alert.alert('Error', 'Failed to save constitution.');
        }
    };

    const renderSelectionScreen = () => (
        <View style={styles.selectionContainer}>
            <Text style={styles.selectionTitle}>8체질 다이어트</Text>
            <Text style={styles.selectionSubtitle}>당신의 체질을 선택해주세요</Text>
            <View style={styles.grid}>
                {CONSTITUTIONS.map((item) => (
                    <TouchableOpacity
                        key={item.key}
                        style={[styles.selectionCard, { borderColor: item.color + '40' }]}
                        onPress={() => saveConstitution(item.key)}
                    >
                        <View style={[styles.circle, { backgroundColor: item.color }]} />
                        <Text style={styles.selectionCardText}>{item.name}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );

    const renderDashboard = () => {
        const myInfo = CONSTITUTIONS.find((c) => c.key === myConstitutionKey);

        return (
            <View style={styles.dashboardContainer}>
                {/* Header */}
                <View style={styles.header}>
                    <View>
                        <Text style={styles.greeting}>안녕하세요 👋</Text>
                        <Text style={styles.constitutionName}>{myInfo?.name || '체질을 선택하세요'}</Text>
                    </View>
                    <TouchableOpacity onPress={() => saveConstitution('')}>
                        <Ionicons name="person-circle-outline" size={32} color="#333" />
                    </TouchableOpacity>
                </View>

                {/* 1. Main AI Scan Hero Area */}
                <TouchableOpacity
                    style={styles.heroSection}
                    activeOpacity={0.9}
                    onPress={() => navigation.navigate('Camera')}
                >
                    <View style={styles.heroHeader}>
                        <View style={styles.heroBadge}>
                            <Text style={styles.heroBadgeText}>CORE FEATURE</Text>
                        </View>
                        <Ionicons name="sparkles" size={18} color={THEME_COLOR} />
                    </View>

                    <View style={styles.scanHeroContent}>
                        <View style={styles.scanHeroText}>
                            <Text style={styles.heroTitle}>AI 식단 스캔</Text>
                            <Text style={styles.heroDescription}>
                                음식 사진을 찍으면 당신의 {"\n"}
                                {myInfo?.name || '체질'}에 맞는지 분석해 드려요.
                            </Text>
                        </View>
                        <View style={styles.scanIconWrapper}>
                            <Ionicons name="camera" size={48} color={THEME_COLOR} />
                        </View>
                    </View>

                    <View style={styles.heroDivider} />

                    <View style={styles.scanActionRow}>
                        <Text style={styles.scanActionText}>지금 바로 분석 시작하기</Text>
                        <Ionicons name="chevron-forward" size={16} color={THEME_COLOR} />
                    </View>
                </TouchableOpacity>

                {/* 2. Quick Menu - 2x2 그리드 */}
                <View style={styles.menuGrid}>
                    <View style={styles.menuRow}>
                        <TouchableOpacity
                            style={styles.menuItem}
                            onPress={() => navigation.navigate('Detail', { constitution: myConstitutionKey! })}
                        >
                            <View style={[styles.menuIconBg, { backgroundColor: '#F0F9FF' }]}>
                                <Ionicons name="book-outline" size={40} color="#0EA5E9" />
                            </View>
                            <Text style={styles.menuText}>체질 가이드</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.menuItem}
                            onPress={() => navigation.navigate('Search')}
                        >
                            <View style={[styles.menuIconBg, { backgroundColor: '#F0FDF4' }]}>
                                <Ionicons name="search-outline" size={40} color="#22C55E" />
                            </View>
                            <Text style={styles.menuText}>음식 검색</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.menuRow}>
                        <TouchableOpacity
                            style={styles.menuItem}
                            onPress={() => navigation.navigate('Chat')}
                        >
                            <View style={[styles.menuIconBg, { backgroundColor: '#FDF2F8' }]}>
                                <Ionicons name="chatbubbles-outline" size={40} color="#EC4899" />
                            </View>
                            <Text style={styles.menuText}>AI 상담</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.menuItem}
                            onPress={() => navigation.navigate('History')}
                        >
                            <View style={[styles.menuIconBg, { backgroundColor: '#FFF7ED' }]}>
                                <Ionicons name="fitness-outline" size={40} color="#F97316" />
                            </View>
                            <Text style={styles.menuText}>기록</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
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
        backgroundColor: '#fff',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    // Selection Screen
    selectionContainer: {
        flex: 1,
        padding: 32,
        justifyContent: 'space-between',
    },
    selectionTitle: {
        fontSize: 32,
        fontWeight: '900',
        color: '#000',
        marginBottom: 8,
    },
    selectionSubtitle: {
        fontSize: 16,
        color: '#666',
        marginBottom: 40,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    selectionCard: {
        width: '47%',
        backgroundColor: '#F9F9F9',
        borderRadius: 24,
        padding: 24,
        alignItems: 'center',
        borderWidth: 1.5,
        marginBottom: 20,
        aspectRatio: 1,
        justifyContent: 'center',
    },
    circle: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginBottom: 16,
    },
    selectionCardText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
        textAlign: 'center',
    },
    // Dashboard
    dashboardContainer: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 12,
        justifyContent: 'space-between',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 16,
    },
    greeting: {
        fontSize: 16,
        color: '#999',
        fontWeight: '500',
    },
    constitutionName: {
        fontSize: 28,
        fontWeight: '800',
        color: '#000',
    },
    heroSection: {
        backgroundColor: '#111',
        borderRadius: 32,
        padding: 24,
        marginBottom: 32,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 10,
    },
    heroHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    heroBadge: {
        backgroundColor: 'rgba(255,255,255,0.1)',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 12,
    },
    heroBadgeText: {
        color: THEME_COLOR,
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1,
    },
    heroTitle: {
        color: '#fff',
        fontSize: 28,
        fontWeight: '900',
        marginBottom: 8,
    },
    heroDescription: {
        color: '#aaa',
        fontSize: 14,
        lineHeight: 22,
    },
    scanHeroContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginVertical: 12,
    },
    scanHeroText: {
        flex: 1,
    },
    scanIconWrapper: {
        width: 80,
        height: 80,
        backgroundColor: 'rgba(19, 236, 182, 0.1)',
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scanActionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    scanActionText: {
        color: THEME_COLOR,
        fontSize: 14,
        fontWeight: '700',
    },
    heroDivider: {
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.1)',
        marginVertical: 20,
    },
    menuGrid: {
        marginBottom: 10,
    },
    menuRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 12,
    },
    menuItem: {
        alignItems: 'center',
        width: width * 0.42,
        backgroundColor: '#FAFAFA',
        paddingVertical: 20,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#E5E5E5',
    },
    menuIconBg: {
        width: 76,
        height: 76,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    menuText: {
        fontSize: 17,
        fontWeight: '800',
        color: '#222',
        textAlign: 'center',
    }
});
