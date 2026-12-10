import { request } from './client';

export type ChatRoom = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  isMemberOnly: boolean;
  joined: boolean;
  onlineCount: number;
};

export type ChatMessage = {
  id: number;
  roomId: number;
  userId: number;
  nickname: string;
  content: string;
  createdAt: string;
};

export function fetchChatRooms(): Promise<{ rooms: ChatRoom[] }> {
  return request<{ rooms: ChatRoom[] }>('/chat/rooms');
}

export function fetchChatRoom(roomId: number): Promise<{ room: ChatRoom }> {
  return request<{ room: ChatRoom }>(`/chat/rooms/${roomId}`);
}

export function joinChatRoom(slug: string, inviteCode?: string): Promise<{ room: ChatRoom }> {
  return request<{ room: ChatRoom }>(`/chat/rooms/${slug}/join`, {
    method: 'POST',
    body: JSON.stringify(inviteCode ? { inviteCode } : {}),
  });
}

export function fetchChatMessages(
  roomId: number,
  params: { before?: number; limit?: number } = {},
): Promise<{ messages: ChatMessage[]; hasMore: boolean }> {
  const query = new URLSearchParams();

  if (params.before) query.set('before', String(params.before));
  if (params.limit) query.set('limit', String(params.limit));

  const suffix = query.toString() ? `?${query.toString()}` : '';

  return request<{ messages: ChatMessage[]; hasMore: boolean }>(
    `/chat/rooms/${roomId}/messages${suffix}`,
  );
}
