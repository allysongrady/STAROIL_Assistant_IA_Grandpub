import { apiClient } from '@/lib'
import type { AssistantConversation, AssistantMessage } from './types'

interface ApiConversation {
  id: string
  title: string
  created_at: string
  updated_at: string
}

interface ApiMessage {
  id: string | number
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

interface ApiConversationDetail extends ApiConversation {
  messages: ApiMessage[]
}

interface ApiChatResponse {
  conversation_id: string
  message_id: string | number
  reply: string
}

function mapMessage(message: ApiMessage): AssistantMessage {
  return {
    id: String(message.id),
    role: message.role,
    content: message.content,
    createdAt: message.created_at,
  }
}

function mapConversation(
  conversation: ApiConversation,
  messages: AssistantMessage[] = [],
): AssistantConversation {
  return {
    id: conversation.id,
    title: conversation.title,
    createdAt: conversation.created_at,
    updatedAt: conversation.updated_at,
    messages,
  }
}

export async function listAssistantConversations(): Promise<AssistantConversation[]> {
  const { data } = await apiClient.get<ApiConversation[]>('/assistant/conversations/')
  return data.map((conversation) => mapConversation(conversation))
}

export async function createAssistantConversation(): Promise<AssistantConversation> {
  const { data } = await apiClient.post<ApiConversation>('/assistant/conversations/')
  return mapConversation(data)
}

export async function getAssistantConversation(
  conversationId: string,
): Promise<AssistantConversation> {
  const { data } = await apiClient.get<ApiConversationDetail>(
    `/assistant/conversations/${encodeURIComponent(conversationId)}/`,
  )
  return mapConversation(data, data.messages.map(mapMessage))
}

export async function deleteAssistantConversation(
  conversationId: string,
): Promise<void> {
  await apiClient.delete(
    `/assistant/conversations/${encodeURIComponent(conversationId)}/`,
  )
}

export async function sendAssistantMessage(
  message: string,
  conversationId: string,
): Promise<{ conversationId: string; userMessage: AssistantMessage; reply: AssistantMessage }> {
  const { data } = await apiClient.post<ApiChatResponse>('/assistant/chat/', {
    message,
    conversation_id: conversationId,
  })
  const createdAt = new Date().toISOString()
  return {
    conversationId: data.conversation_id,
    userMessage: {
      id: `user-${crypto.randomUUID()}`,
      role: 'user',
      content: message,
      createdAt,
    },
    reply: {
      id: String(data.message_id),
      role: 'assistant',
      content: data.reply,
      createdAt,
    },
  }
}