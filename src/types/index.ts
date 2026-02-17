export type BenefitLevel = 'beneficial' | 'harmful' | 'moderate';

export interface FoodItem {
    id?: string;
    name: string;
    type: 'beneficial' | 'harmful' | 'moderate';
    reason?: string;
    image?: string;
}

export interface DietData {
    [constitutionKey: string]: {
        beneficial: string[];
        harmful: string[];
        moderate?: string[];
    };
}

export interface MealRecord {
    id: string;
    date: string;
    foods: {
        name: string;
        suitability: 'beneficial' | 'harmful' | 'moderate';
        reasoning: string;
    }[];
    overallTip: string;
    memo?: string;
    score: number;
    imageUrl?: string;
}

export type RootStackParamList = {
    Home: undefined;
    ConstitutionSelect: undefined;
    Search: undefined;
    Detail: { constitution: string };
    FoodDetail: {
        foodName: string;
        type: 'beneficial' | 'harmful' | 'moderate';
        reason?: string;
        constitution: string;
        imageUrl?: string;
    };
    Chat: undefined;
    Camera: undefined;
    History: undefined;
};
