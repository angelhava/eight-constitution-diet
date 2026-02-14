import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, FlatList, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { DIET_DATA, CONSTITUTIONS } from '../data';
import { GeminiService } from '../services/GeminiService';

type Props = NativeStackScreenProps<RootStackParamList, 'Chat'>;

const THEME_COLOR = '#13ecb6';

interface Message {
    id: string;
    text: string;
    sender: 'user' | 'ai';
    timestamp: number;
}

export default function ChatScreen({ navigation }: Props) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const flatListRef = useRef<FlatList>(null);
    const [myConstitution, setMyConstitution] = useState<string | null>(null);

    useEffect(() => {
        loadConstitution();
    }, []);

    const loadConstitution = async () => {
        const saved = await AsyncStorage.getItem('user_constitution');
        setMyConstitution(saved);

        // Initial welcome message
        const constitutionName = saved ? CONSTITUTIONS.find(c => c.key === saved)?.name : '회원';
        const welcomeMsg: Message = {
            id: 'welcome',
            text: `안녕하세요, ${constitutionName}님.\n8체질 전문 상담사입니다. 무엇이 궁금하신가요?`,
            sender: 'ai',
            timestamp: Date.now(),
        };
        setMessages([welcomeMsg]);
    };

    const sendMessage = async () => {
        if (!input.trim()) return;

        const userMsg: Message = {
            id: Date.now().toString(),
            text: input,
            sender: 'user',
            timestamp: Date.now(),
        };

        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setLoading(true);

        try {
            // Real Gemini Chat
            const aiResponseText = await GeminiService.chatWithExpert(userMsg.text, myConstitution);

            const aiMsg: Message = {
                id: (Date.now() + 1).toString(),
                text: aiResponseText,
                sender: 'ai',
                timestamp: Date.now(),
            };
            setMessages(prev => [...prev, aiMsg]);
        } catch (error) {
            console.error(error);
            const errorMsg: Message = {
                id: (Date.now() + 1).toString(),
                text: "죄송합니다. 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
                sender: 'ai',
                timestamp: Date.now(),
            };
            setMessages(prev => [...prev, errorMsg]);
        } finally {
            setLoading(false);
        }
    };

    const renderItem = ({ item }: { item: Message }) => {
        const isUser = item.sender === 'user';
        return (
            <View style={[styles.messageBubble, isUser ? styles.userBubble : styles.aiBubble]}>
                {!isUser && (
                    <View style={styles.avatar}>
                        <Ionicons name="medical" size={16} color="#fff" />
                    </View>
                )}
                <View style={[styles.bubbleContent, isUser ? styles.userContent : styles.aiContent]}>
                    <Text style={[styles.messageText, isUser ? styles.userText : styles.aiText]}>
                        {item.text}
                    </Text>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
            >
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#333" />
                    </TouchableOpacity>
                    <View>
                        <Text style={styles.headerTitle}>AI 체질 상담소</Text>
                        <Text style={styles.headerSubtitle}>Generative AI • Expert Bot</Text>
                    </View>
                    <TouchableOpacity style={styles.moreBtn}>
                        <Ionicons name="ellipsis-horizontal" size={24} color="#333" />
                    </TouchableOpacity>
                </View>

                <FlatList
                    ref={flatListRef}
                    data={messages}
                    renderItem={renderItem}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.list}
                    onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
                    keyboardDismissMode="on-drag"
                />

                {loading && (
                    <View style={styles.typingIndicator}>
                        <ActivityIndicator size="small" color={THEME_COLOR} />
                        <Text style={styles.typingText}>Gemini가 답변을 생각중입니다...</Text>
                    </View>
                )}

                <View style={styles.inputContainer}>
                    <TouchableOpacity style={styles.plusBtn}>
                        <Ionicons name="add" size={24} color="#999" />
                    </TouchableOpacity>
                    <TextInput
                        style={styles.input}
                        placeholder="궁금한 내용을 입력하세요"
                        value={input}
                        onChangeText={setInput}
                        placeholderTextColor="#999"
                        returnKeyType="send"
                        onSubmitEditing={sendMessage}
                    />
                    <TouchableOpacity
                        style={[styles.sendButton, !input.trim() && styles.disabledSendBtn]}
                        onPress={sendMessage}
                        disabled={!input.trim()}
                    >
                        <Ionicons name="arrow-up" size={20} color="#fff" />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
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
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    backButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
    },
    headerSubtitle: {
        fontSize: 12,
        color: THEME_COLOR,
        fontWeight: '600',
    },
    moreBtn: {
        padding: 4,
    },
    list: {
        padding: 20,
        paddingBottom: 20,
    },
    messageBubble: {
        marginBottom: 16,
        flexDirection: 'row',
        alignItems: 'flex-end',
    },
    userBubble: {
        justifyContent: 'flex-end',
    },
    aiBubble: {
        justifyContent: 'flex-start',
    },
    avatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: THEME_COLOR,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
    },
    bubbleContent: {
        maxWidth: '75%',
        padding: 16,
        borderRadius: 20,
    },
    userContent: {
        backgroundColor: '#333',
        borderBottomRightRadius: 4,
    },
    aiContent: {
        backgroundColor: '#fff',
        borderBottomLeftRadius: 4,
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    messageText: {
        fontSize: 15,
        lineHeight: 22,
    },
    userText: {
        color: '#fff',
    },
    aiText: {
        color: '#333',
    },
    typingIndicator: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 10,
    },
    typingText: {
        fontSize: 12,
        color: '#999',
        marginLeft: 8,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#F0F0F0',
    },
    plusBtn: {
        padding: 8,
    },
    input: {
        flex: 1,
        backgroundColor: '#F5F5F5',
        borderRadius: 24,
        paddingHorizontal: 16,
        paddingVertical: 10,
        marginHorizontal: 8,
        fontSize: 15,
        maxHeight: 100,
    },
    sendButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: THEME_COLOR,
        justifyContent: 'center',
        alignItems: 'center',
    },
    disabledSendBtn: {
        backgroundColor: '#E0E0E0',
    },
});
