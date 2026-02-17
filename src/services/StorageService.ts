/**
 * Storage Service
 * AsyncStorage 접근을 추상화하여 타입 안전성과 재사용성을 향상시킵니다.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { MealRecord } from '../types';

/**
 * Storage 키 상수 정의
 */
const STORAGE_KEYS = {
    USER_CONSTITUTION: 'user_constitution',
    MEAL_HISTORY: 'meal_history',
    APP_SETTINGS: 'app_settings',
} as const;

/**
 * StorageService 클래스
 * 모든 AsyncStorage 접근을 중앙에서 관리합니다.
 */
export class StorageService {
    /**
     * 사용자 체질 정보 조회
     * @returns 저장된 체질 정보 또는 null
     */
    static async getConstitution(): Promise<string | null> {
        try {
            return await AsyncStorage.getItem(STORAGE_KEYS.USER_CONSTITUTION);
        } catch (error) {
            console.error('Failed to get constitution:', error);
            return null;
        }
    }

    /**
     * 사용자 체질 정보 저장
     * @param value 체질 정보 (예: 'mokyang', 'moeum' 등)
     */
    static async setConstitution(value: string): Promise<void> {
        try {
            await AsyncStorage.setItem(STORAGE_KEYS.USER_CONSTITUTION, value);
        } catch (error) {
            console.error('Failed to set constitution:', error);
            throw new Error('체질 정보 저장에 실패했습니다');
        }
    }

    /**
     * 식사 기록 조회
     * @returns 저장된 식사 기록 배열
     */
    static async getMealHistory(): Promise<MealRecord[]> {
        try {
            const data = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_HISTORY);
            return data ? JSON.parse(data) : [];
        } catch (error) {
            console.error('Failed to get meal history:', error);
            return [];
        }
    }

    /**
     * 식사 기록 저장
     * @param records 저장할 식사 기록 배열
     */
    static async saveMealHistory(records: MealRecord[]): Promise<void> {
        try {
            await AsyncStorage.setItem(
                STORAGE_KEYS.MEAL_HISTORY,
                JSON.stringify(records)
            );
        } catch (error) {
            console.error('Failed to save meal history:', error);
            throw new Error('식사 기록 저장에 실패했습니다');
        }
    }

    /**
     * 특정 식사 기록 추가
     * @param record 추가할 식사 기록
     */
    static async addMealRecord(record: MealRecord): Promise<void> {
        try {
            const history = await this.getMealHistory();
            const updatedHistory = [record, ...history];
            await this.saveMealHistory(updatedHistory);
        } catch (error) {
            console.error('Failed to add meal record:', error);
            throw new Error('식사 기록 추가에 실패했습니다');
        }
    }

    /**
     * 특정 식사 기록 삭제
     * @param recordId 삭제할 기록의 ID
     */
    static async deleteMealRecord(recordId: string): Promise<void> {
        try {
            const history = await this.getMealHistory();
            const updatedHistory = history.filter(record => record.id !== recordId);
            await this.saveMealHistory(updatedHistory);
        } catch (error) {
            console.error('Failed to delete meal record:', error);
            throw new Error('식사 기록 삭제에 실패했습니다');
        }
    }

    /**
     * 모든 데이터 삭제
     * 주의: 이 작업은 되돌릴 수 없습니다!
     */
    static async clearAll(): Promise<void> {
        try {
            await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
        } catch (error) {
            console.error('Failed to clear all data:', error);
            throw new Error('데이터 삭제에 실패했습니다');
        }
    }

    /**
     * 앱 설정 조회
     * @returns 저장된 설정 객체
     */
    static async getAppSettings(): Promise<Record<string, any>> {
        try {
            const data = await AsyncStorage.getItem(STORAGE_KEYS.APP_SETTINGS);
            return data ? JSON.parse(data) : {};
        } catch (error) {
            console.error('Failed to get app settings:', error);
            return {};
        }
    }

    /**
     * 앱 설정 저장
     * @param settings 저장할 설정 객체
     */
    static async saveAppSettings(settings: Record<string, any>): Promise<void> {
        try {
            await AsyncStorage.setItem(
                STORAGE_KEYS.APP_SETTINGS,
                JSON.stringify(settings)
            );
        } catch (error) {
            console.error('Failed to save app settings:', error);
            throw new Error('설정 저장에 실패했습니다');
        }
    }
}
