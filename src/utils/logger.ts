/**
 * 로깅 유틸리티
 * 프로덕션 환경에서는 console.log를 비활성화하고 개발 환경에서만 활성화합니다.
 */

const isDevelopment = __DEV__;

export const logger = {
    log: (...args: any[]) => {
        if (isDevelopment) {
            console.log(...args);
        }
    },

    warn: (...args: any[]) => {
        if (isDevelopment) {
            console.warn(...args);
        }
    },

    error: (...args: any[]) => {
        // 에러는 프로덕션에서도 기록 (모니터링 목적)
        console.error(...args);
    },

    group: (...args: any[]) => {
        if (isDevelopment) {
            console.group(...args);
        }
    },

    groupEnd: () => {
        if (isDevelopment) {
            console.groupEnd();
        }
    }
};
