import dietDataRaw from './constitution_diet_data.json';
import { DietData } from '../types';

export const DIET_DATA: DietData = dietDataRaw;

export const CONSTITUTIONS = [
    {
        key: 'mokyang',
        name: '목양체질 (Hepatonia)',
        color: '#4CAF50',
        description: '간이 가장 강하고 폐가 가장 약한 체질입니다.',
        tip: '뿌리채소와 육류 섭취를 권장하며, 푸른 잎 채소는 적게 드시는 것이 건강에 좋습니다.'
    },
    {
        key: 'mokeum',
        name: '목음체질 (Cholecystonia)',
        color: '#8BC34A',
        description: '담낭(간)이 강하고 대장이 가장 약한 체질입니다.',
        tip: '육식과 뿌리채소가 유익하며, 바다 생선과 조개류는 피하는 것이 좋습니다.'
    },
    {
        key: 'toyang',
        name: '토양체질 (Pancreotonia)',
        color: '#FF9800',
        description: '췌장(위)이 강하고 신장이 가장 약한 체질입니다.',
        tip: '돼지고기와 수박, 찬 음식이 유익하며 매운 음식과 인삼은 피해야 합니다.'
    },
    {
        key: 'toeum',
        name: '토음체질 (Gastrotonia)',
        color: '#FFC107',
        description: '위장이 매우 강하고 방광(신장)이 약한 체질입니다.',
        tip: '비교적 드문 체질로 냉한 음식과 바다 생선이 유익하며 육류는 제한해야 합니다.'
    },
    {
        key: 'geumyang',
        name: '금양체질 (Pulmotonia)',
        color: '#2196F3',
        description: '폐가 가장 강하고 간이 가장 약한 체질입니다.',
        tip: '모든 육식은 해로우며, 푸른 잎 채소와 바다 생선, 포도당이 건강의 비결입니다.'
    },
    {
        key: 'geumeum',
        name: '금음체질 (Colonotonia)',
        color: '#03A9F4',
        description: '대장(폐)이 강하고 간이 가장 약한 체질입니다.',
        tip: '육식은 백해무익하며 바다 생선과 푸른 채소를 즐겨야 합니다. 화를 내는 것을 조심하세요.'
    },
    {
        key: 'suyang',
        name: '수양체질 (Renotonia)',
        color: '#9C27B0',
        description: '신장이 가장 강하고 췌장(위)이 가장 약한 체질입니다.',
        tip: '닭고기와 소고기, 따뜻한 음식이 좋으며 보리나 돼지고기 등 찬 음식은 해롭습니다.'
    },
    {
        key: 'sueum',
        name: '수음체질 (Vesicotonia)',
        color: '#673AB7',
        description: '방광(신장)이 강하고 위장이 가장 약한 체질입니다.',
        tip: '위장이 작고 차가우므로 항상 따뜻한 음식을 소량씩 자주 드시는 것이 좋습니다.'
    },
];
