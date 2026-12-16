import { z } from 'zod/v4'

export const CandidateCardSchema = z.object({
  candidateId: z.string().describe('Unique candidate identifier'),
  rank: z.number().describe('1-based candidate rank'),
  name: z.string().describe('Place name'),
  scoreText: z.string().describe('Formatted recommendation score'),
  reason: z.string().describe('Human-readable recommendation reason'),
  priceText: z.string().describe('Formatted ticket or price range'),
  imageUrl: z.string().optional().describe('Optional thumbnail image URL'),
  detailUrl: z.string().optional().describe('Optional external source URL'),
  seasonalWarning: z.string().optional().describe('Warning when unsuitable for the trip dates'),
  suitabilityReason: z.string().optional().describe('Positive seasonal or route suitability note'),
  description: z.string().optional().describe('Short place description'),
  seasonalExcluded: z.boolean().default(false).describe('Whether seasonal check disables adding'),
  canReplace: z.boolean().default(false).describe('Whether replacing the selected node is allowed'),
})

export const PatchPreviewCardSchema = z.object({
  patchId: z.string().describe('Pending patch ID'),
  operationLabel: z.string().describe('加入 / 替换为 / 删除'),
  placeName: z.string().describe('Target place name'),
  dayIndex: z.number().describe('1-based day index'),
  timeDeltaText: z.string().describe('Formatted delta in minutes'),
  statusText: z.string().default('尚未修改').describe('Current commit status'),
})

export const ReplanNoticeCardSchema = z.object({
  kind: z.enum(['route', 'global']).describe('route replan vs global replan confirmation'),
  title: z.string().describe('Card title'),
  description: z.string().describe('Primary explanation'),
  hint: z.string().optional().describe('Secondary confirmation note'),
  buttonLabel: z.string().describe('Action button label'),
  disabled: z.boolean().default(false).describe('Whether the action button is disabled'),
})

export const TripAssistantBoardSchema = z.object({
  badge: z.string().optional().describe('OpenUI header badge'),
  sourceToggleLabel: z.string().optional().describe('Optional label to toggle OpenUI Lang source'),
  children: z.array(z.unknown()).describe('Ordered interactive cards rendered inside Rovia AgentPanel'),
})
