import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, TextInput, Alert, Modal, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList, MealRecord } from '../types';
import { StorageService } from '../services/StorageService';

type Props = NativeStackScreenProps<RootStackParamList, 'History'>;

const THEME_COLOR = '#13ecb6';
const { width } = Dimensions.get('window');

export default function HistoryScreen({ navigation }: Props) {
    const [history, setHistory] = useState<MealRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedRecord, setSelectedRecord] = useState<MealRecord | null>(null);
    const [memo, setMemo] = useState('');
    const [isMemoModalVisible, setIsMemoModalVisible] = useState(false);

    useEffect(() => {
        loadHistory();
    }, []);

    const loadHistory = async () => {
        try {
            const records = await StorageService.getMealHistory();
            // Sort by date descending
            setHistory(records.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        } catch (e) {
            console.error('Failed to load history', e);
        } finally {
            setLoading(false);
        }
    };

    const deleteRecord = (id: string) => {
        Alert.alert("기록 삭제", "이 식단 기록을 삭제하시겠습니까?", [
            { text: "취소", style: "cancel" },
            {
                text: "삭제",
                style: "destructive",
                onPress: async () => {
                    try {
                        await StorageService.deleteMealRecord(id);
                        const updated = history.filter(r => r.id !== id);
                        setHistory(updated);
                    } catch (e) {
                        Alert.alert('오류', '기록 삭제에 실패했습니다.');
                    }
                }
            }
        ]);
    };

    const openMemoModal = (record: MealRecord) => {
        setSelectedRecord(record);
        setMemo(record.memo || '');
        setIsMemoModalVisible(true);
    };

    const saveMemo = async () => {
        if (!selectedRecord) return;

        const updated = history.map(r =>
            r.id === selectedRecord.id ? { ...r, memo } : r
        );
        setHistory(updated);
        await StorageService.saveMealHistory(updated);
        setIsMemoModalVisible(false);
        setSelectedRecord(null);
    };

    const getScoreColor = (score: number) => {
        if (score >= 80) return '#10B981'; // Green
        if (score >= 50) return '#F59E0B'; // Orange
        return '#EF4444'; // Red
    };

    const renderItem = ({ item }: { item: MealRecord }) => {
        const dateObj = new Date(item.date);
        const dateStr = `${dateObj.getMonth() + 1}월 ${dateObj.getDate()}일 ${dateObj.getHours()}:${String(dateObj.getMinutes()).padStart(2, '0')}`;

        return (
            <View style={styles.recordCard}>
                <View style={styles.cardHeader}>
                    <View>
                        <Text style={styles.dateText}>{dateStr}</Text>
                        <Text style={styles.foodNames} numberOfLines={1}>
                            {item.foods.map(f => f.name).join(', ')}
                        </Text>
                    </View>
                    <View style={[styles.scoreBadge, { backgroundColor: getScoreColor(item.score) + '20' }]}>
                        <Text style={[styles.scoreText, { color: getScoreColor(item.score) }]}>{item.score}점</Text>
                    </View>
                </View>

                {item.imageUrl && (
                    <Image source={{ uri: item.imageUrl }} style={styles.recordImage} />
                )}

                <View style={styles.suitabilityRow}>
                    {item.foods.slice(0, 3).map((f, i) => (
                        <View key={i} style={[styles.tag, styles[f.suitability]]}>
                            <Text style={styles.tagText}>{f.name}</Text>
                        </View>
                    ))}
                    {item.foods.length > 3 && <Text style={styles.moreText}>+{item.foods.length - 3}</Text>}
                </View>

                {item.memo ? (
                    <TouchableOpacity onPress={() => openMemoModal(item)} style={styles.memoBox}>
                        <Ionicons name="document-text-outline" size={14} color="#666" />
                        <Text style={styles.memoText} numberOfLines={2}>{item.memo}</Text>
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity onPress={() => openMemoModal(item)} style={styles.addMemoBtn}>
                        <Ionicons name="add-circle-outline" size={16} color={THEME_COLOR} />
                        <Text style={styles.addMemoText}>오늘 컨디션 기록하기</Text>
                    </TouchableOpacity>
                )}

                <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => deleteRecord(item.id)}
                >
                    <Ionicons name="trash-outline" size={18} color="#FF9999" />
                </TouchableOpacity>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>식단 기록</Text>
                <View style={{ width: 40 }} />
            </View>

            {loading ? (
                <View style={styles.center}>
                    <Text>기록을 불러오는 중...</Text>
                </View>
            ) : history.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Ionicons name="calendar-outline" size={64} color="#DDD" />
                    <Text style={styles.emptyText}>아직 저장된 식단 기록이 없습니다.</Text>
                    <Text style={styles.emptySubText}>AI 스캔으로 식단을 분석하고 기록해보세요!</Text>
                    <TouchableOpacity
                        style={styles.goCameraBtn}
                        onPress={() => navigation.navigate('Camera')}
                    >
                        <Text style={styles.goCameraBtnText}>식단 스캔하러 가기</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <FlatList
                    data={history}
                    renderItem={renderItem}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                />
            )}

            {/* Memo Modal */}
            <Modal
                visible={isMemoModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setIsMemoModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>식사 후 컨디션 메모</Text>
                        <TextInput
                            style={styles.memoInput}
                            placeholder="속은 편했나요? 다른 증상은 없었나요?"
                            multiline
                            value={memo}
                            onChangeText={setMemo}
                            maxLength={200}
                        />
                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[styles.modalBtn, styles.cancelBtn]}
                                onPress={() => setIsMemoModalVisible(false)}
                            >
                                <Text style={styles.cancelBtnText}>취소</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalBtn, styles.saveBtn]}
                                onPress={saveMemo}
                            >
                                <Text style={styles.saveBtnText}>저장하기</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 15,
        backgroundColor: '#fff',
    },
    backButton: {
        padding: 8,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    listContent: {
        padding: 20,
        paddingBottom: 40,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    recordCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 16,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
        position: 'relative',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    dateText: {
        fontSize: 13,
        color: '#94A3B8',
        marginBottom: 4,
    },
    foodNames: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#334155',
        width: width * 0.5,
    },
    scoreBadge: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    scoreText: {
        fontSize: 15,
        fontWeight: 'bold',
    },
    recordImage: {
        width: '100%',
        height: 180,
        borderRadius: 12,
        marginBottom: 12,
        backgroundColor: '#F1F5F9',
    },
    suitabilityRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        marginBottom: 12,
    },
    tag: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        marginRight: 8,
        marginBottom: 6,
    },
    tagText: {
        fontSize: 12,
        fontWeight: '600',
    },
    beneficial: {
        backgroundColor: '#D1FAE5',
        borderWidth: 1,
        borderColor: '#10B981',
    },
    moderate: {
        backgroundColor: '#FEF3C7',
        borderWidth: 1,
        borderColor: '#F59E0B',
    },
    harmful: {
        backgroundColor: '#FEE2E2',
        borderWidth: 1,
        borderColor: '#EF4444',
    },
    tagText_beneficial: { color: '#065F46' },
    tagText_moderate: { color: '#92400E' },
    tagText_harmful: { color: '#991B1B' },
    moreText: {
        fontSize: 12,
        color: '#94A3B8',
        marginLeft: 4,
    },
    memoBox: {
        flexDirection: 'row',
        backgroundColor: '#F8FAFC',
        padding: 12,
        borderRadius: 12,
        alignItems: 'flex-start',
    },
    memoText: {
        fontSize: 13,
        color: '#475569',
        marginLeft: 8,
        lineHeight: 18,
        flex: 1,
    },
    addMemoBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 8,
    },
    addMemoText: {
        fontSize: 13,
        color: THEME_COLOR,
        marginLeft: 6,
        fontWeight: '600',
    },
    deleteBtn: {
        position: 'absolute',
        bottom: 12,
        right: 12,
        padding: 8,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#64748B',
        marginTop: 20,
    },
    emptySubText: {
        fontSize: 14,
        color: '#94A3B8',
        textAlign: 'center',
        marginTop: 10,
    },
    goCameraBtn: {
        marginTop: 30,
        backgroundColor: THEME_COLOR,
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 25,
    },
    goCameraBtnText: {
        color: '#000',
        fontWeight: 'bold',
        fontSize: 16,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 24,
        width: '100%',
        maxWidth: 400,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
        color: '#1E293B',
    },
    memoInput: {
        backgroundColor: '#F1F5F9',
        borderRadius: 12,
        padding: 16,
        height: 120,
        textAlignVertical: 'top',
        fontSize: 15,
        color: '#334155',
        marginBottom: 20,
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
    },
    modalBtn: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 12,
        marginLeft: 12,
    },
    cancelBtn: {
        backgroundColor: '#F1F5F9',
    },
    saveBtn: {
        backgroundColor: THEME_COLOR,
    },
    cancelBtnText: {
        color: '#64748B',
        fontWeight: '600',
    },
    saveBtnText: {
        color: '#000',
        fontWeight: 'bold',
    },
});
