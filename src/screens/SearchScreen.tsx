import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, FlatList, StyleSheet, TouchableOpacity, Image, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { DIET_DATA, CONSTITUTIONS } from '../data';
import { GeminiService } from '../services/GeminiService';

type Props = NativeStackScreenProps<RootStackParamList, 'Search'>;

const THEME_COLOR = '#13ecb6';

interface FoodItem {
    name: string;
    type: 'beneficial' | 'harmful' | 'moderate';
    reason?: string;
}

export default function SearchScreen({ navigation }: Props) {
    const [query, setQuery] = useState('');
    const [myConstitution, setMyConstitution] = useState<string | null>(null);
    const [results, setResults] = useState<FoodItem[]>([]);
    const [filter, setFilter] = useState<'all' | 'beneficial' | 'harmful'>('all');
    const [isSearchingAI, setIsSearchingAI] = useState(false);

    useEffect(() => {
        loadConstitution();
    }, []);

    useEffect(() => {
        if (myConstitution && !isSearchingAI) {
            searchFoods(query);
        }
    }, [query, myConstitution, filter]);

    const loadConstitution = async () => {
        const saved = await AsyncStorage.getItem('user_constitution');
        setMyConstitution(saved);
    };

    const searchFoods = (text: string) => {
        if (!myConstitution) return;

        const diet = DIET_DATA[myConstitution];
        if (!diet) return;

        let allFoods: FoodItem[] = [
            ...diet.beneficial.map(f => ({ name: f, type: 'beneficial' as const })),
            ...diet.harmful.map(f => ({ name: f, type: 'harmful' as const })),
        ];

        if (text) {
            allFoods = allFoods.filter(item => item.name.includes(text));
        }

        if (filter !== 'all') {
            allFoods = allFoods.filter(item => item.type === filter);
        }

        setResults(allFoods);
    };

    const handleAISearch = async () => {
        if (!query || !myConstitution) return;

        setIsSearchingAI(true);
        try {
            const aiResult = await GeminiService.searchFood(query, myConstitution);
            // aiResult is { name, type, reason }
            setResults([aiResult as FoodItem]);
        } catch (e) {
            console.error(e);
            Alert.alert("오류", "AI 검색 중 문제가 발생했습니다.");
        } finally {
            setIsSearchingAI(false);
        }
    };

    const renderItem = ({ item }: { item: FoodItem }) => (
        <View style={styles.card}>
            <View style={styles.cardImagePlaceholder}>
                <Text style={{ fontSize: 24 }}>
                    {item.type === 'beneficial' ? '🥗' : item.type === 'harmful' ? '🥩' : '⚖️'}
                </Text>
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
                            {item.type === 'beneficial' ? '유익함 (Beneficial)' : item.type === 'harmful' ? '해로움 (Harmful)' : '보통 (Moderate)'}
                        </Text>
                    </View>
                </View>
                <Text style={styles.cardDesc}>
                    {item.reason ? item.reason :
                        item.type === 'beneficial' ? '체질에 생기를 때려넣어줍니다.' : '건강을 위해 피하는 것이 상책입니다.'}
                </Text>
            </View>
            <TouchableOpacity style={styles.actionBtn}>
                <Ionicons name="chevron-forward" size={20} color="#ccc" />
            </TouchableOpacity>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>음식 검색</Text>
                <View style={{ width: 24 }} />
            </View>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
                <View style={styles.searchBar}>
                    <Ionicons name="search" size={20} color="#999" />
                    <TextInput
                        style={styles.input}
                        placeholder="음식 이름을 입력하세요..."
                        value={query}
                        onChangeText={(text) => {
                            setQuery(text);
                            setIsSearchingAI(false); // Reset AI mode on typing
                        }}
                        placeholderTextColor="#999"
                        returnKeyType="search"
                        onSubmitEditing={() => query && results.length === 0 && handleAISearch()}
                    />
                    {query.length > 0 && (
                        <TouchableOpacity onPress={() => {
                            setQuery('');
                            setIsSearchingAI(false);
                        }}>
                            <Ionicons name="close-circle" size={20} color="#ccc" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Filter Chips (Hide during AI search for simplicity) */}
            {!isSearchingAI && results.length > 0 && !results[0].reason && (
                <View style={styles.filterRow}>
                    {['all', 'beneficial', 'harmful'].map((f) => (
                        <TouchableOpacity
                            key={f}
                            style={[styles.filterChip, filter === f && styles.activeFilterChip]}
                            onPress={() => setFilter(f as any)}
                        >
                            <Text style={[styles.filterText, filter === f && styles.activeFilterText]}>
                                {f === 'all' ? '전체' : f === 'beneficial' ? '유익함' : '해로움'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}

            {/* AI Search CTA */}
            {query.length > 0 && !isSearchingAI && (
                <TouchableOpacity style={styles.aiSearchBtn} onPress={handleAISearch}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontSize: 20, marginRight: 10 }}>✨</Text>
                        <View>
                            <Text style={styles.aiSearchBtnText}>"{query}" AI에게 자세히 물어보기</Text>
                            <Text style={styles.aiSearchSubtext}>체질별 맞춤 분석 결과를 제공합니다</Text>
                        </View>
                    </View>
                </TouchableOpacity>
            )}

            {/* Results List */}
            {isSearchingAI ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={THEME_COLOR} />
                    <Text style={styles.loadingText}>AI가 '{query}'에 대해 분석 중입니다...{'\n'}잠시만 기다려주세요.</Text>
                </View>
            ) : (
                <FlatList
                    data={results}
                    renderItem={renderItem}
                    keyExtractor={(item, index) => item.name + index} // item.name might duplicate in AI search
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons name="search-outline" size={64} color="#ddd" />
                            <Text style={styles.emptyText}>
                                {query ? '검색 결과가 없습니다.\n위의 AI 버튼을 눌러보세요!' : '궁금한 음식 이름을 입력하세요.'}
                            </Text>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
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
        padding: 4,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
    },
    searchContainer: {
        paddingHorizontal: 20,
        paddingBottom: 12,
        backgroundColor: '#fff',
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F5F5F5',
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 48,
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: '#333',
        marginLeft: 8,
    },
    filterRow: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        paddingVertical: 8,
        gap: 8,
    },
    filterChip: {
        paddingVertical: 6,
        paddingHorizontal: 16,
        borderRadius: 20,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    activeFilterChip: {
        backgroundColor: '#333',
        borderColor: '#333',
    },
    filterText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '600',
    },
    activeFilterText: {
        color: '#fff',
    },
    list: {
        padding: 20,
        paddingTop: 8,
    },
    card: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    cardImagePlaceholder: {
        width: 56,
        height: 56,
        borderRadius: 12,
        backgroundColor: '#F5F5F5',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    cardContent: {
        flex: 1,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
        marginBottom: 4,
    },
    cardMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    statusBadge: {
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 8,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '700',
    },
    cardDesc: {
        fontSize: 12,
        color: '#888',
    },
    actionBtn: {
        padding: 8,
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 80,
    },
    emptyText: {
        marginTop: 16,
        fontSize: 16,
        color: '#999',
        textAlign: 'center',
        lineHeight: 24,
    },
    aiSearchBtn: {
        backgroundColor: '#13ecb6',
        marginHorizontal: 20,
        marginBottom: 15,
        padding: 16,
        borderRadius: 16,
        alignItems: 'center',
        shadowColor: '#13ecb6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    aiSearchBtnText: {
        color: '#000',
        fontWeight: '800',
        fontSize: 16,
    },
    aiSearchSubtext: {
        color: 'rgba(0,0,0,0.6)',
        fontSize: 12,
        fontWeight: '500',
    },
    loadingContainer: {
        marginTop: 40,
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 16,
        color: '#666',
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 20,
    }
});
