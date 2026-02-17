import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { Ionicons } from '@expo/vector-icons';

type Props = NativeStackScreenProps<RootStackParamList, 'FoodDetail'>;

const { height } = Dimensions.get('window');
const THEME_COLOR = '#13ecb6';

export default function FoodDetailScreen({ route, navigation }: Props) {
    const { foodName, type, reason, imageUrl } = route.params;

    const getStatusInfo = (type: 'beneficial' | 'harmful' | 'moderate') => {
        switch (type) {
            case 'beneficial':
                return { label: '유익함', color: '#13ecb6', icon: 'checkmark-circle' };
            case 'harmful':
                return { label: '해로움', color: '#FF5252', icon: 'close-circle' };
            default:
                return { label: '보통', color: '#FFB300', icon: 'remove-circle' };
        }
    };

    const status = getStatusInfo(type);

    return (
        <View style={styles.container}>
            {/* Hero Image Section */}
            <View style={styles.heroContainer}>
                {imageUrl ? (
                    <Image source={{ uri: imageUrl }} style={styles.heroImage} />
                ) : (
                    <View style={styles.placeholderImg}>
                        <Ionicons name="fast-food-outline" size={80} color="#333" />
                    </View>
                )}

                {/* Overlay Header */}
                <SafeAreaView style={styles.absHeader}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="chevron-back" size={24} color="#fff" />
                    </TouchableOpacity>
                </SafeAreaView>

                {/* Glassmorphism Title Card Area */}
                <View style={styles.glassHeader}>
                    <View style={styles.titleRow}>
                        <Text style={styles.foodName}>{foodName}</Text>
                        <View style={[styles.statusBadge, { backgroundColor: status.color }]}>
                            <Text style={styles.statusText}>{status.label}</Text>
                        </View>
                    </View>
                </View>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Insight Section */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="sparkles-outline" size={20} color={THEME_COLOR} />
                        <Text style={styles.sectionTitle}>AI 정밀 분석 결과</Text>
                    </View>
                    <View style={styles.reasonCard}>
                        <Text style={styles.reasonText}>
                            {reason || (type === 'beneficial'
                                ? '이 식재료는 당신의 체질 에너지를 활성화하는 데 매우 효과적입니다.'
                                : '이 식재료는 체질의 불균형을 야기할 수 있으므로 주의가 필요합니다.')}
                        </Text>
                    </View>
                </View>

                {/* Advice Section */}
                <View style={styles.section}>
                    <Text style={styles.adviceTitle}>체질 전문가 가이드</Text>
                    <View style={styles.adviceRow}>
                        <View style={styles.advicePoint} />
                        <Text style={styles.adviceText}>
                            {type === 'beneficial' ? '매일 규칙적으로 섭취하시면 활력 증진에 큰 도움이 됩니다.' : '가급적 대체 식재료를 사용하시는 것을 권장합니다.'}
                        </Text>
                    </View>
                </View>

                <TouchableOpacity
                    style={styles.chatBtn}
                    onPress={() => navigation.navigate('Chat')}
                >
                    <Text style={styles.chatBtnText}>이 음식에 대해 더 궁금하신가요?</Text>
                    <Ionicons name="arrow-forward" size={18} color="#000" />
                </TouchableOpacity>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    heroContainer: {
        height: height * 0.45,
        width: '100%',
        backgroundColor: '#000',
    },
    heroImage: {
        width: '100%',
        height: '100%',
        opacity: 0.8,
    },
    placeholderImg: {
        width: '100%',
        height: '100%',
        backgroundColor: '#F5F5F5',
        justifyContent: 'center',
        alignItems: 'center',
    },
    absHeader: {
        position: 'absolute',
        top: 0,
        left: 20,
    },
    backBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(0,0,0,0.3)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    glassHeader: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 30,
        backgroundColor: 'rgba(255,255,255,0.95)',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
    },
    titleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    foodName: {
        fontSize: 32,
        fontWeight: '900',
        color: '#000',
        letterSpacing: -0.5,
    },
    statusBadge: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 10,
    },
    statusText: {
        color: '#000',
        fontWeight: '800',
        fontSize: 12,
    },
    scrollContent: {
        padding: 30,
        paddingTop: 10,
    },
    section: {
        marginBottom: 32,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#000',
        marginLeft: 8,
    },
    reasonCard: {
        backgroundColor: '#F9F9F9',
        padding: 24,
        borderRadius: 24,
    },
    reasonText: {
        fontSize: 16,
        color: '#444',
        lineHeight: 26,
        fontWeight: '500',
    },
    adviceTitle: {
        fontSize: 14,
        fontWeight: '800',
        color: '#999',
        marginBottom: 12,
        letterSpacing: 1,
    },
    adviceRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    advicePoint: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: THEME_COLOR,
        marginTop: 8,
        marginRight: 10,
    },
    adviceText: {
        fontSize: 15,
        color: '#666',
        lineHeight: 22,
        flex: 1,
    },
    chatBtn: {
        backgroundColor: THEME_COLOR,
        padding: 20,
        borderRadius: 24,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 10,
    },
    chatBtnText: {
        color: '#000',
        fontWeight: '800',
        fontSize: 16,
        marginRight: 10,
    }
});
