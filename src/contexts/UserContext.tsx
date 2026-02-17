/**
 * User Context
 * 사용자 체질 정보를 전역적으로 관리하는 React Context
 */

import React, { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import { StorageService } from '../services/StorageService';

/**
 * Context에서 제공하는 값의 타입 정의
 */
interface UserContextType {
    /** 현재 선택된 체질 (null: 미선택) */
    constitution: string | null;

    /** 체질 정보 변경 함수 */
    setConstitution: (value: string) => Promise<void>;

    /** 초기 로딩 상태 */
    isLoading: boolean;

    /** 체질 정보 삭제 함수 */
    clearConstitution: () => Promise<void>;
}

/**
 * UserContext 생성
 */
const UserContext = createContext<UserContextType | undefined>(undefined);

/**
 * UserProvider Props
 */
interface UserProviderProps {
    children: ReactNode;
}

/**
 * UserProvider 컴포넌트
 * 앱 전체를 감싸서 모든 자식 컴포넌트에서 useUser() 훅을 사용할 수 있게 합니다.
 * 
 * @example
 * <UserProvider>
 *   <App />
 * </UserProvider>
 */
export function UserProvider({ children }: UserProviderProps) {
    const [constitution, setConstitutionState] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    /**
     * 앱 시작 시 저장된 체질 정보 로드
     */
    useEffect(() => {
        loadConstitution();
    }, []);

    /**
     * AsyncStorage에서 체질 정보 로드
     */
    const loadConstitution = async () => {
        try {
            const saved = await StorageService.getConstitution();
            if (saved) {
                setConstitutionState(saved);
            }
        } catch (error) {
            console.error('Failed to load constitution:', error);
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * 체질 정보 저장 및 상태 업데이트
     * @param value 새로운 체질 정보
     */
    const setConstitution = async (value: string) => {
        try {
            await StorageService.setConstitution(value);
            setConstitutionState(value);
        } catch (error) {
            console.error('Failed to save constitution:', error);
            throw error;
        }
    };

    /**
     * 체질 정보 삭제
     */
    const clearConstitution = async () => {
        try {
            await StorageService.setConstitution('');
            setConstitutionState(null);
        } catch (error) {
            console.error('Failed to clear constitution:', error);
            throw error;
        }
    };

    const value: UserContextType = {
        constitution,
        setConstitution,
        isLoading,
        clearConstitution,
    };

    return (
        <UserContext.Provider value={value}>
            {children}
        </UserContext.Provider>
    );
}

/**
 * useUser 커스텀 훅
 * UserContext의 값에 접근하기 위한 훅
 * 
 * @throws UserProvider 밖에서 사용하면 에러 발생
 * 
 * @example
 * function MyComponent() {
 *   const { constitution, setConstitution, isLoading } = useUser();
 *   
 *   if (isLoading) return <Loading />;
 *   if (!constitution) return <SelectConstitution />;
 *   
 *   return <div>현재 체질: {constitution}</div>;
 * }
 */
export function useUser(): UserContextType {
    const context = useContext(UserContext);

    if (context === undefined) {
        throw new Error('useUser must be used within a UserProvider');
    }

    return context;
}
