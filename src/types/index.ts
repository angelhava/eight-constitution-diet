export type BenefitLevel = 'beneficial' | 'harmful' | 'moderate';

export interface FoodItem {
    id?: string;
    name: string;
    category?: string;
}

export interface DietData {
    [constitutionKey: string]: {
        beneficial: string[];
        harmful: string[];
        moderate?: string[];
    };
}

export type RootStackParamList = {
    Home: undefined;
    ConstitutionSelect: undefined;
    Search: undefined;
    Detail: { constitution: string };
    Chat: undefined;
    Camera: undefined;
};
