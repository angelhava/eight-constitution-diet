import { GoogleGenerativeAI } from "@google/generative-ai";
import { DIET_DATA, CONSTITUTIONS } from "../data";

// WARNING: In a production app, never store API keys on the client side.
// This is for demonstration/personal use only.
const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || "";
console.log("[GeminiService] API Key check:", API_KEY ? `Starts with ${API_KEY.substring(0, 4)}...` : "Empty (Check .env)");

const genAI = new GoogleGenerativeAI(API_KEY);

/**
 * Models supporting Vision (multimodal)
 */
const VISION_MODELS = [
    "gemini-flash-latest", // ✅ 작동 확인됨 - 가장 안정적인 비전/텍스트 모델
    "gemini-1.5-flash",    // 기존 모델
    "gemini-pro-vision",   // 레거시
    "gemini-2.0-flash"     // ⚠️ 할당량 문제로 맨 마지막 순위로 이동
];

const TEXT_MODELS = [
    "gemini-flash-latest", // ✅ 작동 확인됨
    "gemini-pro",
    "gemini-1.5-flash",
    "gemini-2.0-flash"     // ⚠️ 할당량 문제로 맨 마지막
];

// Current working model and version - Start with v1beta for latest models
let currentWorkingModel = VISION_MODELS[0];
let currentApiVersion: 'v1' | 'v1beta' = 'v1beta';

/**
 * Gets the generative model instance.
 */
const getModel = (modelName = currentWorkingModel, apiVersion = currentApiVersion) => {
    return genAI.getGenerativeModel({ model: modelName }, { apiVersion });
};

console.log(`[GeminiService] Initialized. Vision Models: ${VISION_MODELS.length}, Text Models: ${TEXT_MODELS.length}. Default: ${currentWorkingModel} (${currentApiVersion})`);

// Smart Fallback Data (8-Constitution Theory)
const FALLBACK_LIFESTYLE: Record<string, { exercise: string; bath: string; supplements: string }> = {
    'mokyang': {
        exercise: '땀을 많이 흘리는 운동이 좋습니다 (등산, 달리기).',
        bath: '온수욕이 좋으며, 사우나로 땀을 빼는 것이 유익합니다.',
        supplements: '비타민 A, D가 풍부한 간유구 등이 좋습니다.'
    },
    'mokeum': { // Corrected from mokum
        exercise: '땀을 흘리는 운동이 건강에 도움이 됩니다.',
        bath: '따뜻한 목욕이 순환을 돕습니다.',
        supplements: '비타민 A, B가 유익합니다.'
    },
    'toyang': {
        exercise: '땀을 너무 많이 흘리지 않는 수영, 요가 등이 좋습니다.',
        bath: '냉수마찰이나 하반신욕(반신욕)이 좋습니다.',
        supplements: '비타민 E가 도움이 됩니다.'
    },
    'toeum': {
        exercise: '가벼운 산책이나 스트레칭이 좋습니다.',
        bath: '미지근한 물로 샤워하는 것이 무난합니다.',
        supplements: '푸른 잎 채소에서 비타민을 섭취하세요.'
    },
    'geumyang': {
        exercise: '땀을 내지 않는 수영이나 가벼운 산책이 최고입니다.',
        bath: '냉수욕이 건강에 매우 유익합니다.',
        supplements: '비타민 C가 필요하지만, 약물 의존은 피하세요.'
    },
    'geumeum': { // Corrected from geumum
        exercise: '격렬한 운동보다는 수영, 걷기가 좋습니다.',
        bath: '냉수욕을 생활화하는 것이 좋습니다.',
        supplements: '푸른 채소를 통한 비타민 C 섭취가 좋습니다.'
    },
    'suyang': {
        exercise: '땀을 너무 많이 흘리면 기력이 빠집니다. 가벼운 운동이 좋습니다.',
        bath: '냉수욕이 좋으며, 땀을 내는 사우나는 피하세요.',
        supplements: '비타민 B군이 유익합니다.'
    },
    'sueum': {
        exercise: '땀을 적게 흘리는 정적인 운동이 좋습니다.',
        bath: '따뜻한 물보다는 시원한 목욕이 좋습니다.',
        supplements: '비타민 B, E가 도움이 됩니다.'
    }
};

// Helper to extract JSON from markdown or text
const extractJSON = (text: string) => {
    try {
        // Clean up markdown markers and common problematic prefixes
        const cleanedText = text.replace(/```json/g, "").replace(/```/g, "").trim();

        const firstOpen = cleanedText.indexOf('{');
        const lastClose = cleanedText.lastIndexOf('}');

        if (firstOpen !== -1 && lastClose !== -1) {
            const jsonStr = cleanedText.substring(firstOpen, lastClose + 1);
            return JSON.parse(jsonStr);
        }

        return JSON.parse(cleanedText);
    } catch (e) {
        console.error("🔴 JSON Parse Error:", e);
        console.group("AI Raw Text (Failed to Parse)");
        console.log(text);
        console.groupEnd();
        throw new Error("AI 응답을 해석하는 데 실패했습니다. (JSON 파싱 오류)");
    }
};

/**
 * Helper for exponential backoff retry on 429 error
 */
const callWithRetry = async (fn: (modelInstance: any) => Promise<any>, mode: 'vision' | 'text' = 'text', maxRetries = 4, initialDelay = 2000) => {
    let lastError: any;

    const modelsToTry = mode === 'vision' ? VISION_MODELS : TEXT_MODELS;
    let modelIdx = 0;
    let versionIdx = 0; // 0: v1beta, 1: v1
    const versions: ('v1beta' | 'v1')[] = ['v1beta', 'v1'];

    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            currentWorkingModel = modelsToTry[modelIdx];
            currentApiVersion = versions[versionIdx];

            console.log(`[GeminiService] Attempt ${attempt + 1}: ${currentWorkingModel} (${currentApiVersion})`);
            const currentModelInstance = getModel();
            return await fn(currentModelInstance);
        } catch (error: any) {
            lastError = error;
            const errorMsg = error.message || "";
            const status = error.status;

            console.warn(`[GeminiService] AI Error (${currentWorkingModel}):`, errorMsg);

            // 1. Quota Check
            if (errorMsg.includes("Quota") || errorMsg.includes("quota")) {
                throw new Error("💡 AI 사용 할당량이 소진되었습니다. 잠시 후 다시 시도해 주세요.");
            }

            // 2. Handle Found/Not Supported (Next Version or Next Model)
            const isNotFound = status === 404 || status === 403 ||
                errorMsg.includes("404") || errorMsg.includes("403") ||
                errorMsg.includes("not found") || errorMsg.includes("not supported");

            if (isNotFound) {
                if (versionIdx === 0) {
                    versionIdx = 1; // Try v1 for the same model
                } else {
                    versionIdx = 0; // Reset to v1beta for next model
                    modelIdx++;
                    if (modelIdx >= modelsToTry.length) {
                        break; // No more models to try
                    }
                }
                continue;
            }

            // 3. Handle Rate Limit (429)
            const isRateLimit = status === 429 || errorMsg.includes("429") || errorMsg.includes("exhausted") || errorMsg.includes("limit");
            if (isRateLimit && attempt < maxRetries - 1) {
                const delay = initialDelay * Math.pow(2, attempt);
                console.log(`⚠️ AI 할당량(RPM) 초과. ${delay}ms 후 재시도합니다... (시도 ${attempt + 1}/${maxRetries})`);
                await new Promise(resolve => setTimeout(resolve, delay));
                continue;
            }

            if (isRateLimit) {
                throw new Error("💡 [알림] 현재 AI 요청이 너무 많아 무료 서버가 잠시 중단되었습니다. 약 1~2분 정도 대기하신 후 다시 시도해 주세요.");
            }

            console.error(`🔴 AI API Error (${mode}):`, {
                status: status,
                message: errorMsg,
                model: currentWorkingModel,
                version: currentApiVersion,
                details: error.response?.data
            });

            throw error;
        }
    }
    throw lastError;
};

export const GeminiService = {

    /**
 * Analyzes an image with different modes: individual food, menu board, table setting, or ingredients label.
 * @param base64Image Base64 encoded image string
 * @param constitutionKey User's constitution key
 * @param mode 'individual' | 'menu' | 'table' | 'ingredients'
 */
    async analyzeImage(base64Image: string, constitutionKey: string, mode: 'individual' | 'menu' | 'table' | 'ingredients' = 'individual') {
        try {
            console.log(`[GeminiService] Starting analysis. Mode: ${mode}, Constitution: ${constitutionKey}`);

            const myInfo = CONSTITUTIONS.find((c) => c.key === constitutionKey);
            const myDiet = DIET_DATA[constitutionKey];
            const constitutionName = myInfo ? myInfo.name : "사용자";

            const dietContext = `
            "${constitutionName}" (${constitutionKey}) 체질 정보:
            - 유익한 음식: ${myDiet?.beneficial?.join(', ')}
            - 해로운 음식: ${myDiet?.harmful?.join(', ')}
            `;

            let modeInstructions = "";
            if (mode === 'menu') {
                modeInstructions = `
            이 사진은 식당의 메뉴판입니다.
            1. 메뉴판의 모든 음식을 파악하고, 위 제공된 체질 정보를 기준으로 유익(beneficial)/해로움(harmful)/보통(moderate)을 분석하세요.
            `;
            } else if (mode === 'table') {
                modeInstructions = `
            이 사진은 상차림입니다.
            1. 상 위의 각 음식을 식별하고, 위 체질 정보를 기준으로 유익(beneficial)/해로움(harmful)/보통(moderate)을 분석하세요.
            `;
            } else if (mode === 'ingredients') {
                modeInstructions = `
            이 사진은 식품 포장지의 성분표(원재료명)입니다.
            1. 성분표에 표시된 모든 원재료를 정확하게 읽어서 추출하세요.
            2. 각 원재료가 위 체질 정보를 기준으로 유익(beneficial)/해로움(harmful)/보통(moderate)인지 분석하세요.
            3. 특히 해로운 재료가 포함되어 있다면 명확히 경고하세요.
            4. 주요 재료와 첨가물을 구분하여 분석하세요.
            `;
            } else {
                modeInstructions = `
            이 사진은 음식입니다. 
            1. 음식을 식별하고 위 체질 정보를 기준으로 유익(beneficial)/해로움(harmful)/보통(moderate)을 분석하세요.
            `;
            }

            const prompt = `
        당신은 8체질 의학 전문가입니다. 다음 사진을 분석하여 사용자의 체질에 맞는 음식인지 판단해주세요.
        
        [지침]
        1. 사진에 찍힌 음식이 무엇인지 파악하세요.
        2. 해당 음식이 아래 체질 정보(${constitutionKey})에 유익한지, 해로운지, 아니면 보통인지 판별하세요.
        3. 반드시 한국어로 답변하세요.

        ${dietContext}

        ${modeInstructions}
        
        [최종 확인: 모든 답변은 반드시 한국어로 작성하세요.]
        
        결과는 반드시 아래 JSON 형식으로만 답하세요:
        {
          "mode": "${mode}",
          "analysis": [
            {
              "name": "음식/메뉴 이름",
              "suitability": "beneficial" | "harmful" | "moderate",
              "reasoning": "판별 이유 (체질상의 장단점 언급)"
            }
          ],
          "overallTip": "이 전체 상황에 대한 체질 건강 조언"
        }
      `;

            const imagePart = {
                inlineData: {
                    data: base64Image,
                    mimeType: "image/jpeg",
                },
            };

            console.log("[GeminiService] Calling Gemini Vision API (with retry/model switch)...");
            console.log(`[GeminiService] Image Data Length: ${base64Image.length} characters`);

            const result = await callWithRetry((m) => m.generateContent([prompt, imagePart]), 'vision');
            const response = await result.response;
            const text = response.text();
            console.log("[GeminiService] AI Response Received");

            return extractJSON(text);

        } catch (error: any) {
            console.error("🔴 Gemini Vision Error Full Detail:", {
                message: error.message,
                status: error.status,
                stack: error.stack,
                model: currentWorkingModel,
                version: currentApiVersion
            });

            // Handle specific location error if detected in message or status
            if (error.message?.includes("location is not supported")) {
                throw new Error("죄송합니다. 현재 계정의 지역 또는 설정에서 Gemini Vision 기능이 제한되어 있습니다. 나중에 다시 시도해 주세요.");
            }

            throw new Error(`AI 분석 중 오류가 발생했습니다: ${error.message || '네트워크 상태를 확인해주세요.'}`);
        }
    },

    /**
     * @deprecated Use analyzeImage instead
     */
    async analyzeFoodImage(base64Image: string, constitutionKey: string) {
        return this.analyzeImage(base64Image, constitutionKey, 'individual');
    },

    /**
     * Chat with an 8-Constitution Expert.
     * @param message User's message
     * @param constitutionKey User's constitution key
     */
    async chatWithExpert(message: string, constitutionKey: string | null) {
        try {
            let constitutionContext = "";
            if (constitutionKey) {
                const myInfo = CONSTITUTIONS.find((c) => c.key === constitutionKey);
                const diet = DIET_DATA[constitutionKey];
                constitutionContext = `
              User's Constitution: ${myInfo?.name} (${constitutionKey}).
              Beneficial Foods for this constitution: ${diet?.beneficial?.join(', ') || 'Loading...'}.
              Harmful Foods for this constitution: ${diet?.harmful?.join(', ') || 'Loading...'}.
            `;
            }

            const systemPrompt = `
          [필수 지침: 모든 답변은 반드시 한국어로만 작성하세요.]
          You are an expert in 8-Constitution Medicine (8체질 의학).
          Your role is to advise the user on their diet and health based on their constitution.
          
          Context:
          ${constitutionContext}
          
          Instructions:
          1. Answer in Korean.
          2. Be polite, professional, yet friendly (like a personal health coach).
          3. If the user asks about a specific food, refer to the provided beneficial/harmful list first.
          4. If the food is not in the list, use your general knowledge of 8-Constitution Medicine to judge.
          5. Keep answers concise (max 3-4 sentences) unless asked for details.
        `;

            // Note: gemini-1.5-flash allows system instructions in the generateContent call for single turns,
            // or we can just prepend it to the prompt for simplicity in this stateless example.
            const fullPrompt = `${systemPrompt}\n\nUser Question: ${message}`;

            const result = await callWithRetry((m) => m.generateContent(fullPrompt), 'text');
            return result.response.text();

        } catch (error: any) {
            console.error("🔴 Gemini Chat Error:", {
                message: error.message,
                status: error.status,
                details: error.response?.data
            });
            return "죄송합니다. AI 연결 상태가 좋지 않아 답변을 드릴 수 없습니다.";
        }
    },

    /**
     * Gets a daily food recommendation based on constitution and time of day.
     * @param constitutionKey User's constitution key
     */
    async getDailyRecommendation(constitutionKey: string) {
        try {
            const myInfo = CONSTITUTIONS.find((c) => c.key === constitutionKey);
            const diet = DIET_DATA[constitutionKey];
            const currentHour = new Date().getHours();
            let mealTime = "Lunch";
            if (currentHour < 11) mealTime = "Breakfast";
            else if (currentHour > 15) mealTime = "Dinner";

            const prompt = `
                당신은 8체질 의학 전문가입니다. "${myInfo?.name}" (${constitutionKey}) 체질을 위한 ${mealTime} 메뉴 하나를 추천해주세요.
                
                [참고 데이터]
                유익한 재료: ${diet?.beneficial?.slice(0, 10).join(', ')}...
                해로운 재료: ${diet?.harmful?.slice(0, 10).join(', ')}...

                [지침]
                1. 반드시 위 유익한 재료를 주재료로 사용한 구체적인 요리 명칭을 추천하세요. (예: "굴국밥", "소고기 무국")
                2. 왜 이 요리가 해당 체질과 현재 시간대에 적합한지 1문장으로 친절하게 설명하세요.
                3. 의학적 금기사항이 아닌 일반적인 식단 가이드임을 전제로 하세요.
                [필수 지침: 모든 답변은 반드시 한국어로만 작성하세요. 결과는 오직 JSON 형식으로만 출력하세요.]
                {
                    "foodName": "요리 이름",
                    "reason": "설명"
                }
            `;

            const result = await callWithRetry((m) => m.generateContent(prompt), 'text');
            const response = await result.response;
            const text = response.text();
            console.log("[GeminiService] AI Raw Response:", text);

            return extractJSON(text);
        } catch (error) {
            console.error("Gemini Recommendation Error:", error);
            // Fallback
            return {
                foodName: "오늘의 추천 메뉴",
                reason: "일시적인 AI 연결 오류입니다. 잠시 후 다시 시도해주세요."
            };
        }
    },

    /**
     * Gets lifestyle tips (Exercise, Bath, Supplements, Temperament, Diseases, Habits) for a constitution.
     * @param constitutionKey User's constitution key
     */
    async getLifestyleTips(constitutionKey: string) {
        try {
            const myInfo = CONSTITUTIONS.find((c) => c.key === constitutionKey);
            const myDiet = DIET_DATA[constitutionKey];
            const constitutionName = myInfo ? myInfo.name : "사용자";

            const prompt = `
                당신은 8체질 의학 권위자입니다. "${constitutionName}" (${constitutionKey}) 체질의 환자에게 매우 구체적이고 실질적으로 도움이 되는 생활 지침을 전달해야 합니다.
                
                [${constitutionName} 체질 특징 참고]
                - 이 체질의 생리적 특징과 장부 대소 강약을 고려하세요.
                - 음식 궁합: ${myDiet?.beneficial?.slice(0, 5).join(', ')} 등이 유익함.

                다음 6가지 항목에 대해 각각 2~3문장으로 아주 정성스럽고 전문적으로 설명하세요:
                1. temperament: 이 체질이 가진 고유한 심리적 경향과 사회적 성격 (장점과 주의점 포함)
                2. diseases: 이 체질이 생리적으로 가장 약한 장기와 그로 인해 발생하기 쉬운 질환이나 증상
                3. lifestyle: 건강 유지를 위해 평소 생활에서 반드시 실천해야 할 핵심 습관 (수면, 스트레스 관리 등)
                4. exercise: 체질에 가장 적합한 운동 종류와 권장 강도 (땀을 내야 하는지, 정적으로 해야 하는지 명시)
                5. bath: 건강을 돕는 목욕법 (냉욕이 좋은지 온욕이 좋은지, 권장 시간 등)
                6. supplements: 이 체질에게 특히 유익한 영양소와 오히려 해가 될 수 있어 주의해야 할 비타민

                반드시 아래 JSON 형식으로만 응답하세요. 텍스트에 "내용이 존재합니다" 같은 모호한 표현은 절대 사용하지 말고 구체적인 정보를 제공하세요:
                {
                    "temperament": "상세 내용",
                    "diseases": "상세 내용",
                    "lifestyle": "상세 내용",
                    "exercise": "상세 내용",
                    "bath": "상세 내용",
                    "supplements": "상세 내용"
                }
            `;

            console.log(`[GeminiService] Fetching lifestyle guide for ${constitutionKey} (with retry/model switch)...`);
            const result = await callWithRetry((m) => m.generateContent(prompt), 'text');
            const response = await result.response;
            const text = response.text();

            return extractJSON(text);
        } catch (error: any) {
            console.error("🔴 Gemini Lifestyle Tips Error (Switching to Detailed Fallback):", error);

            const fallbackMap: Record<string, any> = {
                mokyang: {
                    temperament: "낙천적이고 관대한 성품을 가졌지만 때로는 고집이 세고 행동이 느릴 수 있습니다. 인내심이 좋아 사업가나 지도자적 자질이 풍부합니다.",
                    diseases: "간이 강하고 폐가 약해 호흡기 질환이나 알레르기 비염을 주의해야 하며, 과체중으로 인한 성인병 위험이 높습니다.",
                    lifestyle: "말을 너무 많이 하면 기운이 빠지므로 과묵함을 유지하는 것이 좋고, 일찍 취침하는 것이 건강에 매우 유익합니다.",
                    exercise: "무조건 땀을 흠뻑 흘리는 강도 높은 유산소 운동이 필수적입니다. 등산, 마라톤, 축구 등이 매우 좋습니다.",
                    bath: "매일 따뜻한 물에서 사우나나 반신욕을 하여 땀을 충분히 내는 것이 최고의 보약입니다.",
                    supplements: "비타민 A, D가 풍부한 간유구 등이 좋으며, 스쿠알렌이나 포도당 주사는 피하는 것이 좋습니다."
                },
                mokeum: {
                    temperament: "감수성이 예민하고 섬세하여 예술가적 기질이 많지만, 대장이 예민해 마음이 불편하면 바로 신호가 오는 편입니다.",
                    diseases: "대장이 짧고 허약하여 만성 설사나 복통이 잦을 수 있으며, 우울증이나 수면 장애를 주의해야 합니다.",
                    lifestyle: "항상 배를 따뜻하게 유지하고 살이 찌지 않도록 소식하는 습관이 중요합니다. 차가운 음료는 금물입니다.",
                    exercise: "격렬한 운동보다는 수영이나 걷기 등 하체를 단단하게 할 수 있는 규칙적인 운동이 적합합니다.",
                    bath: "반신욕을 통해 하반신을 따뜻하게 하고 땀을 적당히 내는 것이 건강 유지에 필수적입니다.",
                    supplements: "비타민 B군과 유산균 섭취가 매우 중요하며, 인삼이나 대추차 같은 따뜻한 차가 잘 맞습니다."
                },
                toyang: {
                    temperament: "성격이 매우 급하고 직선적이며 활동적입니다. 정의감이 강하고 뒤끝이 없지만 참을성이 부족하기 쉽습니다.",
                    diseases: "췌장열이 많아 당뇨 위험이 있으며 신장이 약해 허리 통증이나 생식기 관련 질환에 유의해야 합니다.",
                    lifestyle: "화가 나면 바로 열이 위로 오르므로 항상 마음을 차분히 가라앉히는 명상이 필수적입니다.",
                    exercise: "심폐 기능을 강화하는 달리기나 수영이 좋으며, 하체가 약해지기 쉬우니 스쿼트 등 하체 운동을 보완하세요.",
                    bath: "냉욕이나 미지근한 물로 가볍게 샤워하는 것이 좋으며, 뜨거운 물에서 오래 땀을 내는 것은 피해야 합니다.",
                    supplements: "비타민 E와 알로에가 매우 유익하며, 인삼이나 붉은꿀 같은 열성 식품은 독이 될 수 있습니다."
                },
                toeum: {
                    temperament: "침착하고 내성적이지만 은근한 경쟁심이 있습니다. 묵묵히 자기 일을 해내는 스타일이지만 속마음을 잘 드러내지 않습니다.",
                    diseases: "위장은 강하지만 항생제 부작용에 매우 민감하여 페니실린 쇼크 등을 각별히 주의해야 하는 체질입니다.",
                    lifestyle: "규칙적인 식사가 무엇보다 중요하며, 가공식품보다는 자연식 위주의 소박한 식단이 건강을 지켜줍니다.",
                    exercise: "지나친 근력 운동보다는 조깅이나 걷기 등 전신을 사용하는 가벼운 유산소 운동이 적합합니다.",
                    bath: "미지근한 물에서 짧게 목욕하는 것이 좋으며 냉수마찰도 체질 개선에 도움이 됩니다.",
                    supplements: "비타민 C가 매우 중요하며 시원한 성질의 야채즙 등이 영양 공급에 효과적입니다."
                },
                geumyang: {
                    temperament: "독창적이고 창의적이지만 자존심이 매우 강합니다. 육식을 하면 성격이 사나워지고 쉽게 화를 낼 수 있으니 주의해야 합니다.",
                    diseases: "폐가 강해 노래를 잘하거나 목소리가 좋지만, 간이 매우 약해 약물이나 술에 의한 간 손상이 매우 빠릅니다.",
                    lifestyle: "모든 종류의 육식을 끊고 채식과 해산물 위주로 생활해야만 아토피나 만성 피로에서 벗어날 수 있습니다.",
                    exercise: "땀을 일부러 내는 운동은 좋지 않습니다. 요가나 단전호흡처럼 숨을 고르는 정적인 운동이 최고입니다.",
                    bath: "차가운 물로 샤워하거나 냉욕을 하는 것이 열을 내리고 건강을 유지하는 비결입니다.",
                    supplements: "비타민 C가 생명줄과 같습니다. 가루 비타민C를 수시로 섭취하는 것이 건강에 매우 유익합니다."
                },
                geumeum: {
                    temperament: "뛰어난 직관력과 추진력을 가졌으며 지기 싫어하는 승부욕이 강합니다. 화를 잘 다스려야 만성병이 생기지 않습니다.",
                    diseases: "대장이 너무 길고 강해 하복부 가스 정체가 잦으며, 파킨슨병이나 난치성 피부 질환에 매우 취약한 편입니다.",
                    lifestyle: "육식을 하면 대장에 유독가스가 발생해 전신 건강을 해칩니다. 푸른 잎 채소와 생선을 주식으로 하세요.",
                    exercise: "근육을 키우는 운동보다는 유연성을 기르는 스트레칭이나 걷기 여행 등이 정신 건강에도 좋습니다.",
                    bath: "냉욕이 가장 좋으며 땀을 흘리는 사우나는 기운을 급격히 떨어뜨리니 피해야 합니다.",
                    supplements: "비타민 C와 클로렐라가 잘 맞으며, 영지버섯이나 매실 등 푸른 성질의 보조제가 좋습니다."
                },
                suyang: {
                    temperament: "매우 꼼꼼하고 완벽주의적인 성향이 있으며 생각이 많습니다. 조용하고 내성적이지만 책임감이 아주 강합니다.",
                    diseases: "신장이 강해 정력이 좋지만 췌장이 약해 위염이나 소화 불량이 만성적으로 나타날 수 있습니다.",
                    lifestyle: "변비가 있어도 건강한 상태이니 걱정하지 마세요. 소식하고 천천히 씹어 먹는 습관이 운명을 바꿉니다.",
                    exercise: "지칠 때까지 하는 운동은 치명적입니다. 가벼운 수영이나 걷기, 맨손 체조 수준의 활동이 적당합니다.",
                    bath: "땀을 내는 목욕은 금물입니다. 가벼운 물 샤워 정도로 청결만 유지하고 몸을 따뜻하게 하세요.",
                    supplements: "비타민 B1과 홍삼이 매우 잘 맞습니다. 보리나 오이 같은 찬 성질의 음식은 피하세요."
                },
                sueum: {
                    temperament: "정직하고 결단력이 있지만 마음이 여려 상처를 입기 쉽습니다. 몸이 차가우면 성격도 예민해지기 쉬운 체질입니다.",
                    diseases: "위장이 매우 차갑고 위하수(위 처짐) 증상이 생기기 쉬우며 소화력이 모든 체질 중 가장 약합니다.",
                    lifestyle: "적게 먹고 따뜻하게 먹는 것이 절대 원칙입니다. 식사 후 바로 눕지 말고 30분 정도 걸어야 합니다.",
                    exercise: "체온을 높일 수 있는 요가나 필라테스, 실내 자전거 타기 등이 체력 관리에 효과적입니다.",
                    bath: "체온이 낮으므로 따뜻한 물에서 기분 좋을 정도로만 목욕하세요. 냉욕은 결코 금물입니다.",
                    supplements: "꿀, 홍삼, 인삼이 이 체질에게는 신비의 명약입니다. 찬 성질의 영양제는 멀리하세요."
                }
            };

            return fallbackMap[constitutionKey] || {
                temperament: "체질 고유의 성격적 특징이 존재합니다. 마음을 다스려 건강을 지키세요.",
                diseases: "약한 장기를 보하고 강한 장기를 억제하여 질병을 예방하는 것이 8체질 의학의 핵심입니다.",
                lifestyle: "자연적인 생활 리듬을 유지하고 규칙적인 식단을 실천하는 것이 무엇보다 중요합니다.",
                exercise: "나에게 맞는 적절한 운동은 활력을 불어넣어 줍니다.",
                bath: "편안한 목욕은 혈액 순환을 돕고 면역력을 높여줍니다.",
                supplements: "부족한 영양소는 보충하고 체질에 맞지 않는 영양제는 주의가 필요합니다."
            };
        }
    },

    /**
     * Searches for a specific food and checks suitability for the constitution.
     * @param foodName Name of the food
     * @param constitutionKey User's constitution key
     */
    async searchFood(foodName: string, constitutionKey: string) {
        try {
            const myInfo = CONSTITUTIONS.find((c) => c.key === constitutionKey);

            const prompt = `
                당신은 8체질 의학 전문가입니다. "${myInfo?.name}" (${constitutionKey}) 체질을 기준으로 "${foodName}"의 적합성을 분석해주세요.

                지침:
                1. 유익(beneficial), 해로움(harmful), 보통(moderate) 중 하나로 판별하세요.
                2. 해당 체질이 이 음식을 먹었을 때의 장단점을 전문적으로 1문장으로 설명하세요.
                3. 반드시 아래 JSON 형식으로만 답하세요:
                {
                    "name": "${foodName}",
                    "type": "beneficial" | "harmful" | "moderate",
                    "reason": "한글로 된 구체적이고 전문적인 판별 이유"
                }
            `;

            console.log(`[GeminiService] Searching food: ${foodName} for ${constitutionKey} (with retry/model switch)`);
            const result = await callWithRetry((m) => m.generateContent(prompt), 'text');
            const response = await result.response;
            const text = response.text();

            return extractJSON(text);
        } catch (error: any) {
            console.error("🔴 Gemini Food Search Error:", error);
            return {
                name: foodName,
                type: "moderate",
                reason: `AI 분석에 실패했습니다. (${error.message || '연결 오류'})`
            };
        }
    }
};
