import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, FlatList, StyleSheet, TouchableOpacity, Image, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList, FoodItem } from '../types';
import { DIET_DATA, CONSTITUTIONS } from '../data';
import { GeminiService } from '../services/GeminiService';
import { ImageService } from '../services/ImageService';
import { useUser } from '../contexts/UserContext';
import { CacheService, CACHE_DURATION } from '../services/CacheService';

type Props = NativeStackScreenProps<RootStackParamList, 'Search'>;

const THEME_COLOR = '#13ecb6';

export default function SearchScreen({ navigation }: Props) {
    const { constitution: myConstitution } = useUser();
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<FoodItem[]>([]);
    const [filter, setFilter] = useState<'all' | 'beneficial' | 'harmful'>('all');
    const [isSearchingAI, setIsSearchingAI] = useState(false);
    const [isFromCache, setIsFromCache] = useState(false); // 캐시에서 가져왔는지 표시

    const searchLocalData = (q: string): FoodItem[] => {
        if (!myConstitution) return [];
        const myDiet = DIET_DATA[myConstitution];
        if (!myDiet) return [];

        const allItems: FoodItem[] = [
            ...(myDiet.beneficial || []).map(name => ({ name, type: 'beneficial' as const })),
            ...(myDiet.harmful || []).map(name => ({ name, type: 'harmful' as const })),
            ...(myDiet.moderate || []).map(name => ({ name, type: 'moderate' as const })),
        ];

        return allItems.filter(item => {
            const matchesQuery = item.name.toLowerCase().includes(q.toLowerCase());
            const matchesFilter = filter === 'all' || item.type === filter;
            return matchesQuery && matchesFilter;
        });
    };

    /**
     * 🔍 AI 음식 검색 (메모장 먼저 확인!)
     * 
     * 작동 순서:
     * 1. 메모장(캐시)에 이미 검색한 적 있는지 확인
     * 2. 있으면 → 바로 보여주기! (빠름! ⚡)
     * 3. 없으면 → AI한테 물어보고 → 메모장에 적어두기
     */
    const handleAISearch = async () => {
        if (!query.trim()) return;
        if (!myConstitution) {
            Alert.alert("알림", "먼저 체질을 설정해주세요!");
            return;
        }

        setIsSearchingAI(true);
        setIsFromCache(false); // 초기화

        try {
            // 📝 1단계: 메모장 확인하기
            // 키 만들기: "search_목양체질_사과" 형식
            const cacheKey = `search_${myConstitution}_${query.trim()}`;

            console.log(`🔍 [검색 시작] "${query}" (체질: ${myConstitution})`);
            const cachedResult = await CacheService.get(cacheKey);

            if (cachedResult) {
                // ✅ 메모장에 있었음! 바로 사용
                console.log(`⚡ [캐시 사용] 메모장에서 바로 가져옴!`);
                setResults([cachedResult as FoodItem]);
                setIsFromCache(true); // 캐시 사용 표시
                return; // AI 호출 안 함!
            }

            // 📞 2단계: AI에게 물어보기
            console.log(`🤖 [AI 호출] 메모장에 없어서 AI한테 물어봄`);
            const aiResult = await GeminiService.searchFood(query, myConstitution);

            // 💾 3단계: 메모장에 적어두기 (다음에 재사용)
            await CacheService.set(cacheKey, aiResult, CACHE_DURATION.FOOD_SEARCH);
            console.log(`💾 [캐시 저장] 메모장에 적어둠 (1일간 유지)`);

            setResults([aiResult as FoodItem]);
            setIsFromCache(false);
        } catch (e) {
            console.error('❌ [검색 실패]', e);
            Alert.alert("분석 오류", "AI 분석 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
        } finally {
            setIsSearchingAI(false);
        }
    };

    const renderItem = ({ item }: { item: FoodItem }) => {
        const imageUrl = item.image || ImageService.getFoodImage(item.name);

        return (
            <TouchableOpacity
                style={styles.card}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('FoodDetail', {
                    foodName: item.name,
                    type: item.type,
                    reason: item.reason,
                    constitution: myConstitution || '',
                    imageUrl: imageUrl
                })}
            >
                <View style={styles.cardImageContainer}>
                    <Image
                        source={{ uri: imageUrl }}
                        style={styles.cardImage}
                        resizeMode="cover"
                    />
                </View>
                <View style={styles.cardContent}>
                    <Text style={styles.cardTitle}>{item.name}</Text>
                    <View style={styles.cardMetaRow}>
                        <View style={[styles.statusBadge, {
                            backgroundColor: item.type === 'beneficial' ? '#E8F5E9' : item.type === 'harmful' ? '#FFEBEE' : '#FFF3E0'
                        }]}>
                            <Text style={[styles.statusText, {
                                color: item.type === 'beneficial' ? '#2E7D32' : item.type === 'harmful' ? '#C62828' : '#E65100'
                            }]}>
                                {item.type === 'beneficial' ? '유익함' : item.type === 'harmful' ? '해로움' : '보통'}
                            </Text>
                        </View>
                    </View>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#DDD" />
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Minimal Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
                    <Ionicons name="close-outline" size={28} color="#333" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>검색</Text>
                <View style={{ width: 40 }} />
            </View>

            {/* Premium Search Input */}
            <View style={styles.searchBox}>
                <Ionicons name="search" size={20} color={THEME_COLOR} />
                <TextInput
                    style={styles.input}
                    placeholder="무엇이 궁금하신가요?"
                    autoFocus={true}
                    value={query}
                    onChangeText={(text) => {
                        setQuery(text);
                        setIsSearchingAI(false);
                    }}
                    placeholderTextColor="#BBB"
                    returnKeyType="search"
                    onSubmitEditing={() => query && results.length === 0 && handleAISearch()}
                />
            </View>

            {/* Simplified Filter */}
            {!isSearchingAI && (
                <View style={styles.filterBar}>
                    {['all', 'beneficial', 'harmful'].map((f) => (
                        <TouchableOpacity
                            key={f}
                            style={[styles.filterBtn, filter === f && styles.activeFilterBtn]}
                            onPress={() => setFilter(f as any)}
                        >
                            <Text style={[styles.filterText, filter === f && styles.activeFilterText]}>
                                {f === 'all' ? '전체' : f === 'beneficial' ? '유익함' : '해로움'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}

            {/* AI Search CTA - More Integrated Design */}
            {query.length > 0 && !isSearchingAI && (
                <TouchableOpacity style={styles.aiButton} onPress={handleAISearch}>
                    <Ionicons name="sparkles" size={18} color="#000" />
                    <Text style={styles.aiButtonText}>AI 정밀 분석 받기</Text>
                </TouchableOpacity>
            )}

            {isSearchingAI ? (
                <View style={styles.loadingBox}>
                    <ActivityIndicator size="small" color={THEME_COLOR} />
                    <Text style={styles.loadingText}>AI가 분석 중...</Text>
                </View>
            ) : (
                <FlatList
                    data={results}
                    renderItem={renderItem}
                    keyExtractor={(item, index) => item.name + index}
                    contentContainerStyle={styles.list}
                    showsVerticalScrollIndicator={false}
                    ListHeaderComponent={
                        results.length > 0 ? (
                            <Text style={styles.listHeading}>
                                {query ? `'${query}' 결과` : '추천 음식'}
                            </Text>
                        ) : null
                    }
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 12,
    },
    headerBtn: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '700',
    },
    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 20,
        paddingVertical: 12,
        borderBottomWidth: 1.5,
        borderBottomColor: '#F0F0F0',
        marginBottom: 16,
    },
    input: {
        flex: 1,
        fontSize: 18,
        fontWeight: '600',
        marginLeft: 12,
        color: '#000',
    },
    filterBar: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        marginBottom: 20,
        gap: 10,
    },
    filterBtn: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: '#F8F8F8',
    },
    activeFilterBtn: {
        backgroundColor: '#000',
    },
    filterText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#888',
    },
    activeFilterText: {
        color: '#fff',
    },
    aiButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: THEME_COLOR,
        marginHorizontal: 20,
        padding: 14,
        borderRadius: 16,
        marginBottom: 20,
    },
    aiButtonText: {
        fontSize: 15,
        fontWeight: '800',
        marginLeft: 8,
    },
    list: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    listHeading: {
        fontSize: 14,
        fontWeight: '800',
        color: '#999',
        marginBottom: 20,
        letterSpacing: 0.5,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
        backgroundColor: '#fff',
    },
    cardImageContainer: {
        width: 52,
        height: 52,
        borderRadius: 14,
        overflow: 'hidden',
        marginRight: 16,
        backgroundColor: '#F5F5F5',
    },
    cardImage: {
        width: '100%',
        height: '100%',
    },
    cardContent: {
        flex: 1,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#000',
        marginBottom: 4,
    },
    cardMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    statusBadge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    statusText: {
        fontSize: 10,
        fontWeight: '800',
    },
    loadingBox: {
        padding: 40,
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 14,
        color: '#999',
    },
});
