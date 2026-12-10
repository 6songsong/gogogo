import { request } from './client';

export type RechargePackage = {
  id: string;
  name: string;
  price: number;
  tokens: number;
};

export type TokenTransaction = {
  id: number;
  delta: number;
  reason: string;
  balanceAfter: number;
  createdAt: string;
};

export type WalletInfo = {
  tokens: number;
  updatedAt: string;
};

export type WalletData = {
  wallet: WalletInfo;
  aiCost: number;
  coachCost: number;
  packages: RechargePackage[];
  transactions: TokenTransaction[];
};

export function fetchWallet(): Promise<WalletData> {
  return request<WalletData>('/billing/wallet');
}

export function redeemCode(code: string): Promise<{ tokens: number; balance: number }> {
  return request<{ tokens: number; balance: number }>('/billing/redeem', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export function rechargePackage(packageId: string): Promise<{
  balance: number;
  package: RechargePackage;
}> {
  return request<{ balance: number; package: RechargePackage }>('/billing/recharge', {
    method: 'POST',
    body: JSON.stringify({ packageId }),
  });
}
