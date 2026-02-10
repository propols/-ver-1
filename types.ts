
export enum PhishingType {
  INSTITUTION = '기관 사칭형',
  LOAN = '대출 빙자형',
  ACQUAINTANCE = '지인 사칭형',
  NEW_TECH = '기타 및 신종 수법'
}

export interface QuizQuestion {
  id: number;
  type: PhishingType;
  scenario: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  wrongPoint: string;
}

export interface SafetyGrade {
  minScore: number;
  maxScore: number;
  title: string;
  advice: string;
  color: string;
}
