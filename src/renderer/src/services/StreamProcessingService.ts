import { loggerService } from '@logger'
import type {
  ExternalToolResult,
  GenerateImageResponse,
  MCPToolResponse,
  NormalToolResponse,
  WebSearchResponse
} from '@renderer/types'
import type { Chunk, ProviderMetadata } from '@renderer/types/chunk'
import { ChunkType } from '@renderer/types/chunk'
import type { Response } from '@renderer/types/newMessage'
import { AssistantMessageStatus } from '@renderer/types/newMessage'

const logger = loggerService.withContext('StreamProcessingService')

// Define the structure for the callbacks that the StreamProcessor will invoke
export interface StreamProcessorCallbacks {
  // LLM response created
  onLLMResponseCreated?: () => void | Promise<void>
  // Text content start
  onTextStart?: () => void | Promise<void>
  // Text content chunk received
  onTextChunk?: (text: string, providerMetadata?: ProviderMetadata) => void | Promise<void>
  // Full text content received
  onTextComplete?: (text: string, providerMetadata?: ProviderMetadata) => void | Promise<void>
  // thinking content start
  onThinkingStart?: () => void | Promise<void>
  // Thinking/reasoning content chunk received (e.g., from Claude)
  onThinkingChunk?: (text: string, thinking_millsec?: number) => void | Promise<void>
  onThinkingComplete?: (text: string, thinking_millsec?: number) => void | Promise<void>
  // A tool call response chunk (from MCP)
  onToolCallPending?: (toolResponse: MCPToolResponse | NormalToolResponse) => void | Promise<void>
  onToolCallInProgress?: (toolResponse: MCPToolResponse | NormalToolResponse) => void | Promise<void>
  onToolCallComplete?: (toolResponse: MCPToolResponse | NormalToolResponse) => void | Promise<void>
  // Tool argument streaming (partial arguments during streaming)
  onToolArgumentStreaming?: (toolResponse: MCPToolResponse | NormalToolResponse) => void | Promise<void>
  // External tool call in progress
  onExternalToolInProgress?: () => void | Promise<void>
  // Citation data received (e.g., from Internet and  Knowledge Base)
  onExternalToolComplete?: (externalToolResult: ExternalToolResult) => void | Promise<void>
  // LLM Web search in progress
  onLLMWebSearchInProgress?: () => void | Promise<void>
  // LLM Web search complete
  onLLMWebSearchComplete?: (llmWebSearchResult: WebSearchResponse) => void | Promise<void>
  // Get citation block ID
  getCitationBlockId?: () => string | null
  // Set citation block ID
  setCitationBlockId?: (blockId: string) => void
  // Image generation chunk received
  onImageCreated?: () => void | Promise<void>
  onImageDelta?: (imageData: GenerateImageResponse) => void | Promise<void>
  onImageGenerated?: (imageData?: GenerateImageResponse) => void | Promise<void>
  onLLMResponseComplete?: (response?: Response) => void | Promise<void>
  // Called when an error occurs during chunk processing
  onError?: (error: any) => void | Promise<void>
  // Called when the entire stream processing is signaled as complete (success or failure)
  onComplete?: (status: AssistantMessageStatus, response?: Response) => void | Promise<void>
  onVideoSearched?: (video?: { type: 'url' | 'path'; content: string }, metadata?: Record<string, any>) => void | Promise<void>
  // Called when a block is created
  onBlockCreated?: () => void | Promise<void>
  // Called when raw data is received (e.g., session_id updates from Agent SDK)
  onRawData?: (content: unknown, metadata?: Record<string, any>) => void | Promise<void>
}

// Function to create a stream processor instance
export function createStreamProcessor(callbacks: StreamProcessorCallbacks = {}) {
  // 串行化异步回调队列：防止快速连续到达的 chunk（如 IMAGE_COMPLETE → BLOCK_COMPLETE）乱序落库或产生未捕获拒绝
  let pendingQueue: Promise<void> = Promise.resolve()

  const runChunk = async (data: Chunk) => {
    try {
      switch (data.type) {
        case ChunkType.BLOCK_COMPLETE: {
          if (callbacks.onComplete) await callbacks.onComplete(AssistantMessageStatus.SUCCESS, data?.response)
          break
        }
        case ChunkType.LLM_RESPONSE_CREATED: {
          if (callbacks.onLLMResponseCreated) await callbacks.onLLMResponseCreated()
          break
        }
        case ChunkType.TEXT_START: {
          if (callbacks.onTextStart) await callbacks.onTextStart()
          break
        }
        case ChunkType.TEXT_DELTA: {
          if (callbacks.onTextChunk) await callbacks.onTextChunk(data.text, data.providerMetadata)
          break
        }
        case ChunkType.TEXT_COMPLETE: {
          if (callbacks.onTextComplete) await callbacks.onTextComplete(data.text, data.providerMetadata)
          break
        }
        case ChunkType.THINKING_START: {
          if (callbacks.onThinkingStart) await callbacks.onThinkingStart()
          break
        }
        case ChunkType.THINKING_DELTA: {
          if (callbacks.onThinkingChunk) await callbacks.onThinkingChunk(data.text, data.thinking_millsec)
          break
        }
        case ChunkType.THINKING_COMPLETE: {
          if (callbacks.onThinkingComplete) await callbacks.onThinkingComplete(data.text, data.thinking_millsec)
          break
        }
        case ChunkType.MCP_TOOL_PENDING: {
          if (callbacks.onToolCallPending) {
            for (const toolResp of data.responses) await callbacks.onToolCallPending(toolResp)
          }
          break
        }
        case ChunkType.MCP_TOOL_IN_PROGRESS: {
          if (callbacks.onToolCallInProgress) {
            for (const toolResp of data.responses) await callbacks.onToolCallInProgress(toolResp)
          }
          break
        }
        case ChunkType.MCP_TOOL_COMPLETE: {
          if (callbacks.onToolCallComplete && data.responses.length > 0) {
            for (const toolResp of data.responses) await callbacks.onToolCallComplete(toolResp)
          }
          break
        }
        case ChunkType.MCP_TOOL_STREAMING: {
          if (callbacks.onToolArgumentStreaming) {
            for (const toolResp of data.responses) await callbacks.onToolArgumentStreaming(toolResp)
          }
          break
        }
        case ChunkType.EXTERNEL_TOOL_IN_PROGRESS: {
          if (callbacks.onExternalToolInProgress) await callbacks.onExternalToolInProgress()
          break
        }
        case ChunkType.EXTERNEL_TOOL_COMPLETE: {
          if (callbacks.onExternalToolComplete) await callbacks.onExternalToolComplete(data.external_tool)
          break
        }
        case ChunkType.LLM_WEB_SEARCH_IN_PROGRESS: {
          if (callbacks.onLLMWebSearchInProgress) await callbacks.onLLMWebSearchInProgress()
          break
        }
        case ChunkType.LLM_WEB_SEARCH_COMPLETE: {
          if (callbacks.onLLMWebSearchComplete) await callbacks.onLLMWebSearchComplete(data.llm_web_search)
          break
        }
        case ChunkType.IMAGE_CREATED: {
          if (callbacks.onImageCreated) await callbacks.onImageCreated()
          break
        }
        case ChunkType.IMAGE_DELTA: {
          if (callbacks.onImageDelta) await callbacks.onImageDelta(data.image)
          break
        }
        case ChunkType.IMAGE_COMPLETE: {
          if (callbacks.onImageGenerated) await callbacks.onImageGenerated(data.image)
          break
        }
        case ChunkType.LLM_RESPONSE_COMPLETE: {
          if (callbacks.onLLMResponseComplete) await callbacks.onLLMResponseComplete(data.response)
          break
        }
        case ChunkType.ERROR: {
          if (callbacks.onError) await callbacks.onError(data.error)
          break
        }
        case ChunkType.VIDEO_SEARCHED: {
          if (callbacks.onVideoSearched) await callbacks.onVideoSearched(data.video, data.metadata)
          break
        }
        case ChunkType.BLOCK_CREATED: {
          if (callbacks.onBlockCreated) await callbacks.onBlockCreated()
          break
        }
        case ChunkType.RAW: {
          if (callbacks.onRawData) await callbacks.onRawData(data.content, data.metadata)
          break
        }
        default: {
          // Handle unknown chunk types or log an error
          logger.warn(`Unknown chunk type: ${data.type}`)
        }
      }
    } catch (error) {
      logger.error('Error processing stream chunk:', error as Error)
      try {
        await callbacks.onError?.(error)
      } catch (callbackError) {
        logger.error('Error in onError callback:', callbackError as Error)
      }
    }
  }

  // The returned function queues each chunk so async handlers execute strictly in arrival order
  return (chunk: Chunk) => {
    pendingQueue = pendingQueue.then(() => runChunk(chunk))
  }
}
