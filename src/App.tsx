/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import { Loader2, FileText, Sparkles, Copy } from 'lucide-react';
import { motion } from 'motion/react';

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [originalScript, setOriginalScript] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<{
    analysis: string;
    structure: string[];
    suggestedTopics: string[];
  } | null>(null);
  
  const [selectedTopic, setSelectedTopic] = useState('');
  const [customTopic, setCustomTopic] = useState('');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedScript, setGeneratedScript] = useState('');

  const handleAnalyze = async () => {
    if (!originalScript.trim()) return;
    
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setGeneratedScript('');
    setSelectedTopic('');
    setCustomTopic('');
    
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: `다음 대본을 분석해주세요:\n\n${originalScript}`,
        config: {
          systemInstruction: "당신은 전문 방송 작가이자 콘텐츠 분석가입니다. 사용자가 제공한 대본의 구조(오프닝, 전개, 절정, 클로징 등)와 톤앤매너를 분석하고, 이 구조를 재활용하여 만들 수 있는 매력적인 새로운 주제 4가지를 제안해주세요. 언어는 한국어로 작성해주세요.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              analysis: { type: Type.STRING, description: "대본의 전반적인 분위기, 화법, 특징 분석" },
              structure: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "대본의 단계별 구조 (예: 1. 훅(Hook) - 시청자 이목 끌기, 2. 본론...)"
              },
              suggestedTopics: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "이 구조에 어울리는 새로운 주제 4가지 추천"
              }
            },
            required: ["analysis", "structure", "suggestedTopics"]
          }
        }
      });
      
      if (response.text) {
        const result = JSON.parse(response.text);
        setAnalysisResult(result);
      }
    } catch (error) {
      console.error("Analysis failed:", error);
      alert("대본 분석 중 오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerate = async () => {
    const topicToUse = customTopic.trim() || selectedTopic;
    if (!topicToUse || !analysisResult) return;
    
    setIsGenerating(true);
    setGeneratedScript('');
    
    try {
      const prompt = `
원본 대본:
${originalScript}

원본 대본 구조:
${analysisResult.structure.join('\n')}

새로운 주제: ${topicToUse}

위의 '새로운 주제'를 가지고 '원본 대본'의 구조, 화법, 톤앤매너, 길이감을 완벽하게 모방하여 새로운 대본을 작성해주세요.
단락을 잘 나누고, 읽기 편하게 작성해주세요.
마크다운 기호(**, # 등) 없이 순수 텍스트로만 작성해주세요.
`;

      const response = await ai.models.generateContentStream({
        model: 'gemini-3.1-pro-preview',
        contents: prompt,
        config: {
          systemInstruction: "당신은 원본 대본의 스타일과 구조를 완벽하게 복제하여 새로운 주제의 대본을 작성하는 전문 작가입니다. 한국어로 작성하세요."
        }
      });
      
      let fullText = '';
      for await (const chunk of response) {
        if (chunk.text) {
          fullText += chunk.text;
          setGeneratedScript(fullText);
        }
      }
    } catch (error) {
      console.error("Generation failed:", error);
      alert("대본 생성 중 오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedScript);
    alert("클립보드에 복사되었습니다.");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20">
      <header className="bg-white border-b border-slate-200 py-6 px-4 sm:px-6 lg:px-8 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-indigo-600" />
          <h1 className="text-xl font-bold tracking-tight">대본 구조 복제기</h1>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* Step 1: Input */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-sm">1</span>
            원본 대본 입력
          </h2>
          <textarea
            className="w-full h-64 p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none"
            placeholder="여기에 기준이 될 대본을 붙여넣으세요..."
            value={originalScript}
            onChange={(e) => setOriginalScript(e.target.value)}
          />
          <div className="mt-4 flex justify-end">
            <button
              onClick={handleAnalyze}
              disabled={!originalScript.trim() || isAnalyzing}
              className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isAnalyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
              {isAnalyzing ? '분석 중...' : '대본 분석하기'}
            </button>
          </div>
        </section>

        {/* Step 2: Analysis & Topic Selection */}
        {analysisResult && (
          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6"
          >
            <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-sm">2</span>
              구조 분석 및 주제 선택
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Analysis Details */}
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">톤앤매너 분석</h3>
                  <p className="text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                    {analysisResult.analysis}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">대본 구조</h3>
                  <ul className="space-y-2">
                    {analysisResult.structure.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100">
                        <span className="font-mono text-indigo-500 font-bold mt-0.5">{idx + 1}.</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Topic Selection */}
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">추천 주제</h3>
                  <div className="space-y-2">
                    {analysisResult.suggestedTopics.map((topic, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setSelectedTopic(topic);
                          setCustomTopic('');
                        }}
                        className={`w-full text-left px-4 py-3 rounded-xl border transition-all ${
                          selectedTopic === topic && !customTopic
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-600'
                            : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">직접 입력</h3>
                  <input
                    type="text"
                    placeholder="원하는 주제를 직접 입력하세요"
                    value={customTopic}
                    onChange={(e) => {
                      setCustomTopic(e.target.value);
                      setSelectedTopic('');
                    }}
                    className={`w-full px-4 py-3 rounded-xl border transition-all focus:outline-none ${
                      customTopic
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-600'
                        : 'border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500'
                    }`}
                  />
                </div>

                <div className="pt-4">
                  <button
                    onClick={handleGenerate}
                    disabled={(!selectedTopic && !customTopic) || isGenerating}
                    className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-lg shadow-sm"
                  >
                    {isGenerating ? <Loader2 className="w-6 h-6 animate-spin" /> : <Sparkles className="w-6 h-6" />}
                    {isGenerating ? '새로운 대본 작성 중...' : '이 주제로 대본 생성하기'}
                  </button>
                </div>
              </div>
            </div>
          </motion.section>
        )}

        {/* Step 3: Generated Script */}
        {(generatedScript || isGenerating) && (
          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-sm">3</span>
                새로운 대본
              </h2>
              {generatedScript && !isGenerating && (
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <Copy className="w-4 h-4" />
                  복사하기
                </button>
              )}
            </div>
            
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 whitespace-pre-wrap font-sans text-slate-800 leading-relaxed min-h-[300px]">
              {generatedScript}
              {isGenerating && (
                <span className="inline-block w-2 h-5 ml-1 bg-indigo-500 animate-pulse align-middle"></span>
              )}
            </div>
          </motion.section>
        )}
      </main>
    </div>
  );
}
