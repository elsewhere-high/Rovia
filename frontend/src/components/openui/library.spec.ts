// @vitest-environment jsdom
import { createParser } from '@openuidev/vue-lang'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, nextTick } from 'vue'
import type { PlanPatch, RecommendationCandidate } from '../../api/trips'
import { useTripStore } from '../../stores/trip'
import AgentPanel from '../agent/AgentPanel.vue'
import {
  compileRoviaNoticesOpenUI,
  compileRoviaPatchOpenUI,
  compileRoviaRecommendationsOpenUI,
  roviaOpenUiLibrary,
} from './library'

const sampleCandidate: RecommendationCandidate = {
  candidate_id: 'cand_west_lake',
  rank: 1,
  score: 9.6,
  place: {
    name: '西湖风景名胜区',
    address: '杭州市西湖区',
  },
  agent_reason: '沿途顺路，适合下午安排游览',
  price_min_cny: 0,
  price_max_cny: 0,
}

const samplePatch: PlanPatch = {
  id: 'patch_1',
  trip_id: 'trip_1',
  target_type: 'activity',
  target_id: 'act_1',
  operation: 'add',
  original_value: {},
  proposed_value: {
    candidate_id: 'cand_west_lake',
    category: 'attractions',
    day_id: 'day_1',
    candidate: sampleCandidate,
  },
  impact_scope: ['day_1'],
  time_delta_minutes: 45,
  status: 'preview',
}

const apiMocks = vi.hoisted(() => ({
  fetchRecommendations: vi.fn(),
  previewCandidatePatch: vi.fn(),
  applyPlanPatch: vi.fn(),
  rejectPlanPatch: vi.fn(),
  fetchTrip: vi.fn(),
  rollbackPlanPatch: vi.fn(),
  interpretTripEdit: vi.fn(),
  confirmTripReplan: vi.fn(),
}))

vi.mock('../../api/trips', () => apiMocks)

describe('Rovia @openuidev/vue-lang integration', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('compiles recommendations, patch preview, and notices into zero-error OpenUI Lang', () => {
    const parser = createParser(roviaOpenUiLibrary.toJSONSchema(), roviaOpenUiLibrary.root)

    for (const program of [
      compileRoviaRecommendationsOpenUI({
        recommendations: [sampleCandidate],
        canReplace: true,
        showSource: false,
      }),
      compileRoviaPatchOpenUI({
        patch: samplePatch,
        dayIndex: 1,
        showSource: false,
      }),
      compileRoviaNoticesOpenUI({
        routeReplanRequired: true,
        pendingGlobalReplan: { message: '已调整为两天行程', confirmation: '确认后重算' },
        confirmingGlobalReplan: false,
      }),
    ]) {
      expect(program).toBeTruthy()
      const parsed = parser.parse(program!)
      expect(parsed.meta.errors).toEqual([])
      expect(parsed.root).not.toBeNull()
    }
  })

  it('renders candidate & patch preview cards via OpenUI Renderer and applies patch back to trip store', async () => {
    const updatedTrip = {
      id: 'trip_1',
      title: '杭州自驾',
      status: 'ready',
      days: [
        {
          id: 'day_1',
          day_index: 1,
          stages: [{ id: 'stage_2', title: '下午安排' }],
          activities: [
            {
              id: 'act_new',
              type: 'attraction',
              place: { name: '西湖风景名胜区' },
            },
          ],
        },
      ],
    }

    const store = useTripStore()
    store.trip = {
      ...updatedTrip,
      days: [
        {
          ...updatedTrip.days[0],
          activities: [],
        },
      ],
    } as never

    apiMocks.fetchRecommendations.mockResolvedValue({ items: [sampleCandidate] })
    apiMocks.previewCandidatePatch.mockResolvedValue(samplePatch)
    apiMocks.applyPlanPatch.mockResolvedValue({
      patch: samplePatch,
      trip: updatedTrip,
      route_replan_required: true,
    })
    apiMocks.fetchTrip.mockResolvedValue(updatedTrip)

    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp(AgentPanel)
    app.mount(host)

    const loadBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('查看景点备选'),
    )
    expect(loadBtn).toBeTruthy()
    loadBtn!.click()
    await new Promise((r) => setTimeout(r, 20))
    await nextTick()

    expect(host.textContent).toContain('#1 西湖风景名胜区')
    const addBtn = Array.from(host.querySelectorAll('button')).find((b) => b.textContent?.trim() === '加入')
    expect(addBtn).toBeTruthy()
    addBtn!.click()
    await new Promise((r) => setTimeout(r, 20))
    await nextTick()

    expect(apiMocks.previewCandidatePatch).toHaveBeenCalledTimes(1)
    expect(host.querySelector('[data-openui-patch-card="true"]')).toBeTruthy()

    const applyBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent?.trim() === '确认应用',
    )
    expect(applyBtn).toBeTruthy()
    applyBtn!.click()
    await new Promise((r) => setTimeout(r, 20))
    await nextTick()

    expect(apiMocks.applyPlanPatch).toHaveBeenCalledWith('trip_1', 'patch_1')
    expect(store.pendingPatch).toBeNull()
    expect(store.routeReplanRequired).toBe(true)
    const committedTrip = store.trip as unknown as typeof updatedTrip
    expect(committedTrip.days[0]?.activities[0]?.place.name).toBe('西湖风景名胜区')

    app.unmount()
  })
})
