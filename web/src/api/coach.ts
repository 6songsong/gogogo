import { request } from './client';

export type CoachMessage = { role: 'user' | 'assistant'; content: string };

export type CoachInfo = {
  ownKey: boolean;
  platformAvailable: boolean;
  coachCost: number;
  balance: number;
};

export type CoachBilling = {
  usedPlatform: boolean;
  cost: number;
};

export function fetchCoachInfo(): Promise<CoachInfo> {
  return request<CoachInfo>('/coach/info');
}

export function askCoach(
  question: string,
  history: CoachMessage[],
): Promise<{ answer: string; billing: CoachBilling }> {
  return request<{ answer: string; billing: CoachBilling }>('/coach/ask', {
    method: 'POST',
    body: JSON.stringify({ question, history: history.slice(-6) }),
  });
}
