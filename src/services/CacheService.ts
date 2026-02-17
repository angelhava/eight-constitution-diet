import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * 🗄️ CacheService - 앱의 "메모장" 역할
 * 
 * 쉬운 설명:
 * - 한 번 물어본 질문의 답을 "메모장"에 적어둡니다
 * - 같은 질문이 들어오면 메모장만 확인하면 되니까 빨라요!
 * - 오래된 메모는 자동으로 지워집니다
 */

// 캐시 항목의 형태
interface CacheItem {
    data: any;              // 실제 저장할 데이터 (음식 정보, 분석 결과 등)
    timestamp: number;      // 언제 저장했는지 (예: 2026-02-17 17:50:00)
    expiresAt: number;      // 언제 만료되는지 (예: 2026-02-18 17:50:00)
}

// 캐시 유지 기간 (밀리초 단위)
export const CACHE_DURATION = {
    FOOD_SEARCH: 24 * 60 * 60 * 1000,           // 음식 검색: 1일
    CAMERA_ANALYSIS: 7 * 24 * 60 * 60 * 1000,   // 카메라 분석: 7일
    LIFESTYLE: 7 * 24 * 60 * 60 * 1000,         // 생활습관: 7일
    CHAT: 0,                                     // 채팅: 캐시 안 함
};

export class CacheService {
    // 캐시 저장소의 접두어 (다른 데이터와 구분하기 위해)
    private static PREFIX = 'cache_';

    /**
     * 💾 메모장에 적기 (저장)
     * 
     * @param key - 메모의 제목 (예: "search_목양_사과")
     * @param data - 메모 내용 (예: 음식 분석 결과)
     * @param duration - 메모 유지 기간 (예: 1일)
     * 
     * 예시:
     * await CacheService.set('search_목양_사과', { result: '좋음' }, CACHE_DURATION.FOOD_SEARCH);
     */
    static async set(key: string, data: any, duration: number): Promise<void> {
        try {
            const now = Date.now(); // 현재 시간

            const cacheItem: CacheItem = {
                data: data,
                timestamp: now,
                expiresAt: now + duration, // 현재 시간 + 유지 기간 = 만료 시간
            };

            const cacheKey = this.PREFIX + key; // 'cache_search_목양_사과'
            await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheItem));

            console.log(`✅ [캐시 저장] ${key} (유효기간: ${duration / 1000 / 60 / 60}시간)`);
        } catch (error) {
            console.error('❌ [캐시 저장 실패]', error);
        }
    }

    /**
     * 📖 메모장 확인하기 (불러오기)
     * 
     * @param key - 찾을 메모의 제목
     * @returns 메모 내용 (없거나 만료되면 null)
     * 
     * 예시:
     * const cached = await CacheService.get('search_목양_사과');
     * if (cached) {
     *   // 메모장에 있음! 바로 사용
     * } else {
     *   // 메모장에 없음, AI한테 물어봐야 함
     * }
     */
    static async get(key: string): Promise<any | null> {
        try {
            const cacheKey = this.PREFIX + key;
            const cachedData = await AsyncStorage.getItem(cacheKey);

            if (!cachedData) {
                console.log(`📭 [캐시 없음] ${key}`);
                return null; // 메모가 없음
            }

            const cacheItem: CacheItem = JSON.parse(cachedData);
            const now = Date.now();

            // 만료 확인
            if (now > cacheItem.expiresAt) {
                console.log(`⏰ [캐시 만료됨] ${key}`);
                await this.remove(key); // 오래된 메모 지우기
                return null;
            }

            console.log(`✅ [캐시 사용] ${key} (저장된 지 ${Math.floor((now - cacheItem.timestamp) / 1000 / 60)}분)`);
            return cacheItem.data; // 메모 내용 반환
        } catch (error) {
            console.error('❌ [캐시 불러오기 실패]', error);
            return null;
        }
    }

    /**
     * 🗑️ 메모 한 장 지우기
     * 
     * @param key - 지울 메모의 제목
     */
    static async remove(key: string): Promise<void> {
        try {
            const cacheKey = this.PREFIX + key;
            await AsyncStorage.removeItem(cacheKey);
            console.log(`🗑️ [캐시 삭제] ${key}`);
        } catch (error) {
            console.error('❌ [캐시 삭제 실패]', error);
        }
    }

    /**
     * 🧹 오래된 메모 모두 지우기 (청소)
     * 
     * 설명:
     * - 만료된 메모들을 찾아서 모두 지웁니다
     * - 앱 시작할 때 한 번씩 실행하면 좋아요
     */
    static async cleanupExpired(): Promise<void> {
        try {
            const allKeys = await AsyncStorage.getAllKeys();
            const cacheKeys = allKeys.filter(key => key.startsWith(this.PREFIX));

            let cleanedCount = 0;
            const now = Date.now();

            for (const cacheKey of cacheKeys) {
                const cachedData = await AsyncStorage.getItem(cacheKey);
                if (cachedData) {
                    const cacheItem: CacheItem = JSON.parse(cachedData);

                    // 만료되었는지 확인
                    if (now > cacheItem.expiresAt) {
                        await AsyncStorage.removeItem(cacheKey);
                        cleanedCount++;
                    }
                }
            }

            if (cleanedCount > 0) {
                console.log(`🧹 [만료된 캐시 정리] ${cleanedCount}개 삭제됨`);
            }
        } catch (error) {
            console.error('❌ [캐시 정리 실패]', error);
        }
    }

    /**
     * 🗑️ 모든 메모 지우기
     * 
     * 사용 예:
     * - 체질을 바꿨을 때
     * - 설정에서 "캐시 비우기" 버튼 눌렀을 때
     */
    static async clearAll(): Promise<void> {
        try {
            const allKeys = await AsyncStorage.getAllKeys();
            const cacheKeys = allKeys.filter(key => key.startsWith(this.PREFIX));

            await AsyncStorage.multiRemove(cacheKeys);
            console.log(`🗑️ [모든 캐시 삭제] ${cacheKeys.length}개`);
        } catch (error) {
            console.error('❌ [캐시 전체 삭제 실패]', error);
        }
    }

    /**
     * 📊 캐시 상태 확인하기
     * 
     * @returns 캐시 개수와 총 크기 정보
     * 
     * 사용 예: 설정 화면에서 "캐시 현황" 표시
     */
    static async getStats(): Promise<{ count: number; totalSize: number }> {
        try {
            const allKeys = await AsyncStorage.getAllKeys();
            const cacheKeys = allKeys.filter(key => key.startsWith(this.PREFIX));

            let totalSize = 0;
            for (const key of cacheKeys) {
                const data = await AsyncStorage.getItem(key);
                if (data) {
                    totalSize += data.length;
                }
            }

            return {
                count: cacheKeys.length,
                totalSize: totalSize,
            };
        } catch (error) {
            console.error('❌ [캐시 통계 실패]', error);
            return { count: 0, totalSize: 0 };
        }
    }
}
