import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import {
  Check,
  ChevronDown,
  Clock3,
  Copy,
  Download,
  LoaderCircle,
  Maximize2,
  MessageCircle,
  Minimize2,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Send,
  Settings2,
  Sun,
  Trash2,
  X,
} from 'lucide-react'
import { Logo } from '@/components/common'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { useAuthStore, useThemeStore } from '@/store'
import {
  createAssistantConversation,
  deleteAssistantConversation,
  getAssistantConversation,
  listAssistantConversations,
  sendAssistantMessage,
} from './assistantService'
import type { AssistantConversation, AssistantMessage } from './types'
import './assistant.css'

function splitMarkdownTableRow(line: string) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim())
}

function isMarkdownTableSeparator(line: string) {
  const cells = splitMarkdownTableRow(line)
  return cells.length > 1 && cells.every((cell) => /^:?-{3,}:?$/.test(cell))
}

function renderInlineMarkdown(text: string): ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*]+\*|_[^_]+_)/g)
    .map((part, index) => {
      if (
        (part.startsWith('**') && part.endsWith('**')) ||
        (part.startsWith('__') && part.endsWith('__'))
      ) {
        return <strong key={index}>{part.slice(2, -2)}</strong>
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return <code key={index}>{part.slice(1, -1)}</code>
      }
      if (
        (part.startsWith('*') && part.endsWith('*')) ||
        (part.startsWith('_') && part.endsWith('_'))
      ) {
        return <em key={index}>{part.slice(1, -1)}</em>
      }
      return <Fragment key={index}>{part}</Fragment>
    })
}

function AssistantResponse({ content }: { content: string }) {
  const lines = content.split(/\r?\n/)
  const blocks: ReactNode[] = []
  let index = 0

  while (index < lines.length) {
    const line = lines[index]
    if (!line.trim()) {
      index += 1
      continue
    }

    if (
      index + 1 < lines.length &&
      line.includes('|') &&
      isMarkdownTableSeparator(lines[index + 1])
    ) {
      const headers = splitMarkdownTableRow(line)
      const rows: string[][] = []
      index += 2
      while (index < lines.length && lines[index].includes('|') && lines[index].trim()) {
        rows.push(splitMarkdownTableRow(lines[index]))
        index += 1
      }
      const columnCount = Math.max(
        headers.length,
        ...rows.map((row) => row.length),
      )
      blocks.push(
        <div className="assistant-table-wrap" key={`table-${index}`}>
          <table>
            <thead>
              <tr>
                {Array.from({ length: columnCount }, (_, columnIndex) => (
                  <th key={columnIndex}>
                    {renderInlineMarkdown(headers[columnIndex] ?? '')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {Array.from({ length: columnCount }, (_, columnIndex) => (
                    <td key={columnIndex}>
                      {renderInlineMarkdown(row[columnIndex] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      continue
    }

    if (line.startsWith('```')) {
      const codeLines: string[] = []
      index += 1
      while (index < lines.length && !lines[index].startsWith('```')) {
        codeLines.push(lines[index])
        index += 1
      }
      if (index < lines.length) index += 1
      blocks.push(
        <pre className="assistant-code-block" key={`code-${index}`}>
          <code>{codeLines.join('\n')}</code>
        </pre>,
      )
      continue
    }

    const heading = line.match(/^(#{1,4})\s+(.+)$/)
    if (heading) {
      const Heading = `h${Math.min(heading[1].length + 1, 4)}` as 'h2' | 'h3' | 'h4'
      blocks.push(
        <Heading className="assistant-response-heading" key={`heading-${index}`}>
          {renderInlineMarkdown(heading[2])}
        </Heading>,
      )
      index += 1
      continue
    }

    const unorderedItem = line.match(/^\s*[-*+]\s+(.+)$/)
    const orderedItem = line.match(/^\s*\d+[.)]\s+(.+)$/)
    if (unorderedItem || orderedItem) {
      const isOrdered = Boolean(orderedItem)
      const items: string[] = []
      while (index < lines.length) {
        const item = lines[index].match(
          isOrdered ? /^\s*\d+[.)]\s+(.+)$/ : /^\s*[-*+]\s+(.+)$/,
        )
        if (!item) break
        items.push(item[1])
        index += 1
      }
      const List = isOrdered ? 'ol' : 'ul'
      blocks.push(
        <List className="assistant-response-list" key={`list-${index}`}>
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInlineMarkdown(item)}</li>
          ))}
        </List>,
      )
      continue
    }

    const paragraph: string[] = []
    while (index < lines.length && lines[index].trim()) {
      if (
        paragraph.length > 0 &&
        (/^#{1,4}\s/.test(lines[index]) ||
          lines[index].startsWith('```') ||
          /^\s*[-*+]\s+/.test(lines[index]) ||
          /^\s*\d+[.)]\s+/.test(lines[index]) ||
          (index + 1 < lines.length &&
            lines[index].includes('|') &&
            isMarkdownTableSeparator(lines[index + 1])))
      ) {
        break
      }
      paragraph.push(lines[index])
      index += 1
    }
    blocks.push(
      <p className="assistant-response-paragraph" key={`paragraph-${index}`}>
        {renderInlineMarkdown(paragraph.join(' '))}
      </p>,
    )
  }

  return <div className="assistant-response">{blocks}</div>
}

export function AssistantWidget() {
  const { t, i18n } = useTranslation()
  const userId = useAuthStore((state) => state.user?.id)
  const userKey = userId == null ? null : String(userId)
  const theme = useThemeStore((state) => state.theme)
  const setTheme = useThemeStore((state) => state.setTheme)
  const [isOpen, setIsOpen] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [panelWidths, setPanelWidths] = useState<{
    compact: number | null
    expanded: number | null
  }>({ compact: null, expanded: null })
  const [isHistoryVisible, setIsHistoryVisible] = useState(true)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [conversations, setConversations] = useState<AssistantConversation[]>([])
  const [conversationsOwnerId, setConversationsOwnerId] = useState<string | null>(null)
  const [storedActiveConversationId, setStoredActiveConversationId] = useState<string | null>(null)
  const [loadedConversationIds, setLoadedConversationIds] = useState<Set<string>>(
    () => new Set(),
  )
  const [isLoading, setIsLoading] = useState(false)
  const [isConversationLoading, setIsConversationLoading] = useState(false)
  const [draft, setDraft] = useState('')
  const [pendingUserMessage, setPendingUserMessage] = useState<{
    message: AssistantMessage
    conversationId: string | null
  } | null>(null)
  const [deletingConversationIds, setDeletingConversationIds] = useState<Set<string>>(
    () => new Set(),
  )
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null)
  const [downloadingMessageId, setDownloadingMessageId] = useState<string | null>(
    null,
  )
  const [assistantError, setAssistantError] = useState<string | null>(null)
  const [conversationPendingDelete, setConversationPendingDelete] =
    useState<AssistantConversation | null>(null)
  const [referenceDate] = useState(() => new Date())
  const panelRef = useRef<HTMLElement>(null)
  const panelResizeRef = useRef<{
    pointerId: number
    clientX: number
    width: number
    mode: 'compact' | 'expanded'
  } | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const activeConversationId =
    conversationsOwnerId === userKey ? storedActiveConversationId : null
  const currentConversations = useMemo(
    () => (conversationsOwnerId === userKey ? conversations : []),
    [conversations, conversationsOwnerId, userKey],
  )
  const isHistoryLoading = Boolean(userKey && conversationsOwnerId !== userKey)

  useEffect(() => {
    if (!userKey) return

    let isCurrent = true
    void listAssistantConversations()
      .then((savedConversations) => {
        if (!isCurrent) return
        setConversationsOwnerId(userKey)
        setConversations(savedConversations)
        setLoadedConversationIds(new Set())
        setStoredActiveConversationId(savedConversations[0]?.id ?? null)
        setIsConversationLoading(Boolean(savedConversations[0]?.id))
        setAssistantError(null)
      })
      .catch(() => {
        if (!isCurrent) return
        console.error('Assistant conversation history request failed.')
        setConversationsOwnerId(userKey)
        setConversations([])
        setLoadedConversationIds(new Set())
        setStoredActiveConversationId(null)
        setIsConversationLoading(false)
        setAssistantError(t('assistant.requestError'))
      })

    return () => {
      isCurrent = false
    }
  }, [userKey, t])

  useEffect(() => {
    if (!activeConversationId) return
    if (isLoading || loadedConversationIds.has(activeConversationId)) return

    let isCurrent = true
    void getAssistantConversation(activeConversationId)
      .then((conversation) => {
        if (!isCurrent) return
        setConversationsOwnerId(userKey)
        setConversations((current) => {
          const scopedConversations =
            conversationsOwnerId === userKey ? current : []
          return scopedConversations.map((item) =>
            item.id === conversation.id ? conversation : item,
          )
        })
        setLoadedConversationIds(
          (current) => new Set(current).add(conversation.id),
        )
        setAssistantError(null)
      })
      .catch(() => {
        if (!isCurrent) return
        console.error('Assistant conversation request failed.')
        setAssistantError(t('assistant.requestError'))
      })
      .finally(() => {
        if (isCurrent) setIsConversationLoading(false)
      })

    return () => {
      isCurrent = false
    }
  }, [
    activeConversationId,
    conversationsOwnerId,
    isLoading,
    loadedConversationIds,
    t,
    userKey,
  ])

  const sortedConversations = useMemo(
    () =>
      [...currentConversations].sort(
        (left, right) =>
          new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
      ),
    [currentConversations],
  )
  const activeConversation =
    sortedConversations.find(({ id }) => id === activeConversationId) ?? null
  const visiblePendingMessage =
    pendingUserMessage?.conversationId === activeConversationId
      ? pendingUserMessage.message
      : null
  const conversationGroups = useMemo(() => {
    const today = referenceDate.toDateString()
    const yesterdayDate = new Date(referenceDate)
    yesterdayDate.setDate(yesterdayDate.getDate() - 1)
    const yesterday = yesterdayDate.toDateString()
    const groups = new Map<
      string,
      { label: string; conversations: AssistantConversation[] }
    >()

    for (const conversation of sortedConversations) {
      const date = new Date(conversation.updatedAt)
      const dateKey = date.toDateString()
      const label =
        dateKey === today
          ? t('assistant.today')
          : dateKey === yesterday
            ? t('assistant.yesterday')
            : new Intl.DateTimeFormat(i18n.resolvedLanguage, {
                day: 'numeric',
                month: 'short',
              }).format(date)
      const group = groups.get(dateKey)
      groups.set(dateKey, {
        label,
        conversations: [...(group?.conversations ?? []), conversation],
      })
    }

    return [...groups.entries()].map(([dateKey, group]) => ({
      dateKey,
      ...group,
    }))
  }, [i18n.resolvedLanguage, referenceDate, sortedConversations, t])
  const activeDayLabel = conversationGroups.find(({ conversations: group }) =>
    group.some(({ id }) => id === activeConversation?.id),
  )?.label

  const deleteConversation = async (conversationId: string) => {
    if (!userKey || isLoading || isConversationLoading) return false
    setDeletingConversationIds((current) => new Set(current).add(conversationId))
    setAssistantError(null)
    try {
      await deleteAssistantConversation(conversationId)
      const remainingConversations = sortedConversations.filter(
        ({ id }) => id !== conversationId,
      )
      setConversations((current) =>
        current.filter(({ id }) => id !== conversationId),
      )
      setLoadedConversationIds((current) => {
        const next = new Set(current)
        next.delete(conversationId)
        return next
      })
      if (activeConversationId === conversationId) {
        const nextConversation = remainingConversations[0]
        setStoredActiveConversationId(nextConversation?.id ?? null)
        setIsConversationLoading(
          Boolean(
            nextConversation &&
              !loadedConversationIds.has(nextConversation.id),
          ),
        )
      }
      return true
    } catch {
      console.error('Assistant conversation deletion failed.')
      setAssistantError(t('assistant.deleteError'))
      return false
    } finally {
      setDeletingConversationIds((current) => {
        const next = new Set(current)
        next.delete(conversationId)
        return next
      })
    }
  }

  const copyMessage = async (message: AssistantMessage) => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopiedMessageId(message.id)
      setAssistantError(null)
    } catch {
      console.error('Assistant message copy failed.')
      setAssistantError(t('assistant.copyError'))
    }
  }

  const downloadResponse = async (message: AssistantMessage) => {
    setDownloadingMessageId(message.id)
    setAssistantError(null)
    try {
      const { jsPDF } = await import('jspdf')
      const pdf = new jsPDF({ orientation: 'p', unit: 'pt', format: 'a4' })
      const margin = 48
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const maxWidth = pageWidth - margin * 2
      const responseText = message.content
        .replace(/^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/gm, '')
        .replace(/^\s*\|/, '')
        .replace(/\|\s*$/gm, '')
        .replace(/\s*\|\s*/g, '    |    ')
        .replace(/^#{1,4}\s+/gm, '')
        .replace(/(\*\*|__|[*_`])/g, '')
      const lines = pdf.splitTextToSize(responseText, maxWidth)
      let y = margin + 44

      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(18)
      pdf.text(t('assistant.pdfTitle'), margin, margin)
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(9)
      pdf.setTextColor(110)
      pdf.text(
        new Intl.DateTimeFormat(i18n.resolvedLanguage, {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date()),
        margin,
        margin + 18,
      )
      pdf.setTextColor(35)
      pdf.setFontSize(11)

      for (const line of lines) {
        if (y > pageHeight - margin) {
          pdf.addPage()
          y = margin
        }
        pdf.text(line, margin, y)
        y += 16
      }

      pdf.save(`star-oil-assistant-${new Date().toISOString().slice(0, 10)}.pdf`)
    } catch {
      console.error('Assistant response PDF export failed.')
      setAssistantError(t('assistant.exportError'))
    } finally {
      setDownloadingMessageId(null)
    }
  }

  const renderMessage = (message: AssistantMessage, isPending = false) => (
    <div
      className={`assistant-message-row assistant-message-${message.role}${isPending ? ' assistant-message-pending' : ''}`}
      key={message.id}
    >
      <div className={`assistant-message-card assistant-message-card-${message.role}`}>
        <div className="assistant-message-actions">
          <button
            type="button"
            className="assistant-message-action"
            aria-label={t(
              copiedMessageId === message.id
                ? 'assistant.copiedMessage'
                : 'assistant.copyMessage',
            )}
            title={t(
              copiedMessageId === message.id
                ? 'assistant.copiedMessage'
                : 'assistant.copyMessage',
            )}
            onClick={() => void copyMessage(message)}
          >
            {copiedMessageId === message.id ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
          </button>
          {message.role === 'assistant' && (
            <button
              type="button"
              className="assistant-message-action"
              aria-label={t('assistant.downloadPdf')}
              title={t('assistant.downloadPdf')}
              disabled={downloadingMessageId === message.id}
              onClick={() => void downloadResponse(message)}
            >
              {downloadingMessageId === message.id ? (
                <LoaderCircle
                  className="assistant-action-spinner"
                  size={14}
                  aria-hidden="true"
                />
              ) : (
                <Download size={14} aria-hidden="true" />
              )}
            </button>
          )}
        </div>
        {message.role === 'assistant' ? (
          <AssistantResponse content={message.content} />
        ) : (
          <p className="assistant-user-message-content">{message.content}</p>
        )}
      </div>
    </div>
  )

  useEffect(() => {
    if (isOpen) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeConversation?.messages, isOpen, isLoading, visiblePendingMessage])

  const startConversation = async () => {
    if (isLoading || isHistoryLoading || !userKey) return
    setIsLoading(true)
    setAssistantError(null)
    try {
      const conversation = await createAssistantConversation()
      setConversationsOwnerId(userKey)
      setConversations((current) => [
        conversation,
        ...(conversationsOwnerId === userKey ? current : []),
      ])
      setLoadedConversationIds((current) => new Set(current).add(conversation.id))
      setStoredActiveConversationId(conversation.id)
      setIsConversationLoading(false)
      setDraft('')
      setIsSettingsOpen(false)
    } catch {
      console.error('Assistant conversation creation failed.')
      setAssistantError(t('assistant.requestError'))
    } finally {
      setIsLoading(false)
    }
  }

  const sendMessage = async () => {
    const message = draft.trim()
    if (
      !message ||
      isLoading ||
      isHistoryLoading ||
      isConversationLoading ||
      !userKey
    ) return

    const pendingMessage = {
      id: `pending-${crypto.randomUUID()}`,
      role: 'user' as const,
      content: message,
      createdAt: new Date().toISOString(),
    }
    setPendingUserMessage({
      message: pendingMessage,
      conversationId: activeConversationId,
    })
    setDraft('')
    setIsLoading(true)
    setAssistantError(null)
    let conversationId = activeConversationId

    try {
      if (!conversationId) {
        const conversation = await createAssistantConversation()
        conversationId = conversation.id
        setConversationsOwnerId(userKey)
        setConversations((current) => [
          conversation,
          ...(conversationsOwnerId === userKey ? current : []),
        ])
        setLoadedConversationIds((current) => new Set(current).add(conversation.id))
        setStoredActiveConversationId(conversation.id)
        setPendingUserMessage({
          message: pendingMessage,
          conversationId: conversation.id,
        })
      }

      const response = await sendAssistantMessage(message, conversationId)
      const updatedAt = new Date().toISOString()
      setConversationsOwnerId(userKey)
      setLoadedConversationIds((current) =>
        new Set(current).add(response.conversationId),
      )
      setConversations((current) => {
        const scopedConversations =
          conversationsOwnerId === userKey ? current : []
        const currentConversation = scopedConversations.find(
          ({ id }) => id === response.conversationId,
        )
        const updatedConversation: AssistantConversation = {
          id: response.conversationId,
          title: currentConversation?.title || message.slice(0, 80),
          createdAt: currentConversation?.createdAt || updatedAt,
          updatedAt,
          messages: [
            ...(currentConversation?.messages ?? []),
            response.userMessage,
            response.reply,
          ],
        }
        return [
          updatedConversation,
          ...scopedConversations.filter(({ id }) => id !== response.conversationId),
        ]
      })
      setStoredActiveConversationId(response.conversationId)
      setPendingUserMessage(null)
    } catch {
      console.error('Assistant message request failed.')
      setAssistantError(t('assistant.requestError'))
      let messageWasRecovered = false
      if (conversationId) {
        try {
          const conversation = await getAssistantConversation(conversationId)
          const lastMessage = conversation.messages[conversation.messages.length - 1]
          messageWasRecovered =
            lastMessage?.role === 'user' && lastMessage.content === message
          setConversationsOwnerId(userKey)
          setLoadedConversationIds((current) =>
            new Set(current).add(conversation.id),
          )
          setConversations((current) => [
            conversation,
            ...(conversationsOwnerId === userKey
              ? current.filter(({ id }) => id !== conversation.id)
              : []),
          ])
        } catch {
          console.error('Assistant conversation recovery request failed.')
        }
      }
      if (!messageWasRecovered) setDraft(message)
      setPendingUserMessage(null)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void sendMessage()
  }

  const settingsControl = (
    <div className="assistant-settings-wrap">
      {isSettingsOpen && (
        <div
          className="assistant-settings-menu"
          role="group"
          aria-label={t('assistant.theme')}
        >
          <span>{t('assistant.theme')}</span>
          <button
            type="button"
            className={theme === 'light' ? 'is-selected' : ''}
            aria-pressed={theme === 'light'}
            onClick={() => setTheme('light')}
          >
            <Sun size={15} aria-hidden="true" />
            {t('assistant.lightTheme')}
          </button>
          <button
            type="button"
            className={theme === 'dark' ? 'is-selected' : ''}
            aria-pressed={theme === 'dark'}
            onClick={() => setTheme('dark')}
          >
            <Moon size={15} aria-hidden="true" />
            {t('assistant.darkTheme')}
          </button>
        </div>
      )}
      <button
        type="button"
        className="assistant-settings-button"
        aria-label={t('assistant.settings')}
        aria-expanded={isSettingsOpen}
        onClick={() => setIsSettingsOpen((open) => !open)}
      >
        <Settings2 size={16} aria-hidden="true" />
        <span className="assistant-sidebar-label">{t('assistant.settings')}</span>
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={isSettingsOpen ? 'is-rotated' : ''}
        />
      </button>
    </div>
  )

  const viewportWidth = window.innerWidth
  const maxPanelWidth = viewportWidth - (viewportWidth <= 480 ? 28 : 32)
  const defaultExpandedWidth =
    viewportWidth <= 480
      ? maxPanelWidth
      : viewportWidth <= 760
        ? Math.min(viewportWidth * 0.7, maxPanelWidth)
        : Math.min(viewportWidth * 0.5, 900)
  const activePanelWidth =
    panelWidths[isExpanded ? 'expanded' : 'compact'] ??
    (isExpanded
      ? defaultExpandedWidth
      : Math.min(390, maxPanelWidth))

  const widget = (
    <div
      className={`assistant-widget${conversationPendingDelete ? ' assistant-widget-confirm-open' : ''}`}
    >
      {isOpen && (
        <section
          ref={panelRef}
          id="star-oil-assistant-panel"
          className={`assistant-panel${isExpanded ? ' assistant-panel-expanded' : ''}`}
          style={{
            width: panelWidths[isExpanded ? 'expanded' : 'compact'] ?? undefined,
          }}
          role="region"
          aria-label={t('assistant.title')}
        >
          <div
            className="assistant-resize-left-handle"
            role="separator"
            aria-orientation="vertical"
            aria-label={t('assistant.resizePanelWidth')}
            aria-valuemin={Math.min(320, maxPanelWidth)}
            aria-valuemax={maxPanelWidth}
            aria-valuenow={Math.round(activePanelWidth)}
            tabIndex={0}
            onPointerDown={(event) => {
              const panel = panelRef.current
              if (!panel) return
              event.preventDefault()
              event.currentTarget.setPointerCapture(event.pointerId)
              panelResizeRef.current = {
                pointerId: event.pointerId,
                clientX: event.clientX,
                width: panel.getBoundingClientRect().width,
                mode: isExpanded ? 'expanded' : 'compact',
              }
            }}
            onPointerMove={(event) => {
              const start = panelResizeRef.current
              if (!start || start.pointerId !== event.pointerId) return
              const width = Math.min(
                maxPanelWidth,
                Math.max(
                  Math.min(320, maxPanelWidth),
                  start.width + start.clientX - event.clientX,
                ),
              )
              setPanelWidths((current) => ({
                ...current,
                [start.mode]: Math.round(width),
              }))
            }}
            onPointerUp={(event) => {
              if (panelResizeRef.current?.pointerId === event.pointerId) {
                panelResizeRef.current = null
              }
            }}
            onPointerCancel={() => {
              panelResizeRef.current = null
            }}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
              event.preventDefault()
              const width = panelRef.current?.getBoundingClientRect().width ?? activePanelWidth
              const delta = event.key === 'ArrowLeft' ? 40 : -40
              setPanelWidths((current) => ({
                ...current,
                [isExpanded ? 'expanded' : 'compact']: Math.min(
                  maxPanelWidth,
                  Math.max(Math.min(320, maxPanelWidth), width + delta),
                ),
              }))
            }}
          >
            <span aria-hidden="true" />
          </div>
          <header className="assistant-header">
            <div className="assistant-brand">
              <span className="assistant-brand-icon">
                <Logo
                  ariaLabel={t('app.name')}
                  className="assistant-brand-logo"
                />
              </span>
              <div className="assistant-brand-copy">
                <strong>{t('assistant.title')}</strong>
              </div>
            </div>
            <div className="assistant-header-actions">
              {!isExpanded && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="assistant-icon-button"
                  aria-label={t('assistant.showHistory')}
                  title={t('assistant.showHistory')}
                  onClick={() => {
                    setIsExpanded(true)
                    setIsHistoryVisible(true)
                  }}
                >
                  <Clock3 size={17} aria-hidden="true" />
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="assistant-icon-button"
                aria-label={t('assistant.newConversation')}
                title={t('assistant.newConversation')}
                disabled={isLoading || isHistoryLoading || !userKey}
                onClick={startConversation}
              >
                <Plus size={18} aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="assistant-icon-button assistant-expand-button"
                aria-label={t(isExpanded ? 'assistant.reduce' : 'assistant.expand')}
                aria-pressed={isExpanded}
                onClick={() => setIsExpanded((expanded) => !expanded)}
              >
                {isExpanded ? (
                  <Minimize2 size={17} aria-hidden="true" />
                ) : (
                  <Maximize2 size={17} aria-hidden="true" />
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="assistant-icon-button"
                aria-label={t('assistant.close')}
                onClick={() => setIsOpen(false)}
              >
                <X size={19} aria-hidden="true" />
              </Button>
            </div>
          </header>

          <div className="assistant-body">
            {isExpanded && (
              <aside
                className={`assistant-sidebar${isHistoryVisible ? '' : ' is-collapsed'}`}
                aria-label={t('assistant.history')}
              >
                {isHistoryVisible && (
                  <div className="assistant-sidebar-content">
                    <div className="assistant-section-heading">
                      <span>
                        <Clock3 size={14} aria-hidden="true" />
                        {t('assistant.history')}
                      </span>
                      {activeDayLabel && (
                        <span className="assistant-active-day">
                          {activeDayLabel}
                        </span>
                      )}
                    </div>
                    {conversationGroups.length > 0 ? (
                      <div className="assistant-history-list">
                        {conversationGroups.map(
                          ({ dateKey, label, conversations: group }) => (
                            <div
                              className="assistant-history-group"
                              key={dateKey}
                            >
                              <span className="assistant-history-date">
                                {label}
                              </span>
                              {                              group.map((conversation) => (
                                <div
                                  className={`assistant-history-entry${conversation.id === activeConversation?.id ? ' is-active' : ''}`}
                                  key={conversation.id}
                                >
                                  <button
                                    type="button"
                                    className="assistant-history-item"
                                    title={
                                      conversation.title ||
                                      t('assistant.newConversation')
                                    }
                                    onClick={() => {
                                      if (conversation.id !== activeConversationId) {
                                        setIsConversationLoading(
                                          !loadedConversationIds.has(conversation.id),
                                        )
                                      }
                                      setStoredActiveConversationId(conversation.id)
                                      setIsSettingsOpen(false)
                                    }}
                                  >
                                    <span>
                                      {conversation.title ||
                                        t('assistant.newConversation')}
                                    </span>
                                    <time dateTime={conversation.updatedAt}>
                                      {new Intl.DateTimeFormat(
                                        i18n.resolvedLanguage,
                                        {
                                          hour: '2-digit',
                                          minute: '2-digit',
                                        },
                                      ).format(new Date(conversation.updatedAt))}
                                    </time>
                                  </button>
                                  <button
                                    type="button"
                                    className="assistant-history-delete"
                                    aria-label={t('assistant.deleteConversationLabel', {
                                      title:
                                        conversation.title ||
                                        t('assistant.newConversation'),
                                    })}
                                    title={t('assistant.deleteConversation')}
                                    disabled={
                                      isLoading ||
                                      isConversationLoading ||
                                      deletingConversationIds.has(conversation.id)
                                    }
                                    onClick={() =>
                                      setConversationPendingDelete(conversation)
                                    }
                                  >
                                    {deletingConversationIds.has(conversation.id) ? (
                                      <LoaderCircle
                                        className="assistant-action-spinner"
                                        size={14}
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <Trash2 size={14} aria-hidden="true" />
                                    )}
                                  </button>
                                </div>
                              ))}
                            </div>
                          ),
                        )}
                      </div>
                    ) : (
                      <p className="assistant-history-empty">
                        {t('assistant.noHistory')}
                      </p>
                    )}
                  </div>
                )}
                <footer className="assistant-sidebar-footer">
                  <button
                    type="button"
                    className="assistant-history-toggle"
                    aria-label={t(
                      isHistoryVisible
                        ? 'assistant.hideHistory'
                        : 'assistant.showHistory',
                    )}
                    title={t(
                      isHistoryVisible
                        ? 'assistant.hideHistory'
                        : 'assistant.showHistory',
                    )}
                    aria-expanded={isHistoryVisible}
                    onClick={() => setIsHistoryVisible((visible) => !visible)}
                  >
                    {isHistoryVisible ? (
                      <PanelLeftClose size={16} aria-hidden="true" />
                    ) : (
                      <PanelLeftOpen size={16} aria-hidden="true" />
                    )}
                    {isHistoryVisible && (
                      <span>{t('assistant.hideHistory')}</span>
                    )}
                  </button>
                  {settingsControl}
                  {isHistoryVisible && (
                    <span className="assistant-sidebar-caption">
                      {t('assistant.footer')}
                    </span>
                  )}
                </footer>
              </aside>
            )}

            <div className="assistant-chat-area">
              <div className="assistant-messages" aria-live="polite">
                {activeConversation?.messages.length || visiblePendingMessage ? (
                  <>
                    {activeConversation?.messages.map((message) =>
                      renderMessage(message),
                    )}
                    {visiblePendingMessage &&
                      renderMessage(visiblePendingMessage, true)}
                    {visiblePendingMessage && isLoading && (
                      <div
                        className="assistant-message-row assistant-message-assistant"
                        role="status"
                        aria-label={t('assistant.thinking')}
                      >
                        <div
                          className="assistant-typing-indicator"
                          aria-hidden="true"
                        >
                          <span />
                          <span />
                          <span />
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="assistant-welcome">
                    <span className="assistant-welcome-icon">
                      <Logo
                        ariaLabel={t('app.name')}
                        className="assistant-welcome-logo"
                      />
                    </span>
                    <h2>{t('assistant.welcomeTitle')}</h2>
                    <p>{t('assistant.welcomeMessage')}</p>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="assistant-compose-area">
                {assistantError && (
                  <p className="assistant-storage-error" role="alert">
                    {assistantError}
                  </p>
                )}
                <form className="assistant-composer" onSubmit={handleSubmit}>
                  <textarea
                    value={draft}
                    rows={1}
                    aria-label={t('assistant.messageLabel')}
                    placeholder={t('assistant.messagePlaceholder')}
                    disabled={
                      isLoading ||
                      isHistoryLoading ||
                      isConversationLoading ||
                      !userKey
                    }
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault()
                        void sendMessage()
                      }
                    }}
                  />
                  <Button
                    type="submit"
                    size="icon"
                    className="assistant-send-button"
                    disabled={
                      !draft.trim() ||
                      isLoading ||
                      isHistoryLoading ||
                      isConversationLoading ||
                      !userKey
                    }
                    aria-label={t('assistant.send')}
                  >
                    <Send size={17} aria-hidden="true" />
                  </Button>
                </form>
              </div>

              {!isExpanded && (
                <footer className="assistant-mini-footer">
                  {settingsControl}
                  <span className="assistant-sidebar-caption">
                    {t('assistant.footer')}
                  </span>
                </footer>
              )}
            </div>
          </div>
        </section>
      )}

      {!isOpen && (
        <div className="assistant-launcher-group">
          <div className="assistant-launcher-label">
            <span className="assistant-launcher-logo-wrap">
              <Logo
                ariaLabel={t('app.name')}
                className="assistant-launcher-logo"
              />
            </span>
            <span>{t('assistant.title')}</span>
          </div>
          <Button
            type="button"
            className="assistant-launcher"
            aria-label={t('assistant.title')}
            aria-expanded={isOpen}
            aria-controls="star-oil-assistant-panel"
            onClick={() => setIsOpen(true)}
          >
            <span className="assistant-launcher-halo" />
            <MessageCircle
              className="assistant-launcher-chat-icon size-11"
              size={44}
              strokeWidth={2.4}
              aria-hidden="true"
            />
            <span className="assistant-launcher-status" aria-hidden="true">
              <span className="assistant-launcher-status-pulse" />
              <span className="assistant-launcher-status-dot" />
            </span>
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={conversationPendingDelete !== null}
        title={t('assistant.deleteConfirmationTitle')}
        description={t('assistant.deleteConfirmationMessage', {
          title:
            conversationPendingDelete?.title ||
            t('assistant.newConversation'),
        })}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('common.delete')}
        loading={
          conversationPendingDelete !== null &&
          deletingConversationIds.has(conversationPendingDelete.id)
        }
        onClose={() => setConversationPendingDelete(null)}
        onConfirm={() => {
          if (!conversationPendingDelete) return
          void deleteConversation(conversationPendingDelete.id).then(() =>
            setConversationPendingDelete(null),
          )
        }}
      />
    </div>
  )

  return createPortal(widget, document.body)
}
