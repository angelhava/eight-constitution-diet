/**
 * 음식 이미지검색을 위한 유틸리티 서비스
 */
export const ImageService = {
    /**
     * 음식 이름을 기반으로 적절한 이미지 URL을 반환하거나 placeholder를 생성합니다.
     * Unsplash Source (Featured)를 활용합니다.
     */
    getFoodImage: (foodName: string) => {
        // 공백 제거 및 인코딩
        const encodedName = encodeURIComponent(foodName);
        // 고화질 음식 이미지 검색 쿼리 사용 (Unsplash)
        return `https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=500&food=${encodedName}`;

        // 더 정밀한 검색이 필요할 경우 아래 서비스들도 고려 가능
        // return `https://loremflickr.com/500/500/food,${encodedName}`;
    }
};
