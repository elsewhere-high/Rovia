import { createLibrary, defineComponent } from '@openuidev/vue-lang'
import type { PlanPatch, RecommendationCandidate } from '../../api/trips'
import { humanizeDisplayText } from '../../utils/displayLabels'
import CandidateCardView from './CandidateCard.vue'
import PatchPreviewCardView from './PatchPreviewCard.vue'
import ReplanNoticeCardView from './ReplanNoticeCard.vue'
import TripAssistantBoardView from './TripAssistantBoard.vue'
import {
  CandidateCardSchema,
  PatchPreviewCardSchema,
  ReplanNoticeCardSchema,
  TripAssistantBoardSchema,
} from './schemas'

export const roviaOpenUiLibrary = createLibrary({
  root: 'TripAssistantBoard',
  components: [
    defineComponent({
      name: 'TripAssistantBoard',
      description: 'Root interactive board inside Rovia trip assistant for candidate selection and patch confirmation.',
      props: TripAssistantBoardSchema,
      component: TripAssistantBoardView,
    }),
    defineComponent({
      name: 'CandidateCard',
      description: 'Interactive destination, hotel, or meal candidate card with add/replace preview actions.',
      props: CandidateCardSchema,
      component: CandidateCardView,
    }),
    defineComponent({
      name: 'PatchPreviewCard',
      description: 'Interactive diff preview card allowing the traveler to apply or reject a trip patch.',
      props: PatchPreviewCardSchema,
      component: PatchPreviewCardView,
    }),
    defineComponent({
      name: 'ReplanNoticeCard',
      description: 'Confirmation card for route recalculation or global trip replanning.',
      props: ReplanNoticeCardSchema,
      component: ReplanNoticeCardView,
    }),
  ],
})

export const ROVIA_OPENUI_SYSTEM_PROMPT = roviaOpenUiLibrary.prompt({
  preamble: 'You are Rovia, a road-trip planning assistant that renders candidate places and trip patches as interactive OpenUI cards.',
  additionalRules: [
    'Use TripAssistantBoard as root and compose CandidateCard, PatchPreviewCard, and ReplanNoticeCard.',
    'Always require explicit traveler confirmation via PatchPreviewCard before modifying the committed itinerary.',
  ],
})

function lit(value: string): string {
  return JSON.stringify(value)
}

export function formatCandidatePrice(candidate: RecommendationCandidate): string {
  const price = candidate.ticket_or_price
  const minimum = price?.minimum ?? candidate.price_min_cny
  const maximum = price?.maximum ?? candidate.price_max_cny
  if (minimum === undefined && maximum === undefined) return '价格待查询'
  return minimum === maximum || maximum === undefined ? `¥${minimum}` : `¥${minimum}–${maximum}`
}

export function formatPatchPlaceName(patch: PlanPatch): string {
  return (
    patch.proposed_value.candidate?.place.name ||
    (patch.original_value.place as { name?: string } | undefined)?.name ||
    '当前安排'
  )
}

export function compileRoviaNoticesOpenUI(opts: {
  routeReplanRequired: boolean
  pendingGlobalReplan: { message: string; confirmation?: string | null } | null
  confirmingGlobalReplan: boolean
}): string | null {
  const { routeReplanRequired, pendingGlobalReplan, confirmingGlobalReplan } = opts
  const lines: string[] = []
  const refs: string[] = []

  if (routeReplanRequired) {
    lines.push(
      `route_notice = ReplanNoticeCard("route", "每日行程已经改变", "已确认的增删改会影响路线和时间。全部编辑完成后，再重新规划一次即可统一更新地图与行程。", "", "重新规划路线与时间", false)`,
    )
    refs.push('route_notice')
  }

  if (pendingGlobalReplan) {
    const hint = pendingGlobalReplan.confirmation || '确认后才会重新搜索并计算路线、时间和每日安排。'
    const btn = confirmingGlobalReplan ? '正在确认…' : '确认修改并重新规划'
    lines.push(
      `global_notice = ReplanNoticeCard("global", "修改方案已准备", ${lit(pendingGlobalReplan.message)}, ${lit(hint)}, ${lit(btn)}, ${confirmingGlobalReplan})`,
    )
    refs.push('global_notice')
  }

  if (!refs.length) return null
  lines.push(`root = TripAssistantBoard("OpenUI 确认", "", [${refs.join(', ')}])`)
  return lines.join('\n')
}

export function compileRoviaRecommendationsOpenUI(opts: {
  recommendations: RecommendationCandidate[]
  canReplace: boolean
  showSource: boolean
}): string | null {
  const { recommendations, canReplace, showSource } = opts
  if (!recommendations.length) return null

  const lines: string[] = []
  const refs: string[] = []

  recommendations.forEach((candidate, idx) => {
    const ref = `cand_${idx}`
    refs.push(ref)
    const reason = humanizeDisplayText(
      candidate.agent_reason ||
        candidate.recommendation_reasons?.join(' · ') ||
        candidate.place.address ||
        '综合距离与偏好排序',
    )
    const seasonalWarning = candidate.seasonal_excluded
      ? candidate.seasonal_warning || candidate.seasonal_reason || '当前出行日期可能不适合，已降为备选'
      : ''
    const suitabilityReason = !candidate.seasonal_excluded && candidate.suitability_reason
      ? candidate.suitability_reason
      : ''
    const detailUrl =
      candidate.detail_url || candidate.source_records?.find((item) => item.url)?.url || ''
    lines.push(
      `${ref} = CandidateCard(${lit(candidate.candidate_id)}, ${candidate.rank}, ${lit(candidate.place.name)}, ${lit(`${candidate.score.toFixed(1)} 分`)}, ${lit(reason)}, ${lit(formatCandidatePrice(candidate))}, ${lit(candidate.image_url || '')}, ${lit(detailUrl)}, ${lit(seasonalWarning)}, ${lit(suitabilityReason)}, ${lit(candidate.description || '')}, ${Boolean(candidate.seasonal_excluded)}, ${canReplace})`,
    )
  })

  const toggleLabel = showSource ? '隐藏 OpenUI' : '查看 OpenUI'
  lines.push(`root = TripAssistantBoard("OpenUI 备选", ${lit(toggleLabel)}, [${refs.join(', ')}])`)
  return lines.join('\n')
}

export function compileRoviaPatchOpenUI(opts: {
  patch: PlanPatch | null
  dayIndex: number
  showSource: boolean
}): string | null {
  const { patch, dayIndex, showSource } = opts
  if (!patch) return null
  const opLabel =
    patch.operation === 'replace' ? '替换为' : patch.operation === 'delete' ? '删除' : '加入'
  const deltaText = `${patch.time_delta_minutes > 0 ? '+' : ''}${patch.time_delta_minutes} 分钟`
  const toggleLabel = showSource ? '隐藏 OpenUI' : '查看 OpenUI'
  return [
    `patch_0 = PatchPreviewCard(${lit(patch.id)}, ${lit(opLabel)}, ${lit(formatPatchPlaceName(patch))}, ${dayIndex}, ${lit(deltaText)}, "尚未修改")`,
    `root = TripAssistantBoard("OpenUI 预览写回", ${lit(toggleLabel)}, [patch_0])`,
  ].join('\n')
}
