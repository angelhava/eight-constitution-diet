import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { DIET_DATA, CONSTITUTIONS } from '../data';
import { GeminiService } from '../services/GeminiService';
import { Ionicons } from '@expo/vector-icons'; // Assuming Ionicons is available, or use a similar icon set
import { CacheService, CACHE_DURATION } from '../services/CacheService';

type Props = NativeStackScreenProps<RootStackParamList, 'Detail'>;

const THEME_COLOR = '#13ecb6';

export default function DetailScreen({ route, navigation }: Props) {
    const { constitution } = route.params;
    const dietInfo = DIET_DATA[constitution];
    const constitutionInfo = CONSTITUTIONS.find(c => c.key === constitution);

    // Lifestyle Tips State
    const [tips, setTips] = React.useState<{
        exercise: string;
        bath: string;
        supplements: string;
        temperament?: string;
        diseases?: string;
        lifestyle?: string;
    } | null>(null);

    /**
     * 🗄️ 체질 가이드 불러오기 (캐시 우선!)
     * 
     * 작동 순서:
     * 1. 메모장(캐시)에서 이 체질의 가이드 찾기
     * 2. 있으면 → 바로 보여주기 (빠름!)
     * 3. 없으면 → AI한테 물어보고 → 메모장에 저장 (7일간 유지)
     */
    React.useEffect(() => {
        const loadLifestyleTips = async () => {
            // 📝 1단계: 메모장 확인하기
            const cacheKey = `lifestyle_${constitution}`;
            console.log(`🔍 [체질 가이드] "${constitution}" 로딩 시작`);

            const cachedTips = await CacheService.get(cacheKey);

            if (cachedTips) {
                // ✅ 메모장에 있었음! 바로 사용
                console.log(`⚡ [캐시 사용] 메모장에서 체질 가이드 가져옴!`);
                setTips(cachedTips);
                return;
            }

            // 🤖 2단계: AI에게 물어보기
            console.log(`🤖 [AI 호출] 메모장에 없어서 AI한테 물어봄`);
            try {
                const aiTips = await GeminiService.getLifestyleTips(constitution);

                // 💾 3단계: 메모장에 적어두기 (7일간 재사용)
                await CacheService.set(cacheKey, aiTips, CACHE_DURATION.LIFESTYLE);
                console.log(`💾 [캐시 저장] 메모장에 적어둠 (7일간 유지)`);

                setTips(aiTips);
            } catch (error) {
                console.error('❌ [체질 가이드 로딩 실패]', error);
            }
        };

        loadLifestyleTips();
    }, [constitution]);

    if (!dietInfo || !constitutionInfo) return null;

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>체질 가이드</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Search')} style={styles.searchButton}>
                    <Ionicons name="search" size={24} color="#333" />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Hero Section */}
                <View style={[styles.heroCard, { backgroundColor: constitutionInfo.color + '20' }]}>
                    <View style={[styles.heroIcon, { backgroundColor: constitutionInfo.color }]}>
                        <Text style={styles.heroIconText}>{constitutionInfo.name[0]}</Text>
                    </View>
                    <Text style={[styles.constitutionName, { color: constitutionInfo.color }]}>{constitutionInfo.name}</Text>
                    <Text style={styles.constitutionDesc}>
                        {getConstitutionDescription(constitution)}
                    </Text>
                </View>

                {/* Lifestyle Guide Section (AI) */}
                <View style={styles.lifestyleCard}>
                    <View style={styles.lifestyleHeader}>
                        <Text style={{ fontSize: 24 }}>🧘</Text>
                        <Text style={styles.lifestyleTitle}>AI 심층 가이드 (Deep Insight)</Text>
                    </View>

                    {tips ? (
                        <>
                            <View style={styles.lifestyleItem}>
                                <Text style={styles.lifestyleLabel}>🧠 성격 및 기질 (Temperament)</Text>
                                <Text style={styles.lifestyleValue}>{tips.temperament}</Text>
                            </View>
                            <View style={styles.lifestyleItem}>
                                <Text style={styles.lifestyleLabel}>⚠️ 주의 질환 (Health Watch)</Text>
                                <Text style={styles.lifestyleValue}>{tips.diseases}</Text>
                            </View>
                            <View style={styles.lifestyleItem}>
                                <Text style={styles.lifestyleLabel}>✨ 핵심 습관 (Key Habits)</Text>
                                <Text style={styles.lifestyleValue}>{tips.lifestyle}</Text>
                            </View>
                            <View style={styles.lifestyleItem}>
                                <Text style={styles.lifestyleLabel}>🏃‍♂️ 추천 운동 (Exercise)</Text>
                                <Text style={styles.lifestyleValue}>{tips.exercise}</Text>
                            </View>
                            <View style={styles.lifestyleItem}>
                                <Text style={styles.lifestyleLabel}>🛁 목욕법 (Bathing)</Text>
                                <Text style={styles.lifestyleValue}>{tips.bath}</Text>
                            </View>
                            <View style={styles.lifestyleItem}>
                                <Text style={styles.lifestyleLabel}>💊 영양 섭취 (Supplements)</Text>
                                <Text style={styles.lifestyleValue}>{tips.supplements}</Text>
                            </View>
                        </>
                    ) : (
                        <Text style={styles.loadingText}>AI가 당신만을 위한 심층 건강 가이드를 작성 중입니다...</Text>
                    )}
                </View>

                {/* Diet Guidance Section */}
                <Text style={styles.sectionHeader}>식단 가이드 (Dietary Guide)</Text>

                <View style={styles.dietCard}>
                    <View style={styles.dietHeader}>
                        <View style={[styles.iconBox, { backgroundColor: '#E8F5E9' }]}>
                            <Text>⭕</Text>
                        </View>
                        <Text style={styles.dietTitle}>유익한 음식 (Beneficial)</Text>
                    </View>
                    <View style={styles.chipContainer}>
                        {dietInfo.beneficial.map((food, index) => (
                            <View key={index} style={[styles.chip, styles.goodChip]}>
                                <Text style={styles.goodChipText}>{food}</Text>
                            </View>
                        ))}
                    </View>
                </View>

                <View style={styles.dietCard}>
                    <View style={styles.dietHeader}>
                        <View style={[styles.iconBox, { backgroundColor: '#FFEBEE' }]}>
                            <Text>❌</Text>
                        </View>
                        <Text style={styles.dietTitle}>해로운 음식 (Harmful)</Text>
                    </View>
                    <View style={styles.chipContainer}>
                        {dietInfo.harmful.map((food, index) => (
                            <View key={index} style={[styles.chip, styles.badChip]}>
                                <Text style={styles.badChipText}>{food}</Text>
                            </View>
                        ))}
                    </View>
                </View>

                {/* Expert Tip Section */}
                <View style={styles.tipCard}>
                    <View style={styles.tipHeader}>
                        <Ionicons name="bulb-outline" size={20} color="#fff" />
                        <Text style={styles.tipTitle}>전문가 팁 (Expert Tip)</Text>
                    </View>
                    <Text style={styles.tipText}>
                        {getExpertTip(constitution)}
                    </Text>
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}

// Helper functions for static content based on constitution
function getConstitutionDescription(key: string): string {
    const descriptions: { [key: string]: string } = {
        mokyang: '간이 강하고 폐가 약한 체질입니다. 육식을 즐기고 땀을 많이 흘리는 것이 건강에 좋습니다.',
        mokeum: '대장이 허약하여 잦은 배변이 특징입니다. 아랫배를 항상 따뜻하게 유지해야 합니다.',
        toyang: '췌장이 강하고 신장이 약합니다. 성격이 급하고 소화력이 강하며 찬 음식이 잘 맞습니다.',
        toeum: '위장이 강하지만 항생제 부작용이 있을 수 있습니다. 페니실린 쇼크에 주의해야 합니다.',
        geumyang: '폐가 강하고 간이 약합니다. 독창적이며 육식보다는 채식과 해산물이 적합합니다.',
        geumeum: '대장이 강하고 담낭이 약합니다. 육식을 금하고 해산물 위주의 식사가 필요합니다.',
        suyang: '신장이 강하고 췌장이 약합니다. 소화기 장애가 잦으므로 과식을 피하고 땀을 흘리지 않는 것이 좋습니다.',
        sueum: '방광이 강하고 위장이 약합니다. 몸이 차고 소화력이 약하므로 따뜻한 소식(少食)이 원칙입니다.',
    };
    return descriptions[key] || '8체질 중 하나입니다. 정확한 진단은 전문가와 상담하세요.';
}

function getExpertTip(key: string): string {
    const tips: { [key: string]: string } = {
        mokyang: '사우나나 운동으로 땀을 흘리는 것이 최고의 건강법입니다. 해산물보다는 뿌리채소와 육류를 드세요.',
        mokeum: '차가운 음료와 술은 대장을 약하게 합니다. 복대를 착용하여 배를 따뜻하게 하세요.',
        toyang: '매운 음식, 닭고기, 인삼 등 열을 내는 음식은 피하세요. 시원하고 맑은 음식이 좋습니다.',
        toeum: '약물 복용에 매우 신중해야 합니다. 자연식 위주의 식생활이 건강의 지름길입니다.',
        geumyang: '허리를 펴고 서 있는 자세가 건강에 좋습니다. 모든 종류의 육식을 끊는 것이 좋습니다.',
        geumeum: '화를 내면 간이 크게 상합니다. 명상과 호흡으로 마음을 다스리고 푸른 잎 채소를 많이 드세요.',
        suyang: '냉수마찰은 금물입니다. 땀을 흘리게 하는 운동보다는 걷기나 요가 등 정적인 운동이 좋습니다.',
        sueum: '위하수가 생기기 쉬우니 식사 후 바로 눕지 마세요. 삼계탕, 인삼차 등 열이 많은 음식이 보약입니다.',
    };
    return tips[key] || '자신의 체질에 맞는 음식 섭취가 건강의 첫걸음입니다.';
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FAFAFA',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: '#fff',
    },
    backButton: {
        padding: 8,
        marginLeft: -8,
    },
    searchButton: {
        padding: 8,
        marginRight: -8,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
    },
    content: {
        padding: 20,
        paddingBottom: 40,
    },
    heroCard: {
        alignItems: 'center',
        padding: 24,
        borderRadius: 24,
        marginBottom: 24,
    },
    heroIcon: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    heroIconText: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#fff',
    },
    constitutionName: {
        fontSize: 24,
        fontWeight: '800',
        marginBottom: 12,
    },
    constitutionDesc: {
        fontSize: 15,
        color: '#555',
        textAlign: 'center',
        lineHeight: 22,
    },
    sectionHeader: {
        fontSize: 20,
        fontWeight: '800',
        color: '#333',
        marginBottom: 16,
        marginLeft: 4,
    },
    dietCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#F0F0F0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    dietHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    iconBox: {
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    dietTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#333',
    },
    chipContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    chip: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
    },
    goodChip: {
        backgroundColor: '#E8F5E9',
    },
    goodChipText: {
        color: '#2E7D32',
        fontWeight: '600',
        fontSize: 14,
    },
    badChip: {
        backgroundColor: '#FFEBEE',
    },
    badChipText: {
        color: '#C62828',
        fontWeight: '600',
        fontSize: 14,
    },
    tipCard: {
        backgroundColor: '#333',
        borderRadius: 20,
        padding: 24,
        marginTop: 8,
    },
    tipHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    tipTitle: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
        marginLeft: 8,
    },
    tipText: {
        color: '#ccc',
        fontSize: 14,
        lineHeight: 20,
    },
    // Lifestyle Card Styles
    lifestyleCard: {
        backgroundColor: '#F3E5F5',
        borderRadius: 20,
        padding: 24,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#E1BEE7',
    },
    lifestyleHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    lifestyleTitle: {
        color: '#1565C0',
        fontSize: 18,
        fontWeight: '800',
        marginLeft: 8,
    },
    lifestyleItem: {
        marginBottom: 12,
    },
    lifestyleLabel: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1976D2',
        marginBottom: 4,
    },
    lifestyleValue: {
        fontSize: 15,
        color: '#333',
        lineHeight: 22,
    },
    loadingText: {
        color: '#666',
        fontSize: 14,
        fontStyle: 'italic',
        textAlign: 'center',
        marginTop: 10,
    }
});
