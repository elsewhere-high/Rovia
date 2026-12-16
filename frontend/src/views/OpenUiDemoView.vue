<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Bot, RotateCcw, Sparkles } from '@lucide/vue'
import { Renderer, type ActionEvent } from '@openuidev/vue-lang'
import BrandMark from '../components/BrandMark.vue'
import MockRouteMap from '../components/map/MockRouteMap.vue'
import ActivityList from '../components/trip/ActivityList.vue'
import {
  compileRoviaNoticesOpenUI,
  compileRoviaPatchOpenUI,
  compileRoviaRecommendationsOpenUI,
  roviaOpenUiLibrary,
} from '../components/openui/library'
import { useTripStore } from '../stores/trip'
import type { PlanPatch, RecommendationCandidate } from '../api/trips'
import type { Activity, Category, Trip } from '../types/trip'
import rawMockTrip from '../../../shared/examples/wuhan-lushan-trip.json'

const store = useTripStore()

const mockCandidatesByCategory: Record<Category, RecommendationCandidate[]> = {
  景点: [
    {
      candidate_id: 'cand_hanpokou',
      rank: 1,
      score: 9.6,
      place: {
        name: '含鄱口观景台',
        address: '江西省九江市庐山市庐山风景区含鄱岭',
        coordinates: { longitude: 115.998, latitude: 29.534 },
      },
      agent_reason: '紧邻首日主线且海拔视野开阔，适合午后 75 分钟轻徒步',
      suitability_reason: '晴好天气下可远眺鄱阳湖与五老峰云海，步道坡度平缓',
      ticket_or_price: { currency: 'CNY', minimum: 0, maximum: 0, estimated: false },
    },
    {
      candidate_id: 'cand_wulaofeng',
      rank: 2,
      score: 9.2,
      place: {
        name: '五老峰',
        address: '江西省九江市庐山市庐山风景区东南部',
        coordinates: { longitude: 116.012, latitude: 29.546 },
      },
      agent_reason: '经典自然山岳地标，可与次日行程形成东西线互补',
      suitability_reason: '清晨或午后错峰游览排队较少，沿途补给亭齐全',
      ticket_or_price: { currency: 'CNY', minimum: 0, maximum: 0, estimated: false },
    },
    {
      candidate_id: 'cand_huajing',
      rank: 3,
      score: 8.8,
      place: {
        name: '花径公园与锦绣谷',
        address: '江西省九江市庐山市牯岭镇大林路',
        coordinates: { longitude: 115.966, latitude: 29.561 },
      },
      agent_reason: '距离牯岭镇住宿点仅 8 分钟车程，适合傍晚衔接入住',
      ticket_or_price: { currency: 'CNY', minimum: 0, maximum: 0, estimated: false },
    },
  ],
  住宿: [
    {
      candidate_id: 'cand_guling_inn',
      rank: 1,
      score: 9.4,
      place: {
        name: '庐山牯岭镇云境山居',
        address: '江西省九江市庐山市牯岭镇正街 48 号',
        coordinates: { longitude: 115.974, latitude: 29.568 },
      },
      agent_reason: '含地面专用充电桩与次日早出发免拥堵出口，步行可达正街晚餐',
      ticket_or_price: { currency: 'CNY', minimum: 420, maximum: 560, estimated: true },
    },
    {
      candidate_id: 'cand_wenquan_hotel',
      rank: 2,
      score: 8.9,
      place: {
        name: '庐山山麓温泉度假酒店',
        address: '江西省九江市庐山市温泉镇南山路',
        coordinates: { longitude: 115.941, latitude: 29.476 },
      },
      agent_reason: '下山顺路返程，晚间可泡温泉缓解自驾疲劳',
      ticket_or_price: { currency: 'CNY', minimum: 480, maximum: 680, estimated: true },
    },
  ],
  餐饮: [
    {
      candidate_id: 'cand_shiyu_restaurant',
      rank: 1,
      score: 9.3,
      place: {
        name: '庐山三石风味馆（石鱼·石鸡·石耳）',
        address: '江西省九江市庐山市牯岭镇窑洼路 16 号',
        coordinates: { longitude: 115.978, latitude: 29.565 },
      },
      agent_reason: '本地老字号招牌菜出餐稳定，距牯岭宿点 500 米',
      ticket_or_price: { currency: 'CNY', minimum: 75, maximum: 110, estimated: true },
    },
  ],
  服务: [],
}

const recommendations = ref<RecommendationCandidate[]>([])
const showOpenUiSource = ref(false)
const actionLogs = ref<string[]>([
  '已加载示范路线：武汉大学 → 庐山风景名胜区（两天一夜，新能源自驾）。',
])

const categories: Array<'景点' | '住宿' | '餐饮'> = ['景点', '住宿', '餐饮']

const selectedActivity = computed(() =>
  store.currentDay?.activities.find((item) => item.id === store.selectedNodeId),
)

const canReplace = computed(() => {
  const expected = { 景点: 'attraction', 住宿: 'hotel', 餐饮: 'meal' }[
    store.category as '景点' | '住宿' | '餐饮'
  ]
  return Boolean(selectedActivity.value && selectedActivity.value.type === expected)
})

function resetDemoState() {
  store.trip = JSON.parse(JSON.stringify(rawMockTrip)) as Trip
  store.setDay(0)
  store.category = '景点'
  store.pendingPatch = null
  store.setRouteReplanRequired(false)
  recommendations.value = [...mockCandidatesByCategory['景点']]
  actionLogs.value = [
    '已加载示范路线：武汉大学 → 庐山风景名胜区（两天一夜，新能源自驾）。',
  ]
}

onMounted(() => {
  resetDemoState()
})

function switchCategory(cat: '景点' | '住宿' | '餐饮') {
  store.category = cat
  store.pendingPatch = null
  recommendations.value = [...mockCandidatesByCategory[cat]]
}

const noticesOpenUiSource = computed(() =>
  compileRoviaNoticesOpenUI({
    routeReplanRequired: store.routeReplanRequired,
    pendingGlobalReplan: null,
    confirmingGlobalReplan: false,
  }),
)

const recommendationsOpenUiSource = computed(() =>
  compileRoviaRecommendationsOpenUI({
    recommendations: recommendations.value,
    canReplace: canReplace.value,
    showSource: showOpenUiSource.value,
  }),
)

const patchOpenUiSource = computed(() =>
  compileRoviaPatchOpenUI({
    patch: store.pendingPatch,
    dayIndex: store.currentDay?.day_index ?? 1,
    showSource: showOpenUiSource.value,
  }),
)

function buildPreviewPatch(candidate: RecommendationCandidate, operation: 'add' | 'replace'): PlanPatch | null {
  if (!store.trip || !store.currentDay) return null
  const categoryKey = ({ 景点: 'attractions', 住宿: 'hotels', 餐饮: 'meals' } as const)[
    store.category as '景点' | '住宿' | '餐饮'
  ]
  return {
    id: `patch_${candidate.candidate_id}_${Date.now()}`,
    trip_id: store.trip.id,
    target_type: categoryKey,
    target_id: operation === 'replace' ? selectedActivity.value?.id || '' : store.currentDay.id,
    operation,
    original_value: selectedActivity.value ? { place: selectedActivity.value.place } : {},
    proposed_value: {
      candidate_id: candidate.candidate_id,
      category: categoryKey,
      day_id: store.currentDay.id,
      candidate,
    },
    impact_scope: ['每日时间线', '驾驶时长', '沿途剩余电量'],
    time_delta_minutes: operation === 'replace' ? 15 : 75,
    status: 'preview',
  }
}

function applyPreviewPatch() {
  const patch = store.pendingPatch
  const day = store.currentDay
  const candidate = patch?.proposed_value.candidate
  if (!patch || !day || !candidate) return

  const typeMap = { attractions: 'attraction', hotels: 'hotel', meals: 'meal' } as const
  const activityType = typeMap[patch.proposed_value.category ?? 'attractions']
  const newActivity: Activity = {
    id: `act_openui_${candidate.candidate_id}`,
    day_id: day.id,
    sequence: day.activities.length + 1,
    type: activityType,
    place: {
      name: candidate.place.name,
      city: '九江',
      coordinates: candidate.place.coordinates || { longitude: 115.99, latitude: 29.55 },
    },
    duration_minutes: activityType === 'attraction' ? 75 : activityType === 'meal' ? 60 : 540,
    planned_start: '2026-08-01T15:30:00+08:00',
    planned_end: '2026-08-01T16:45:00+08:00',
    ticket_or_price: candidate.ticket_or_price,
    reservation_status: 'not_required',
    reservation_note: '由 OpenUI 交互卡片确认写回行程',
    information_status: 'complete',
    information_sources_count: 2,
    warnings: [],
    source_records: [],
  }

  if (patch.operation === 'replace' && patch.target_id) {
    const idx = day.activities.findIndex((item) => item.id === patch.target_id)
    if (idx >= 0) {
      day.activities.splice(idx, 1, newActivity)
    } else {
      day.activities.push(newActivity)
    }
  } else {
    day.activities.push(newActivity)
  }

  recommendations.value = recommendations.value.filter((c) => c.candidate_id !== candidate.candidate_id)
  store.selectedNodeId = newActivity.id
  store.pendingPatch = null
  store.setRouteReplanRequired(true)
  actionLogs.value.unshift(`已通过 OpenUI PatchPreviewCard 写回第 ${day.day_index} 天行程：${candidate.place.name}`)
}

function handleOpenUiAction(event: ActionEvent) {
  switch (event.type) {
    case 'preview_candidate': {
      const candidateId = event.params?.candidateId
      const operation = event.params?.operation
      if (typeof candidateId === 'string' && (operation === 'add' || operation === 'replace')) {
        const candidate = recommendations.value.find((item) => item.candidate_id === candidateId)
        if (candidate) {
          store.pendingPatch = buildPreviewPatch(candidate, operation)
          actionLogs.value.unshift(`已生成修改预览：${operation === 'replace' ? '替换为' : '加入'}「${candidate.place.name}」`)
        }
      }
      break
    }
    case 'apply_patch':
      applyPreviewPatch()
      break
    case 'reject_patch':
      store.pendingPatch = null
      actionLogs.value.unshift('已取消本次行程预览改动。')
      break
    case 'route_replan':
      store.setRouteReplanRequired(false)
      actionLogs.value.unshift('已重新计算路线顺序、驾驶时长与服务区补能窗口。')
      break
    case 'toggle_source':
      showOpenUiSource.value = !showOpenUiSource.value
      break
    default:
      break
  }
}
</script>

<template>
  <div class="openui-demo-page" data-openui-rovia-demo="true">
    <header class="openui-demo-header glass-card">
      <div class="openui-demo-brand">
        <BrandMark />
        <div>
          <strong>Rovia × OpenUI · 自驾行程交互工作台演示</strong>
          <p v-if="store.trip">{{ store.trip.title }} · {{ store.trip.days[0]?.date }} 至 {{ store.trip.days[store.trip.days.length - 1]?.date }}</p>
        </div>
      </div>
      <div class="openui-demo-actions">
        <div class="openui-day-pills">
          <button
            v-for="(day, index) in store.trip?.days || []"
            :key="day.id"
            type="button"
            :class="['demo-pill', { active: store.currentDayIndex === index }]"
            @click="store.setDay(index)"
          >
            第 {{ day.day_index }} 天
          </button>
        </div>
        <div class="openui-day-pills">
          <button
            v-for="cat in categories"
            :key="cat"
            type="button"
            :class="['demo-pill', { active: store.category === cat }]"
            @click="switchCategory(cat)"
          >
            {{ cat }}备选
          </button>
        </div>
        <button type="button" class="demo-reset-btn" @click="resetDemoState">
          <RotateCcw :size="14" />
          重置演示
        </button>
      </div>
    </header>

    <main v-if="store.trip && store.currentDay" class="openui-demo-grid">
      <section class="openui-demo-left glass-card">
        <div class="section-head">
          <h2>第 {{ store.currentDay.day_index }} 天行程清单（{{ store.currentDay.activities.length }} 项）</h2>
          <span>点击活动后可使用「替换所选活动」，否则点击「加入当天行程」</span>
        </div>
        <div class="demo-map-wrap">
          <MockRouteMap :day="store.currentDay" :active-stage-id="store.currentStageId" />
        </div>
        <ActivityList
          :activities="store.currentDay.activities"
          :selected-id="store.selectedNodeId"
          @select="store.selectActivity($event)"
          @remove="store.removeActivity($event)"
        />
      </section>

      <aside class="agent-panel glass-card">
        <header><Bot /><strong>行程助理 · OpenUI Vue Renderer</strong><span class="online-dot" /></header>
        <div class="context-chip">
          <Sparkles :size="13" />
          {{ selectedActivity ? `已选安排：${selectedActivity.place.name}` : `当前阶段：${store.currentStage?.title || '沿途行程'}` }}
        </div>

        <Renderer
          v-if="noticesOpenUiSource"
          :response="noticesOpenUiSource"
          :library="roviaOpenUiLibrary"
          :is-streaming="false"
          @action="handleOpenUiAction"
        />

        <div class="recommendation-panel">
          <div v-if="recommendationsOpenUiSource" class="recommendation-list">
            <Renderer
              :response="recommendationsOpenUiSource"
              :library="roviaOpenUiLibrary"
              :is-streaming="false"
              @action="handleOpenUiAction"
            />
          </div>
          <div v-else class="recommendation-state">当前分类备选已全部加入行程，可切换分类或点击重置演示。</div>

          <Renderer
            v-if="patchOpenUiSource"
            :response="patchOpenUiSource"
            :library="roviaOpenUiLibrary"
            :is-streaming="false"
            @action="handleOpenUiAction"
          />

          <pre v-if="showOpenUiSource && (patchOpenUiSource || recommendationsOpenUiSource)" class="openui-rovia-source">{{ patchOpenUiSource || recommendationsOpenUiSource }}</pre>
        </div>

        <div class="demo-log-box">
          <strong>实时状态写回日志</strong>
          <ul>
            <li v-for="(entry, idx) in actionLogs.slice(0, 4)" :key="idx">{{ entry }}</li>
          </ul>
        </div>
      </aside>
    </main>
  </div>
</template>

<style scoped>
.openui-demo-page {
  min-height: 100vh;
  padding: 20px;
  background: radial-gradient(circle at top left, #effaf4, #f5f7fb 58%, #eef2f9);
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.openui-demo-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px;
}
.openui-demo-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}
.openui-demo-brand p {
  margin: 2px 0 0;
  font-size: 12px;
  color: #5b6778;
}
.openui-demo-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.openui-day-pills {
  display: inline-flex;
  gap: 6px;
  background: rgba(255, 255, 255, 0.72);
  padding: 4px;
  border-radius: 999px;
  border: 1px solid rgba(15, 23, 42, 0.08);
}
.demo-pill,
.demo-reset-btn {
  border: 0;
  background: transparent;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 13px;
  cursor: pointer;
  color: #334155;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.demo-pill.active {
  background: #0f766e;
  color: #fff;
  font-weight: 600;
}
.demo-reset-btn {
  background: #fff;
  border: 1px solid rgba(15, 23, 42, 0.12);
}
.openui-demo-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(360px, 0.9fr);
  gap: 16px;
  align-items: start;
}
.openui-demo-left {
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.section-head h2 {
  margin: 0;
  font-size: 16px;
}
.section-head span {
  font-size: 12px;
  color: #64748b;
}
.demo-map-wrap {
  height: 220px;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid rgba(15, 23, 42, 0.08);
}
.demo-log-box {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(248, 250, 252, 0.9);
  border: 1px solid rgba(15, 23, 42, 0.08);
  font-size: 12px;
}
.demo-log-box ul {
  margin: 6px 0 0;
  padding-left: 16px;
  color: #475569;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
@media (max-width: 960px) {
  .openui-demo-grid {
    grid-template-columns: 1fr;
  }
}
</style>
